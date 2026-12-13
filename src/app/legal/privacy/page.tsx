import type { Metadata } from 'next';
import { LegalPageShell } from '@/components/legal/LegalPageShell';

export const metadata: Metadata = {
  title: 'Privacy & NDPR Policy | Barb Spa',
  description: 'How Barb Spa collects, protects, and processes personal data under Nigerian data protection standards.',
};

export default function PrivacyPage() {
  return (
    <LegalPageShell
      title="Privacy & NDPR Policy"
      subtitle="Data protection commitments aligned with the Nigeria Data Protection Act (NDPA)."
      lastUpdated="December 2026"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-medium">1. Information We Collect</h2>
        <p className="text-[var(--fonts-64)]">
          We collect account identity details (name, email, phone), booking history, saved Lagos addresses for at-home services, and verified provider KYC documents. Payment card numbers and CVVs are handled exclusively by Paystack and never stored by Barb Spa.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">2. Address &amp; Document Confidentiality</h2>
        <p className="text-[var(--fonts-64)]">
          Exact customer home addresses and provider verification documents are protected by strict row-level security and are never exposed on public discovery pages.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">3. Your Rights</h2>
        <p className="text-[var(--fonts-64)]">
          You can opt out of SMS, WhatsApp, or promotional messages and request a data export or account deletion directly from your Customer Account settings.
        </p>
      </section>
    </LegalPageShell>
  );
}
