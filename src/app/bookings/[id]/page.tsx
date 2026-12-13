import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth-server';
import { getBookingDetailForActor } from '@/lib/services/booking-service';
import { BookingDetailView } from '@/components/booking/BookingDetailView';

export const dynamic = 'force-dynamic';

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireUser(`/bookings/${id}`);
  const detail = await getBookingDetailForActor(id);

  if (!detail) {
    notFound();
  }

  const isProviderActor = detail.booking.customer_id !== ctx.user.id;

  return (
    <BookingDetailView
      initialDetail={detail}
      isProviderActor={isProviderActor}
    />
  );
}
