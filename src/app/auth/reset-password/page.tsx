'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DiscoverSvgSprite } from '@/components/discover/DiscoverIcons';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? 'We could not update your password.');
        return;
      }
      setSuccess(true);
      setTimeout(() => {
        router.push('/account');
        router.refresh();
      }, 1200);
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
      </header>

      <main className="mx-auto my-8 w-full max-w-md rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-6 sm:p-9 shadow-xl">
        <div className="mb-6 text-center">
          <h1 className="text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--fonts-100)]">
            Choose a <span className="it text-[1.08em]">new password.</span>
          </h1>
          <p className="mt-1.5 text-sm text-[var(--fonts-64)]">
            Use at least 8 characters. This link is single-use and time-limited.
          </p>
        </div>

        {success ? (
          <div className="rounded-xl bg-emerald-500/10 p-4 text-sm text-emerald-700">
            Password updated. Taking you to your account…
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl bg-red-500/10 p-3 text-xs text-red-600">
                {error}{' '}
                <Link
                  href="/auth/forgot-password"
                  className="font-medium underline underline-offset-4"
                >
                  Request a new link
                </Link>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--fonts-64)]">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[var(--lines)] bg-[var(--card-surface)] px-4 py-3 text-sm text-[var(--fonts-100)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--fonts-64)]">
                Confirm Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full rounded-xl border border-[var(--lines)] bg-[var(--card-surface)] px-4 py-3 text-sm text-[var(--fonts-100)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 h-12 w-full rounded-full bg-[var(--btn-bg)] text-sm font-semibold text-[var(--btn-ink)] border-0 cursor-pointer transition-colors hover:bg-[var(--accent)] disabled:opacity-50"
            >
              {loading ? 'Updating…' : 'Update password →'}
            </button>
          </form>
        )}
      </main>

      <footer className="text-center text-xs text-[var(--fonts-64)]">
        Barb Spa · Discover account
      </footer>
    </div>
  );
}
