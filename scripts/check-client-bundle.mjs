#!/usr/bin/env node
/**
 * Client bundle guard.
 *
 * Runs after `next build` and fails if service-role material or the admin
 * Supabase module leaked into `.next/static` (the browser-served bundle).
 * The service-role value is read from the environment and is never printed.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const STATIC_DIR = path.join(ROOT, '.next', 'static');

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

if (!existsSync(STATIC_DIR)) {
  console.error(
    'Client bundle check requires a production build. Run `npm run build` first.',
  );
  process.exit(1);
}

const serviceRoleValue = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const hasRealServiceRole =
  Boolean(serviceRoleValue) &&
  !/^(?:|your[_-].*|placeholder.*|changeme|example|test|dummy)$/i.test(
    serviceRoleValue ?? '',
  );

const markers = ['createAdminSupabaseClient', 'supabase/admin'];

if (hasRealServiceRole) markers.push(serviceRoleValue);

const findings = [];
for (const file of walk(STATIC_DIR)) {
  let content;
  try {
    content = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  for (const marker of markers) {
    if (content.includes(marker)) {
      findings.push({
        file: path.relative(ROOT, file),
        marker:
          marker === serviceRoleValue
            ? 'service-role-value'
            : marker,
      });
    }
  }
}

if (findings.length > 0) {
  console.error('Client bundle check failed:');
  for (const finding of findings) {
    console.error(`  - ${finding.file} contains ${finding.marker}`);
  }
  process.exit(1);
}

console.log(
  `Client bundle check passed: no service-role material in .next/static${
    hasRealServiceRole ? ' (service-role value checked)' : ''
  }.`,
);
