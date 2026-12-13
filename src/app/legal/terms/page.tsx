import type { Metadata } from 'next';
import { LegalPageShell } from '@/components/legal/LegalPageShell';

export const metadata: Metadata = {
  title: 'Terms of Service | Barb Spa',
  description: 'Marketplace terms of service for Barb Spa Nigeria.',
};

export default function TermsPage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      subtitle="Rules governing discovery, booking, and NGN payments on the Barb Spa marketplace."
      lastUpdated="December 2026"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-medium">1. Marketplace Role</h2>
        <p className="text-[var(--fonts-64)]">
          Barb Spa operates a digital booking and payment marketplace connecting customers in Nigeria with independent beauty and personal-care professionals and registered establishments (&quot;Providers&quot;). Barb Spa facilitates scheduling, verified NGN payments, and dispute mediation, while Providers remain responsible for performing booked services.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">2. Booking Confirmation</h2>
        <p className="text-[var(--fonts-64)]">
          Temporary slot holds and provider-approval requests are not confirmed appointments. A booking is confirmed only after required NGN deposit or full payment is verified by our server with Paystack.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-medium">3. Safety &amp; Acceptable Use</h2>
        <p className="text-[var(--fonts-64)]">
          All users must provide accurate contact information and treat studios, staff, and customers with respect. Fraudulent bookings, chargeback abuse, or harassment result in immediate account suspension.
        </p>
      </section>
    </LegalPageShell>
  );
}
