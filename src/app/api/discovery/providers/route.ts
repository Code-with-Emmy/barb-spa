import { NextResponse } from 'next/server';
import { enforceRateLimit, jsonError } from '@/lib/api';
import { discoveryQuerySchema } from '@/lib/validation/discovery';
import { searchPublishedProviders } from '@/lib/services/discovery-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'discovery:providers', 60, 60_000);
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const raw: Record<string, string | undefined> = {};
  searchParams.forEach((value, key) => {
    if (value.trim() !== '') {
      raw[key] = value.trim();
    }
  });

  const parsed = discoveryQuerySchema.safeParse(raw);
  if (!parsed.success) {
    return jsonError(
      parsed.error.issues[0]?.message ?? 'Invalid discovery filter parameters.',
      400,
    );
  }

  const result = await searchPublishedProviders(parsed.data);

  return NextResponse.json(result, {
    status: 200,
    headers: {
      'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
    },
  });
}
