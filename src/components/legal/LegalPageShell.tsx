import Link from 'next/link';
import type { ReactNode } from 'react';

export function LegalPageShell({
  title,
  subtitle,
  lastUpdated,
  children,
}: {
  title: string;
  subtitle: string;
  lastUpdated: string;
  children: ReactNode;
}) {
  return (
    <div className="discover-shell light min-h-screen bg-[var(--mainbg)] text-[var(--fonts-100)]">
      <div className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
        <div className="mb-8 border-b border-[var(--lines)] pb-6">
          <Link
            href="/"
            className="text-xs font-medium text-[var(--fonts-64)] no-underline hover:text-[var(--fonts-100)]"
          >
            ← Back to Barb Spa
          </Link>
          <p className="mt-4 text-xs uppercase tracking-[0.14em] text-[var(--fonts-64)]">
            Last updated: {lastUpdated}
          </p>
          <h1 className="mt-1 text-3xl font-normal tracking-[-0.03em] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 text-sm text-[var(--fonts-64)]">{subtitle}</p>
        </div>

        <article className="space-y-6 text-sm leading-relaxed text-[var(--fonts-100)]">
          {children}
        </article>

        <nav
          aria-label="Legal documents"
          className="mt-12 flex flex-wrap gap-4 border-t border-[var(--lines)] pt-6 text-xs text-[var(--fonts-64)]"
        >
          <Link href="/legal/terms" className="hover:text-[var(--fonts-100)]">
            Terms of Service
          </Link>
          <Link href="/legal/privacy" className="hover:text-[var(--fonts-100)]">
            Privacy &amp; NDPR Policy
          </Link>
          <Link
            href="/legal/cancellation-policy"
            className="hover:text-[var(--fonts-100)]"
          >
            Cancellation Policy
          </Link>
          <Link
            href="/legal/provider-agreement"
            className="hover:text-[var(--fonts-100)]"
          >
            Provider Agreement
          </Link>
        </nav>
      </div>
    </div>
  );
}
