import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { providerSlugSchema } from '@/lib/validation/discovery';
import { getPublishedProviderBySlug } from '@/lib/services/discovery-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const limited = enforceRateLimit(request, 'discovery:profile', 60, 60_000);
  if (limited) return limited;

  const { slug } = await context.params;
  const parsed = providerSlugSchema.safeParse(slug);
  if (!parsed.success) {
    return jsonError('Invalid provider identifier.', 400);
  }

  const provider = await getPublishedProviderBySlug(parsed.data);
  if (!provider) {
    return jsonError('Provider not found.', 404);
  }

  return NextResponse.json(
    { provider },
    {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
      },
    },
  );
}
