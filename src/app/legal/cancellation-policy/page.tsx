import type { Metadata } from 'next';
import { LegalPageShell } from '@/components/legal/LegalPageShell';

export const metadata: Metadata = {
  title: 'Cancellation & Refund Policy | Barb Spa',
  description: 'Cancellation windows, deposits, and NGN refund rules on Barb Spa.',
};

export default function CancellationPolicyPage() {
  return (
    <LegalPageShell
      title="Cancellation & Refund Policy"
      subtitle="Clear, snapshotted cancellation rules shown before you confirm any booking."
      lastUpdated="December 2026"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-medium">1. Policy Tiers</h2>
        <ul className="list-disc pl-5 text-[var(--fonts-64)] space-y-1.5">
          <li><strong>Flexible (24h):</strong> Full deposit refund when cancelled at least 24 hours before the scheduled Africa/Lagos start time.</li>
          <li><strong>Moderate (48h):</strong> Full deposit refund when cancelled at least 48 hours prior.</li>
          <li><strong>Strict (72h):</strong> Full deposit refund when cancelled at least 72 hours prior.</li>
        </ul>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">2. Provider Cancellations &amp; No-Shows</h2>
        <p className="text-[var(--fonts-64)]">
          If a Provider cancels a confirmed booking or fails to honour an appointment, customers are entitled to a 100% NGN refund of amounts paid.
        </p>
      </section>
    </LegalPageShell>
  );
}
