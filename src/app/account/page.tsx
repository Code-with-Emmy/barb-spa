import Link from 'next/link';
import { requireUser } from '@/lib/auth-server';
import { SignOutButton } from '@/components/auth/SignOutButton';
import { DiscoverSvgSprite } from '@/components/discover/DiscoverIcons';

export const dynamic = 'force-dynamic';

const roleLabel: Record<string, string> = {
  customer: 'Customer',
  staff: 'Provider staff',
  admin: 'Administrator',
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const { supabase, user, profile } = await requireUser('/account');

  const [{ data: addresses }, { data: customerProfile }] = await Promise.all([
    supabase
      .from('customer_addresses')
      .select('id, label, address_line, area, city, state, country, is_default')
      .order('created_at', { ascending: true }),
    supabase.from('customer_profiles').select('*').maybeSingle(),
  ]);

  const emailVerified = Boolean(user.email_confirmed_at);

  return (
    <div className="discover-shell light min-h-screen flex flex-col px-4 py-6 sm:px-8">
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
        <div className="flex items-center gap-3">
          <Link
            href="/book"
            className="rounded-full border border-[var(--fonts-20)] px-4 py-2 text-xs font-medium text-[var(--fonts-100)] no-underline hover:border-[var(--accent)]"
          >
            Book a visit
          </Link>
          <SignOutButton
            className="rounded-full border border-[var(--fonts-20)] px-4 py-2 text-xs font-medium text-[var(--fonts-100)] hover:border-[var(--accent)] disabled:opacity-60"
            showIcon={false}
          />
        </div>
      </header>

      <main className="mx-auto my-8 w-full max-w-3xl space-y-5">
        {error === 'forbidden' && (
          <div className="rounded-2xl bg-red-500/10 p-4 text-sm text-red-600">
            You do not have permission to open that area.
          </div>
        )}

        {!emailVerified && (
          <div className="rounded-2xl border border-[var(--lines)] bg-[var(--secondbg)] p-4 text-sm text-[var(--fonts-64)]">
            Your email address is not verified yet.{' '}
            <Link
              href={`/auth/verify-email?email=${encodeURIComponent(user.email ?? '')}`}
              className="font-medium text-[var(--fonts-100)] underline underline-offset-4"
            >
              Verify your email
            </Link>
          </div>
        )}

        <section className="rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-6 sm:p-9 shadow-xl">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--fonts-64)]">
                Your account
              </p>
              <h1 className="mt-1 text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--fonts-100)]">
                {profile.full_name || 'Welcome'}{' '}
                <span className="it text-[1.08em]">back.</span>
              </h1>
              <p className="mt-1.5 text-sm text-[var(--fonts-64)]">
                {profile.email ?? user.email}
              </p>
            </div>
            <span className="rounded-full bg-[var(--card-surface)] px-3 py-1.5 text-xs font-medium text-[var(--fonts-100)]">
              {roleLabel[profile.role] ?? profile.role}
            </span>
          </div>

          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-[var(--card-surface)] p-4">
              <dt className="text-xs text-[var(--fonts-64)]">Status</dt>
              <dd className="mt-1 text-sm font-medium capitalize text-[var(--fonts-100)]">
                {profile.status}
              </dd>
            </div>
            <div className="rounded-2xl bg-[var(--card-surface)] p-4">
              <dt className="text-xs text-[var(--fonts-64)]">Email</dt>
              <dd className="mt-1 text-sm font-medium text-[var(--fonts-100)]">
                {emailVerified ? 'Verified' : 'Pending verification'}
              </dd>
            </div>
            <div className="rounded-2xl bg-[var(--card-surface)] p-4">
              <dt className="text-xs text-[var(--fonts-64)]">Phone</dt>
              <dd className="mt-1 text-sm font-medium text-[var(--fonts-100)]">
                {profile.phone || 'Not set'}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            {profile.role === 'admin' && (
              <Link
                href="/admin/dashboard"
                className="rounded-full bg-[var(--btn-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-ink)] no-underline"
              >
                Open admin dashboard
              </Link>
            )}
            {profile.role === 'staff' && (
              <Link
                href="/staff/dashboard"
                className="rounded-full bg-[var(--btn-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-ink)] no-underline"
              >
                Open provider dashboard
              </Link>
            )}
            {profile.role === 'customer' && (
              <p className="rounded-2xl bg-[var(--card-surface)] px-4 py-2 text-xs text-[var(--fonts-64)]">
                Provider tools are separate from your customer account. Provider
                onboarding is reviewed before dashboard access is granted.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-[2rem] border border-[var(--lines)] bg-[var(--secondbg)] p-6 sm:p-9">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-[var(--fonts-100)]">
              Saved addresses
            </h2>
            <span className="text-xs text-[var(--fonts-64)]">
              {addresses?.length ?? 0} saved
            </span>
          </div>

          {addresses && addresses.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {addresses.map((address) => (
                <li
                  key={address.id}
                  className="rounded-2xl bg-[var(--card-surface)] p-4 text-sm text-[var(--fonts-100)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium">{address.label}</span>
                    {address.is_default && (
                      <span className="text-xs text-[var(--fonts-64)]">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[var(--fonts-64)]">
                    {[address.address_line, address.area, address.city, address.state]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-[var(--fonts-64)]">
              No saved addresses yet. Address management arrives with the booking
              marketplace.
            </p>
          )}

          {customerProfile?.marketing_opt_in ? (
            <p className="mt-4 text-xs text-[var(--fonts-64)]">
              Marketing emails are currently enabled.
            </p>
          ) : null}
        </section>
      </main>

      <footer className="mt-auto text-center text-xs text-[var(--fonts-64)]">
        Barb Spa · Discover account
      </footer>
    </div>
  );
}
