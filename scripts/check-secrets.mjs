#!/usr/bin/env node
/**
 * Secret scanner used locally and in CI.
 *
 * - Fails if an environment file is tracked by Git.
 * - Fails on high-confidence credential patterns in tracked text files.
 * - Fails if a configured service-role value appears in any tracked file.
 *
 * Findings never print the secret itself, only the file, line and rule.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

const ALLOWED_ENV_FILES = new Set([
  '.env.example',
  '.env.local.example',
  '.env.test.example',
]);

const SKIP_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.pdf',
  '.zip',
  '.mp4',
  '.mp3',
]);

const PLACEHOLDER = /^(?:|your[_-].*|placeholder.*|changeme|example|test|dummy|\$\{.*\}|<.*>)$/i;

const rules = [
  {
    name: 'private-key',
    pattern: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
  },
  { name: 'aws-access-key', pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'github-token', pattern: /\b(?:ghp|gho|ghs|ghu)_[A-Za-z0-9]{30,}\b/ },
  { name: 'github-pat', pattern: /\bgithub_pat_[A-Za-z0-9_]{40,}\b/ },
  { name: 'slack-token', pattern: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { name: 'stripe-live-key', pattern: /\bsk_live_[A-Za-z0-9]{20,}\b/ },
  { name: 'google-api-key', pattern: /\bAIza[0-9A-Za-z_-]{35}\b/ },
];

function gitTrackedFiles() {
  const output = execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    {
      cwd: ROOT,
      encoding: 'utf8',
    },
  );
  return output.split('\0').filter(Boolean);
}

function isEnvFile(file) {
  const base = path.basename(file);
  return base === '.env' || base.startsWith('.env.');
}

function isTextFile(file) {
  const ext = path.extname(file).toLowerCase();
  if (SKIP_EXTENSIONS.has(ext)) return false;
  try {
    return statSync(path.join(ROOT, file)).size <= 1_500_000;
  } catch {
    return false;
  }
}

function decodeJwtPayload(token) {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = Buffer.from(normalized, 'base64').toString('utf8');
    return JSON.parse(json);
  } catch {
    return null;
  }
}

const findings = [];
const tracked = gitTrackedFiles();

// 1. Tracked environment files (the .example templates are allowed).
for (const file of tracked) {
  if (isEnvFile(file) && !ALLOWED_ENV_FILES.has(path.basename(file))) {
    findings.push({ file, line: 0, rule: 'tracked-env-file' });
  }
}

// 2. .gitignore must keep local environment files out of Git.
try {
  const gitignore = readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
  for (const required of ['.env', '.env.local', '.env.*.local']) {
    if (!gitignore.split(/\r?\n/).some((line) => line.trim() === required)) {
      findings.push({ file: '.gitignore', line: 0, rule: 'missing-ignore-rule' });
    }
  }
} catch {
  findings.push({ file: '.gitignore', line: 0, rule: 'missing-gitignore' });
}

const serviceRoleValue = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const serviceRoleConfigured =
  Boolean(serviceRoleValue) && !PLACEHOLDER.test(serviceRoleValue ?? '');

const jwtPattern = /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g;

for (const file of tracked) {
  if (!isTextFile(file)) continue;

  let content;
  try {
    content = readFileSync(path.join(ROOT, file), 'utf8');
  } catch {
    continue;
  }

  if (serviceRoleConfigured && content.includes(serviceRoleValue)) {
    findings.push({ file, line: 0, rule: 'service-role-value-in-repo' });
  }

  const lines = content.split(/\r?\n/);
  lines.forEach((line, index) => {
    for (const rule of rules) {
      if (rule.pattern.test(line)) {
        findings.push({ file, line: index + 1, rule: rule.name });
      }
    }

    const assignment = line.match(
      /^\s*SUPABASE_SERVICE_ROLE_KEY\s*=\s*(.+?)\s*$/,
    );
    if (assignment) {
      const value = assignment[1].replace(/^['"]|['"]$/g, '');
      if (!PLACEHOLDER.test(value)) {
        findings.push({ file, line: index + 1, rule: 'committed-service-role-key' });
      }
    }

    for (const match of line.matchAll(jwtPattern)) {
      const payload = decodeJwtPayload(match[0]);
      if (payload && payload.role === 'service_role') {
        findings.push({ file, line: index + 1, rule: 'service-role-jwt' });
      }
    }
  });
}

if (findings.length > 0) {
  console.error(`Secret scan failed with ${findings.length} finding(s):`);
  for (const finding of findings) {
    const location = finding.line
      ? `${finding.file}:${finding.line}`
      : finding.file;
    console.error(`  - ${location} (${finding.rule})`);
  }
  process.exit(1);
}

console.log(
  `Secret scan passed: ${tracked.length} tracked files checked, no environment files or credentials detected.`,
);
