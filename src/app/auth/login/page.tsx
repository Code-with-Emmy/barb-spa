'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { DiscoverSvgSprite } from '@/components/discover/DiscoverIcons';
import { isSupabaseConfigured } from '@/lib/supabase/client';

const linkErrors: Record<string, string> = {
  not_configured: 'Authentication is not configured in this environment.',
  link_expired: 'That link has expired. Request a new one below.',
  invalid_link: 'That sign-in link is not valid.',
  inactive: 'This account is not active. Please contact support.',
};

function LoginForm() {
  const [isLight, setIsLight] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get('next') ?? '';
  const linkError = searchParams.get('error');
  const displayedError =
    error || (linkError ? (linkErrors[linkError] ?? '') : '');

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        if (localStorage.getItem('discover-light') === 'false') {
          setIsLight(false);
        }
      } catch {
        // ignore
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, next }),
      });
      const data = (await response.json()) as {
        error?: string;
        redirectTo?: string;
      };

      if (!response.ok) {
        setError(data.error ?? 'We could not sign you in.');
        return;
      }

      router.push(data.redirectTo ?? '/account');
      router.refresh();
    } catch {
      setError('Network error. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`discover-shell ${
        isLight ? 'light' : ''
      } min-h-screen flex flex-col justify-between px-4 py-6 sm:px-8`}
    >
      <DiscoverSvgSprite />

      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[var(--fonts-100)] no-underline"
        >
          <svg className="h-8 w-8">
            <use href="#discover-logo" />
          </svg>
          <span className="text-lg font-medium tracking-[-0.03em]">
            Discover
          </span>
        </Link>

        <Link
          href="/auth/signup"
          className="rounded-full border border-[var(--fonts-20)] px-4 py-2 text-xs font-medium text-[var(--fonts-100)] no-underline hover:border-[var(--accent)]"
        >
          Create account
        </Link>
      </header>

      <main className="mx-auto my-8 w-full max-w-md rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-6 sm:p-9 shadow-xl">
        <div className="mb-6 text-center">
          <h1 className="text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--fonts-100)]">
            Welcome <span className="it text-[1.08em]">back.</span>
          </h1>
          <p className="mt-1.5 text-sm text-[var(--fonts-64)]">
            Sign in to manage your Barb Spa account
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-4 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-700">
            Authentication is not configured in this environment. Set the
            Supabase environment variables to enable sign-in.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {displayedError && (
            <div className="rounded-xl bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
              {displayedError}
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

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-xs font-medium text-[var(--fonts-64)]">
                Password
              </label>
              <Link
                href="/auth/forgot-password"
                className="text-xs font-medium text-[var(--fonts-64)] underline underline-offset-4 hover:text-[var(--fonts-100)]"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[var(--lines)] bg-[var(--card-surface)] px-4 py-3 text-sm text-[var(--fonts-100)] placeholder:text-[var(--fonts-50)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !isSupabaseConfigured}
            className="mt-2 h-12 w-full rounded-full bg-[var(--btn-bg)] text-sm font-semibold text-[var(--btn-ink)] border-0 cursor-pointer transition-colors hover:bg-[var(--accent)] disabled:opacity-50"
          >
            {loading ? 'Signing in…' : 'Sign in →'}
          </button>
        </form>

        <p className="mt-4 text-center text-[11px] leading-relaxed text-[var(--fonts-64)]">
          Dashboard access is determined by your account permissions, not by the
          sign-in form.
        </p>
      </main>

      <footer className="text-center text-xs text-[var(--fonts-64)]">
        New here?{' '}
        <Link
          href="/auth/signup"
          className="font-medium text-[var(--fonts-100)] underline underline-offset-4"
        >
          Create an account
        </Link>
      </footer>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-neutral-500">
          Loading…
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
