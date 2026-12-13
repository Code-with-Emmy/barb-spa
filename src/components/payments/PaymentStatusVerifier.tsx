'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatNairaFromKobo } from '@/lib/format/currency';

export function PaymentStatusVerifier({
  bookingId,
  reference,
}: {
  bookingId: string;
  reference: string | null;
}) {
  const [status, setStatus] = useState<'verifying' | 'succeeded' | 'failed' | 'pending'>(
    reference ? 'verifying' : 'failed',
  );
  const [amountKobo, setAmountKobo] = useState<number>(0);
  const [message, setMessage] = useState<string>(
    reference
      ? 'Verifying transaction with Paystack...'
      : 'Missing payment reference.',
  );

  useEffect(() => {
    if (!reference) return;
    let active = true;

    fetch(`/api/payments/verify?reference=${encodeURIComponent(reference)}`, {
      cache: 'no-store',
    })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Unable to verify payment.');
        }
        return json;
      })
      .then((data) => {
        if (!active) return;
        setAmountKobo(Number(data.amountKobo ?? 0));
        if (data.status === 'succeeded') {
          setStatus('succeeded');
          setMessage('Payment verified and your booking is now confirmed.');
        } else if (data.status === 'failed' || data.status === 'abandoned') {
          setStatus('failed');
          setMessage('Payment was not completed. The slot hold has been released.');
        } else {
          setStatus('pending');
          setMessage('Payment is still processing. Refresh shortly or check your booking.');
        }
      })
      .catch((err) => {
        if (!active) return;
        setStatus('failed');
        setMessage(err instanceof Error ? err.message : 'Verification failed.');
      });

    return () => {
      active = false;
    };
  }, [reference]);

  return (
    <div className="discover-shell light min-h-screen bg-[var(--mainbg)] px-5 py-16 text-[var(--fonts-100)]">
      <div className="mx-auto max-w-lg rounded-[2rem] border border-[var(--lines)] bg-[var(--card-surface)] p-8 text-center">
        <p className="text-xs uppercase tracking-[0.14em] text-[var(--fonts-64)]">
          Server-Verified Payment Check
        </p>
        <h1 className="mt-2 text-3xl font-normal">
          {status === 'succeeded'
            ? 'Booking Confirmed'
            : status === 'failed'
              ? 'Payment Not Completed'
              : 'Checking Payment...'}
        </h1>

        {amountKobo > 0 && (
          <p className="mt-2 text-lg font-semibold">
            {formatNairaFromKobo(amountKobo)}
          </p>
        )}

        <p className="mt-3 text-sm text-[var(--fonts-64)]">{message}</p>

        <div className="mt-6 flex justify-center gap-3">
          <Link
            href={`/bookings/${bookingId}`}
            className="rounded-full bg-[var(--btn-bg)] px-6 py-3 text-xs font-semibold text-[var(--btn-ink)] no-underline hover:bg-[var(--accent)]"
          >
            View Booking Details
          </Link>
        </div>
      </div>
    </div>
  );
}
