// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { formatNairaFromKobo, nairaToKobo } from '@/lib/format/currency';
import {
  discoveryQuerySchema,
  parseDiscoverySearchParams,
  providerSlugSchema,
} from '@/lib/validation/discovery';

describe('NGN currency formatting', () => {
  it('formats kobo values as Naira strings', () => {
    expect(formatNairaFromKobo(1500000)).toBe('₦15,000');
    expect(formatNairaFromKobo(0)).toBe('₦0');
    expect(formatNairaFromKobo(null)).toBe('₦0');
  });

  it('converts Naira amounts to integer kobo', () => {
    expect(nairaToKobo(15000)).toBe(1500000);
    expect(nairaToKobo(0)).toBe(0);
    expect(nairaToKobo(2500.5)).toBe(250050);
  });
});

describe('Discovery query validation', () => {
  it('parses valid filter parameters and applies defaults', () => {
    const parsed = parseDiscoverySearchParams({
      q: '  fade  ',
      category: 'barbershops-barbers',
      area: 'lekki-phase-1',
      mode: 'at_home',
      minPriceNgn: '5000',
      maxPriceNgn: '30000',
      bookingMode: 'instant',
      minRating: '4.5',
      sort: 'price_asc',
      page: '2',
      limit: '12',
    });

    expect(parsed).toEqual({
      q: 'fade',
      category: 'barbershops-barbers',
      area: 'lekki-phase-1',
      mode: 'at_home',
      providerType: 'all',
      bookingMode: 'instant',
      minPriceNgn: 5000,
      maxPriceNgn: 30000,
      minRating: 4.5,
      sort: 'price_asc',
      page: 2,
      limit: 12,
    });
  });

  it('falls back safely when searchParams contain invalid values', () => {
    const parsed = parseDiscoverySearchParams({
      mode: 'invalid-mode',
      sort: 'unknown-sort',
      page: '-4',
    });

    expect(parsed.mode).toBe('all');
    expect(parsed.sort).toBe('recommended');
    expect(parsed.page).toBe(1);
    expect(parsed.limit).toBe(12);
  });

  it('rejects negative prices in strict schema', () => {
    const res = discoveryQuerySchema.safeParse({
      minPriceNgn: '-500',
    });
    expect(res.success).toBe(false);
  });

  it('validates provider slugs', () => {
    expect(providerSlugSchema.safeParse('lekki-sharp-studio').success).toBe(true);
    expect(providerSlugSchema.safeParse('Bad Slug!').success).toBe(false);
    expect(providerSlugSchema.safeParse('a').success).toBe(false);
  });
});
