import { NextResponse } from 'next/server';
import { listServiceCategories } from '@/lib/services/discovery-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const categories = await listServiceCategories();
  return NextResponse.json(
    { categories },
    {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    },
  );
}
