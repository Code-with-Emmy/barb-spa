import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { isMonitoringConfigured } from '@/lib/monitoring';
import { isPaystackConfigured } from '@/lib/payments/paystack';
import { getPilotFeatureFlags } from '@/lib/config/feature-flags';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Liveness/readiness endpoint. It deliberately performs no database call and
 * exposes no configuration values, only whether optional services are wired.
 */
export async function GET() {
  const features = getPilotFeatureFlags();

  return NextResponse.json(
    {
      status: 'ok',
      timestamp: new Date().toISOString(),
      checks: {
        app: 'ok',
        supabaseConfigured: isSupabaseConfigured,
        paystackConfigured: isPaystackConfigured(),
        monitoringConfigured: isMonitoringConfigured(),
      },
      features: {
        discoveryEnabled: features.discoveryEnabled,
        bookingEnabled: features.bookingEnabled,
        paymentsEnabled: features.paymentsEnabled,
        atHomeEnabled: features.atHomeEnabled,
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
