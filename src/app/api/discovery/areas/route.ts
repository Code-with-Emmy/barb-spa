import { NextResponse } from 'next/server';
import { listMarketplaceAreas } from '@/lib/services/discovery-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const areas = await listMarketplaceAreas();
  return NextResponse.json(
    { areas },
    {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    },
  );
}
