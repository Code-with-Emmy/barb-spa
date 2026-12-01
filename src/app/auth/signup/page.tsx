'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DiscoverSvgSprite } from '@/components/discover/DiscoverIcons';
import { isSupabaseConfigured } from '@/lib/supabase/client';

type AccountIntent = 'customer' | 'provider';

export default function SignupPage() {
  const [isLight, setIsLight] = useState(true);
  const [role, setRole] = useState<AccountIntent>('customer');
  const [providerKind, setProviderKind] = useState<'barber' | 'spa' | 'both'>(
    'barber',
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [requiresVerification, setRequiresVerification] = useState(true);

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
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          fullName,
          accountIntent: role,
          providerKind: role === 'provider' ? providerKind : undefined,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        message?: string;
        requiresEmailVerification?: boolean;
      };

      if (!response.ok) {
        setError(data.error ?? 'We could not create that account.');
        return;
      }

      setRequiresVerification(data.requiresEmailVerification ?? true);
      setSuccess(data.message ?? 'Account created.');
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
          href="/auth/login"
          className="rounded-full border border-[var(--fonts-20)] px-4 py-2 text-xs font-medium text-[var(--fonts-100)] no-underline hover:border-[var(--accent)]"
        >
          Sign in instead
        </Link>
      </header>

      <main className="mx-auto my-8 w-full max-w-lg rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-6 sm:p-9 shadow-xl">
        {success ? (
          <div className="text-center">
            <h1 className="text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--fonts-100)]">
              You&apos;re <span className="it text-[1.08em]">in.</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--fonts-64)]">
              {success}
            </p>
            <div className="mt-6 flex flex-col gap-3">
              {requiresVerification ? (
                <Link
                  href={`/auth/verify-email?email=${encodeURIComponent(email)}`}
                  className="rounded-full bg-[var(--btn-bg)] px-4 py-3 text-sm font-semibold text-[var(--btn-ink)] no-underline"
                >
                  Verify your email
                </Link>
              ) : (
                <Link
                  href="/account"
                  className="rounded-full bg-[var(--btn-bg)] px-4 py-3 text-sm font-semibold text-[var(--btn-ink)] no-underline"
                >
                  Open my account
                </Link>
              )}
              <Link
                href="/auth/login"
                className="text-xs font-medium text-[var(--fonts-64)] underline underline-offset-4"
              >
                Go to sign in
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6 text-center">
              <h1 className="text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--fonts-100)]">
                Join <span className="it text-[1.08em]">Discover.</span>
              </h1>
              <p className="mt-1.5 text-sm text-[var(--fonts-64)]">
                Choose how you want to use Discover
              </p>
            </div>

            {/* Role Selector: Customer vs. Service Provider (intent only) */}
            <div className="mb-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('customer')}
                className={`rounded-[1.3rem] border p-4 text-left transition-all cursor-pointer ${
                  role === 'customer'
                    ? 'border-[var(--accent)] bg-[var(--btn-bg)] text-[var(--btn-ink)]'
                    : 'border-[var(--lines)] bg-[var(--card-surface)] text-[var(--fonts-100)]'
                }`}
              >
                <div className="text-sm font-semibold">I&apos;m a Customer</div>
                <div className="mt-1 text-xs opacity-80">
                  Find barbers &amp; spas and manage your bookings
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole('provider')}
                className={`rounded-[1.3rem] border p-4 text-left transition-all cursor-pointer ${
                  role === 'provider'
                    ? 'border-[var(--accent)] bg-[var(--btn-bg)] text-[var(--btn-ink)]'
                    : 'border-[var(--lines)] bg-[var(--card-surface)] text-[var(--fonts-100)]'
                }`}
              >
                <div className="text-sm font-semibold">Service Provider</div>
                <div className="mt-1 text-xs opacity-80">
                  Register interest in offering barber or spa services
                </div>
              </button>
            </div>

            {role === 'provider' && (
              <>
                <div className="mb-4 rounded-xl bg-[var(--card-surface)] p-3 text-xs leading-relaxed text-[var(--fonts-64)]">
                  Provider accounts start as customer accounts. Dashboard access
                  is granted separately after provider onboarding is reviewed —
                  it cannot be selected during signup.
                </div>
                <div className="mb-5">
                  <label className="mb-2 block text-xs font-medium text-[var(--fonts-64)]">
                    What services do you offer?
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { k: 'barber', label: 'Barber' },
                        { k: 'spa', label: 'Spa' },
                        { k: 'both', label: 'Both' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.k}
                        type="button"
                        onClick={() => setProviderKind(item.k)}
                        className={`rounded-full py-2 text-xs font-medium border cursor-pointer transition-colors ${
                          providerKind === item.k
                            ? 'border-transparent bg-[var(--btn-bg)] text-[var(--btn-ink)]'
                            : 'border-[var(--lines)] bg-[var(--card-surface)] text-[var(--fonts-100)]'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {!isSupabaseConfigured && (
              <div className="mb-4 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-700">
                Authentication is not configured in this environment. Set the
                Supabase environment variables to enable registration.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--fonts-64)]">
                  {role === 'provider'
                    ? 'Your Name or Shop Name'
                    : 'Your Full Name'}
                </label>
                <input
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={
                    role === 'provider'
                      ? 'Marcus Vance / Fade Studio'
                      : 'Alex Morgan'
                  }
                  className="w-full rounded-xl border border-[var(--lines)] bg-[var(--card-surface)] px-4 py-3 text-sm text-[var(--fonts-100)] placeholder:text-[var(--fonts-50)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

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
                <label className="mb-1.5 block text-xs font-medium text-[var(--fonts-64)]">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-xl border border-[var(--lines)] bg-[var(--card-surface)] px-4 py-3 text-sm text-[var(--fonts-100)] placeholder:text-[var(--fonts-50)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !isSupabaseConfigured}
                className="mt-2 h-12 w-full rounded-full bg-[var(--btn-bg)] text-sm font-semibold text-[var(--btn-ink)] border-0 cursor-pointer transition-colors hover:bg-[var(--accent)] disabled:opacity-50"
              >
                {loading ? 'Creating account…' : 'Create account →'}
              </button>
            </form>
          </>
        )}
      </main>

      <footer className="text-center text-xs text-[var(--fonts-64)]">
        Already have an account?{' '}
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
