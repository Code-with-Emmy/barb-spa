import { requireUser } from '@/lib/auth-server';
import { PaymentStatusVerifier } from '@/components/payments/PaymentStatusVerifier';

export const dynamic = 'force-dynamic';

export default async function BookingPaymentStatusPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ reference?: string }>;
}) {
  const { id } = await params;
  const { reference } = await searchParams;
  await requireUser(`/bookings/${id}/payment-status`);

  return (
    <PaymentStatusVerifier bookingId={id} reference={reference ?? null} />
  );
}
