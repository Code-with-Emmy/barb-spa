'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { DiscoverSvgSprite } from '@/components/discover/DiscoverIcons';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get('email') ?? '';
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleResend = async () => {
    if (!email) {
      setError('Open this page from your signup confirmation to resend.');
      return;
    }
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as {
        error?: string;
        message?: string;
      };
      if (!response.ok) {
        setError(data.error ?? 'We could not resend the email.');
        return;
      }
      setMessage(data.message ?? 'Verification email sent.');
    } catch {
      setError('Network error. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto my-8 w-full max-w-md rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-6 sm:p-9 shadow-xl">
      <div className="mb-6 text-center">
        <h1 className="text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--fonts-100)]">
          Verify your <span className="it text-[1.08em]">email.</span>
        </h1>
        <p className="mt-1.5 text-sm text-[var(--fonts-64)]">
          {email
            ? `We sent a verification link to ${email}.`
            : 'Open the verification link from your email to finish setting up your account.'}
        </p>
      </div>

      {message && (
        <div className="mb-4 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-700">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="space-y-3">
        <button
          type="button"
          onClick={handleResend}
          disabled={loading}
          className="h-12 w-full rounded-full bg-[var(--btn-bg)] text-sm font-semibold text-[var(--btn-ink)] border-0 cursor-pointer transition-colors hover:bg-[var(--accent)] disabled:opacity-50"
        >
          {loading ? 'Sending…' : 'Resend verification email'}
        </button>
        <Link
          href="/auth/login"
          className="block text-center text-xs font-medium text-[var(--fonts-64)] underline underline-offset-4"
        >
          Back to sign in
        </Link>
      </div>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="discover-shell light min-h-screen flex flex-col justify-between px-4 py-6 sm:px-8">
      <DiscoverSvgSprite />
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[var(--fonts-100)] no-underline"
        >
          <svg className="h-8 w-8">
            <use href="#discover-logo" />
          </svg>
          <span className="text-lg font-medium tracking-[-0.03em]">Discover</span>
        </Link>
      </header>
      <Suspense
        fallback={
          <div className="min-h-[40vh] flex items-center justify-center text-sm text-neutral-500">
            Loading…
          </div>
        }
      >
        <VerifyEmailContent />
      </Suspense>
      <footer className="text-center text-xs text-[var(--fonts-64)]">
        Barb Spa · Discover account
      </footer>
    </div>
  );
}
