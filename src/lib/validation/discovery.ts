import { z } from 'zod';

export const discoveryQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(80).optional(),
  area: z.string().trim().max(80).optional(),
  city: z.string().trim().max(60).optional(),
  mode: z.enum(['all', 'in_store', 'at_home']).default('all'),
  providerType: z.enum(['all', 'independent', 'business']).default('all'),
  bookingMode: z.enum(['all', 'instant', 'approval']).default('all'),
  minPriceNgn: z.coerce.number().int().min(0).max(10_000_000).optional(),
  maxPriceNgn: z.coerce.number().int().min(0).max(10_000_000).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  sort: z
    .enum(['recommended', 'rating', 'price_asc', 'price_desc'])
    .default('recommended'),
  page: z.coerce.number().int().min(1).max(100).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
});

export type DiscoveryQueryInput = z.infer<typeof discoveryQuerySchema>;

export const providerSlugSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9-]+$/i, 'Invalid provider slug');

export function parseDiscoverySearchParams(
  searchParams: Record<string, string | string[] | undefined>,
): DiscoveryQueryInput {
  const flat: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(searchParams)) {
    const raw = Array.isArray(value) ? value[0] : value;
    if (raw !== undefined && raw.trim() !== '') {
      flat[key] = raw.trim();
    }
  }
  const parsed = discoveryQuerySchema.safeParse(flat);
  if (!parsed.success) {
    return discoveryQuerySchema.parse({});
  }
  return parsed.data;
}
