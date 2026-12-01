import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { isMonitoringConfigured } from '@/lib/monitoring';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Liveness/readiness endpoint. It deliberately performs no database call and
 * exposes no configuration values, only whether optional services are wired.
 */
export async function GET() {
  return NextResponse.json(
    {
      status: 'ok',
      timestamp: new Date().toISOString(),
      checks: {
        app: 'ok',
        supabaseConfigured: isSupabaseConfigured,
        monitoringConfigured: isMonitoringConfigured(),
      },
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}
