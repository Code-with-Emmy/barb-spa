// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function trackedFiles(): string[] {
  return execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    {
      cwd: ROOT,
      encoding: 'utf8',
    },
  )
    .split('\0')
    .filter(Boolean);
}

describe('secret hygiene', () => {
  it('does not track environment files', () => {
    const allowed = new Set([
      '.env.example',
      '.env.local.example',
      '.env.test.example',
    ]);
    const envFiles = trackedFiles().filter((file) => {
      const base = path.basename(file);
      return (base === '.env' || base.startsWith('.env.')) && !allowed.has(base);
    });
    expect(envFiles).toEqual([]);
  });

  it('ignores local environment files', () => {
    const gitignore = readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
    const lines = gitignore.split(/\r?\n/).map((line) => line.trim());
    expect(lines).toContain('.env');
    expect(lines).toContain('.env.local');
    expect(lines).toContain('.env.*.local');
  });

  it('guards the administrative client with server-only', () => {
    const adminClient = readFileSync(
      path.join(ROOT, 'src/lib/supabase/admin.ts'),
      'utf8',
    );
    expect(adminClient).toContain("import 'server-only'");
  });

  it('never re-exports the admin client from browser entry points', () => {
    for (const file of ['src/lib/supabase.ts', 'src/lib/supabase/client.ts']) {
      const content = readFileSync(path.join(ROOT, file), 'utf8');
      expect(content).not.toMatch(/from\s+['"][^'"]*supabase\/admin/);
      expect(content).not.toMatch(/from\s+['"]\.\/admin['"]/);
      expect(content).not.toContain('createAdminSupabaseClient');
      expect(content).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
    }
  });

  it('does not include a service-role JWT in tracked source', () => {
    const jwtPattern =
      /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g;

    for (const file of trackedFiles()) {
      if (!/\.(?:ts|tsx|js|jsx|mjs|json|md|sql|yml|yaml|txt)$/.test(file)) {
        continue;
      }
      let content: string;
      try {
        content = readFileSync(path.join(ROOT, file), 'utf8');
      } catch {
        continue;
      }
      for (const match of content.matchAll(jwtPattern)) {
        const payload = match[0].split('.')[1];
        if (!payload) continue;
        try {
          const decoded = JSON.parse(
            Buffer.from(
              payload.replace(/-/g, '+').replace(/_/g, '/'),
              'base64',
            ).toString('utf8'),
          ) as { role?: string };
          expect(decoded.role).not.toBe('service_role');
        } catch {
          // Not a decodable JWT; ignore.
        }
      }
    }
  });
});
