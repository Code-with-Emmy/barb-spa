// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  getPilotFeatureFlags,
  isAreaEnabledForPilot,
} from '@/lib/config/feature-flags';

const ROOT = process.cwd();

describe('Phase 9 Security Hardening & Pilot Controls', () => {
  it('parses feature flags and Lagos pilot area allowlists safely', () => {
    const prev = process.env.PILOT_ALLOWED_AREAS;
    process.env.PILOT_ALLOWED_AREAS = 'lagos-lekki-phase-1, lagos-victoria-island';

    const flags = getPilotFeatureFlags();
    expect(flags.pilotAllowedAreas).toEqual([
      'lagos-lekki-phase-1',
      'lagos-victoria-island',
    ]);
    expect(isAreaEnabledForPilot('lagos-lekki-phase-1')).toBe(true);
    expect(isAreaEnabledForPilot('lagos-ikeja')).toBe(false);

    if (prev === undefined) {
      delete process.env.PILOT_ALLOWED_AREAS;
    } else {
      process.env.PILOT_ALLOWED_AREAS = prev;
    }
  });

  it('enforces security headers in next.config.js', () => {
    const config = readFileSync(path.join(ROOT, 'next.config.js'), 'utf8');
    expect(config).toContain('X-Frame-Options');
    expect(config).toContain('X-Content-Type-Options');
    expect(config).toContain('Referrer-Policy');
    expect(config).toContain('Content-Security-Policy');
  });

  it('ships required legal, policy, and runbook artifacts', () => {
    for (const file of [
      'src/app/legal/terms/page.tsx',
      'src/app/legal/privacy/page.tsx',
      'src/app/legal/cancellation-policy/page.tsx',
      'src/app/legal/provider-agreement/page.tsx',
      'docs/LAGOS_PILOT_RUNBOOK.md',
      'docs/LAGOS_PILOT_LAUNCH_CHECKLIST.md',
    ]) {
      expect(existsSync(path.join(ROOT, file))).toBe(true);
    }
  });
});
