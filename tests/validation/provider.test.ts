// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  availabilityRulesPayloadSchema,
  providerDraftSchema,
  providerServiceSchema,
  validateUploadMetadata,
  verificationSubmissionSchema,
} from '@/lib/validation/provider';

const PROVIDER_ID = '00000000-0000-4000-8000-000000000401';

describe('Phase 4 provider validation', () => {
  it('validates provider draft basics and slug rules', () => {
    expect(
      providerDraftSchema.safeParse({
        providerType: 'business',
        displayName: 'Lekki Sharp Studio',
        slug: 'lekki-sharp-studio',
        bio: 'Fades and grooming.',
      }).success,
    ).toBe(true);

    expect(
      providerDraftSchema.safeParse({
        providerType: 'business',
        displayName: 'Lekki Sharp Studio',
        slug: 'Bad Slug!',
      }).success,
    ).toBe(false);
  });

  it('enforces NGN pricing and deposit constraints on services', () => {
    expect(
      providerServiceSchema.safeParse({
        providerId: PROVIDER_ID,
        name: 'Signature Cut',
        durationMinutes: 45,
        isInStore: true,
        inStorePriceNgn: 15000,
        isAtHome: true,
        atHomePriceNgn: 25000,
        depositType: 'percentage',
        depositPercentage: 30,
      }).success,
    ).toBe(true);

    // Missing in-store price when in-store is enabled
    expect(
      providerServiceSchema.safeParse({
        providerId: PROVIDER_ID,
        name: 'Signature Cut',
        durationMinutes: 45,
        isInStore: true,
        inStorePriceNgn: 0,
      }).success,
    ).toBe(false);

    // Invalid deposit percentage > 100
    expect(
      providerServiceSchema.safeParse({
        providerId: PROVIDER_ID,
        name: 'Signature Cut',
        durationMinutes: 45,
        isInStore: true,
        inStorePriceNgn: 15000,
        depositType: 'percentage',
        depositPercentage: 150,
      }).success,
    ).toBe(false);
  });

  it('rejects availability rules where end_time <= start_time', () => {
    expect(
      availabilityRulesPayloadSchema.safeParse({
        providerId: PROVIDER_ID,
        rules: [
          {
            dayOfWeek: 1,
            startTime: '18:00',
            endTime: '09:00',
            isAvailable: true,
          },
        ],
      }).success,
    ).toBe(false);
  });

  it('rejects path traversal and unsafe upload metadata', () => {
    expect(
      verificationSubmissionSchema.safeParse({
        providerId: PROVIDER_ID,
        verificationType: 'identity',
        documentType: 'NIN',
        documentStoragePath: '../secrets/env',
      }).success,
    ).toBe(false);

    expect(
      validateUploadMetadata({
        filename: '../../evil.png',
        mimeType: 'image/png',
        sizeBytes: 1024,
        kind: 'portfolio',
      }).ok,
    ).toBe(false);

    expect(
      validateUploadMetadata({
        filename: 'portfolio-cut.exe',
        mimeType: 'application/x-msdownload',
        sizeBytes: 1024,
        kind: 'portfolio',
      }).ok,
    ).toBe(false);

    expect(
      validateUploadMetadata({
        filename: 'Fade Shot 01.webp',
        mimeType: 'image/webp',
        sizeBytes: 250_000,
        kind: 'portfolio',
      }),
    ).toEqual({ ok: true, safeFilename: 'fade-shot-01.webp' });
  });
});
