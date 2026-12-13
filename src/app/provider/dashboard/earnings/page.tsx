import Link from 'next/link';
import { requireUser } from '@/lib/auth-server';
import { getProviderWorkspaceForUser } from '@/lib/services/provider-service';
import { getProviderEarningsSummary } from '@/lib/services/payment-service';
import { formatNairaFromKobo } from '@/lib/format/currency';

export const dynamic = 'force-dynamic';

export default async function ProviderEarningsPage() {
  const ctx = await requireUser('/provider/dashboard/earnings');
  const workspace = await getProviderWorkspaceForUser(ctx.user.id);

  if (!workspace.provider) {
    return (
      <div className="discover-shell light min-h-screen bg-[var(--mainbg)] p-8 text-center text-[var(--fonts-100)]">
        <h1 className="text-2xl font-medium">Create a provider profile first</h1>
        <Link
          href="/provider/onboarding"
          className="mt-4 inline-flex rounded-full bg-[var(--btn-bg)] px-6 py-3 text-xs font-semibold text-[var(--btn-ink)] no-underline"
        >
          Start Onboarding
        </Link>
      </div>
    );
  }

  const summary = await getProviderEarningsSummary(workspace.provider.id);

  return (
    <div className="discover-shell light min-h-screen bg-[var(--mainbg)] text-[var(--fonts-100)]">
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--lines)] pb-6">
          <div>
            <Link
              href="/provider/dashboard"
              className="text-xs font-medium text-[var(--fonts-64)] no-underline hover:text-[var(--fonts-100)]"
            >
              ← Back to Provider Dashboard
            </Link>
            <h1 className="mt-2 text-3xl font-normal tracking-[-0.03em]">
              NGN Earnings &amp; <span className="it">Ledger</span>
            </h1>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-5">
            <p className="text-xs text-[var(--fonts-64)]">Available Balance</p>
            <p className="mt-2 text-2xl font-semibold">
              {formatNairaFromKobo(summary.availableBalanceKobo)}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-5">
            <p className="text-xs text-[var(--fonts-64)]">Net Earned</p>
            <p className="mt-2 text-2xl font-medium">
              {formatNairaFromKobo(summary.grossEarningsKobo)}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-5">
            <p className="text-xs text-[var(--fonts-64)]">Platform Fees</p>
            <p className="mt-2 text-2xl font-medium">
              {formatNairaFromKobo(summary.platformFeesKobo)}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--lines)] bg-[var(--card-surface)] p-5">
            <p className="text-xs text-[var(--fonts-64)]">Payouts Paid</p>
            <p className="mt-2 text-2xl font-medium">
              {formatNairaFromKobo(summary.payoutsPaidKobo)}
            </p>
          </div>
        </div>

        <section className="mt-8 rounded-[1.5rem] border border-[var(--lines)] bg-[var(--card-surface)] p-6">
          <h2 className="text-lg font-medium">Ledger Entries</h2>
          {summary.ledgerEntries.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--fonts-64)]">
              No verified payment entries recorded yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--lines)] text-sm">
              {summary.ledgerEntries.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium capitalize">
                      {entry.entry_type.replace(/_/g, ' ')}
                    </p>
                    <p className="text-xs text-[var(--fonts-64)]">
                      {entry.description}
                    </p>
                  </div>
                  <span className="font-medium">
                    {entry.direction === 'debit' ? '−' : '+'}
                    {formatNairaFromKobo(entry.amount_kobo)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
