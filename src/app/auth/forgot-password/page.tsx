'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DiscoverSvgSprite } from '@/components/discover/DiscoverIcons';
import { isSupabaseConfigured } from '@/lib/supabase/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as {
        error?: string;
        message?: string;
      };
      if (!response.ok) {
        setError(data.error ?? 'We could not send a reset email.');
        return;
      }
      setMessage(
        data.message ??
          'If an account exists for that address, a reset link has been sent.',
      );
    } catch {
      setError('Network error. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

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
        <Link
          href="/auth/login"
          className="rounded-full border border-[var(--fonts-20)] px-4 py-2 text-xs font-medium text-[var(--fonts-100)] no-underline hover:border-[var(--accent)]"
        >
          Back to sign in
        </Link>
      </header>

      <main className="mx-auto my-8 w-full max-w-md rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-6 sm:p-9 shadow-xl">
        <div className="mb-6 text-center">
          <h1 className="text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--fonts-100)]">
            Reset <span className="it text-[1.08em]">password.</span>
          </h1>
          <p className="mt-1.5 text-sm text-[var(--fonts-64)]">
            We&apos;ll email you a secure link to choose a new password.
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-4 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-700">
            Authentication is not configured in this environment.
          </div>
        )}

        {message ? (
          <div className="rounded-xl bg-emerald-500/10 p-4 text-sm text-emerald-700">
            {message}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl bg-red-500/10 p-3 text-xs text-red-600">
                {error}
              </div>
            )}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--fonts-64)]">
                Email Address
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className="w-full rounded-xl border border-[var(--lines)] bg-[var(--card-surface)] px-4 py-3 text-sm text-[var(--fonts-100)] placeholder:text-[var(--fonts-50)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !isSupabaseConfigured}
              className="mt-2 h-12 w-full rounded-full bg-[var(--btn-bg)] text-sm font-semibold text-[var(--btn-ink)] border-0 cursor-pointer transition-colors hover:bg-[var(--accent)] disabled:opacity-50"
            >
              {loading ? 'Sending…' : 'Send reset link →'}
            </button>
          </form>
        )}
      </main>

      <footer className="text-center text-xs text-[var(--fonts-64)]">
        Remembered it?{' '}
        <Link
          href="/auth/login"
          className="font-medium text-[var(--fonts-100)] underline underline-offset-4"
        >
          Sign in
        </Link>
      </footer>
    </div>
  );
}
