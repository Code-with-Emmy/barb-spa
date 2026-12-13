import Link from 'next/link';
import { requireRole } from '@/lib/auth-server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { isMonitoringConfigured } from '@/lib/monitoring';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const { profile } = await requireRole(['admin'], '/admin/dashboard/settings');

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold text-[#051A24] mb-2">
          Platform Settings
        </h1>
        <p className="text-[#051A24]/70">
          Environment readiness, marketplace configuration, and administrative controls.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl p-6 shadow-[0_4px_16px_rgba(0,0,0,0.08)] space-y-4">
          <h2 className="text-lg font-semibold text-[#051A24]">
            Environment Status
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <dt className="text-[#051A24]/70">Supabase Connection</dt>
              <dd className="font-medium text-[#051A24]">
                {isSupabaseConfigured ? 'Configured' : 'Not configured'}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <dt className="text-[#051A24]/70">Error Monitoring (Sentry)</dt>
              <dd className="font-medium text-[#051A24]">
                {isMonitoringConfigured() ? 'Configured' : 'Pending DSN'}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <dt className="text-[#051A24]/70">Launch Market &amp; Currency</dt>
              <dd className="font-medium text-[#051A24]">
                Nigeria (Lagos) · NGN (₦)
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-[#051A24]/70">Signed-in Admin</dt>
              <dd className="font-medium text-[#051A24]">
                {profile.email ?? profile.full_name ?? 'Admin'}
              </dd>
            </div>
          </dl>
        </section>

        <section className="bg-white rounded-2xl p-6 shadow-[0_4px_16px_rgba(0,0,0,0.08)] space-y-4">
          <h2 className="text-lg font-semibold text-[#051A24]">
            Marketplace Readiness
          </h2>
          <p className="text-sm text-[#051A24]/70 leading-relaxed">
            Commission rates, cancellation policies, and Paystack settlement controls
            will be managed here as booking and payment phases are activated.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/admin/dashboard"
              className="px-4 py-2 rounded-lg bg-[#051A24] text-white text-sm font-medium hover:bg-[#0D212C] transition-colors"
            >
              Back to Overview
            </Link>
            <Link
              href="/discover"
              className="px-4 py-2 rounded-lg border border-gray-200 text-[#051A24] text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              View Public Discovery
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
