import type { Metadata } from 'next';
import { LegalPageShell } from '@/components/legal/LegalPageShell';

export const metadata: Metadata = {
  title: 'Provider Marketplace Agreement | Barb Spa',
  description: 'Verification, commission, and payout terms for barbers, salons, and spas on Barb Spa.',
};

export default function ProviderAgreementPage() {
  return (
    <LegalPageShell
      title="Provider Marketplace Agreement"
      subtitle="Terms for independent professionals and beauty establishments operating on Barb Spa."
      lastUpdated="December 2026"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-medium">1. Verification &amp; Approval</h2>
        <p className="text-[var(--fonts-64)]">
          Providers must submit valid identity (NIN/Passport/Driver&apos;s Licence) or business registration (CAC) records and receive administrator approval before appearing publicly or accepting bookings.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">2. Platform Commission &amp; NGN Payouts</h2>
        <p className="text-[var(--fonts-64)]">
          Each verified booking records the applicable platform commission in our immutable ledger. Net provider earnings are settled in NGN to verified Nigerian bank accounts according to the pilot payout schedule.
        </p>
      </section>
    </LegalPageShell>
  );
}
