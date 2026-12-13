"use client";

import React from "react";
import Link from "next/link";
import { HoverStagger } from "./DiscoverIcons";

const EXPLORE_LINKS = [
  { label: "Top", href: "#hero" },
  { label: "What we do", href: "#how" },
  { label: "Barber & Spa", href: "#pdp" },
  { label: "Our team", href: "#team" },
  { label: "How to book", href: "#list" },
];

const CATEGORY_LINKS = [
  { label: "Barbershops & Barbers", href: "/categories/barbershops-barbers" },
  { label: "Hair Salons & Stylists", href: "/categories/hair-salons-stylists" },
  { label: "Spas & Skincare", href: "/categories/spas-skincare" },
  { label: "Nail Technicians", href: "/categories/nail-technicians-salons" },
  { label: "Makeup Artists", href: "/categories/makeup-artists" },
];

const PRO_LINKS = [
  { label: "Join as a Barber or Spa", href: "/auth/signup" },
  { label: "Worker Sign In", href: "/auth/login" },
  { label: "My Daily Bookings", href: "/staff/dashboard" },
  { label: "Manage Shop & Team", href: "/admin/dashboard" },
  { label: "Customer Account", href: "/account" },
];

const LAGOS_AREAS = [
  { label: "Lekki Phase 1", href: "/discover?area=lagos-lekki-phase-1" },
  { label: "Victoria Island", href: "/discover?area=lagos-victoria-island" },
  { label: "Ikoyi", href: "/discover?area=lagos-ikoyi" },
  { label: "Ikeja", href: "/discover?area=lagos-ikeja" },
  { label: "Yaba", href: "/discover?area=lagos-yaba" },
];

export function DiscoverFooter() {
  const year = new Date().getFullYear();

  return (
    <footer
      aria-label="Site footer"
      className="relative border-t border-[var(--lines)] bg-[var(--secondbg)] text-[var(--fonts-100)]"
    >
      <div className="mx-auto max-w-[1440px] px-5 pt-16 pb-8 sm:px-8 sm:pt-24 sm:pb-10">
        {/* Bold Top CTA Band */}
        <div className="flex flex-col justify-between gap-10 border-b border-[var(--lines)] pb-14 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="mb-4 flex items-center gap-2.5 text-xs uppercase tracking-[0.14em] text-[var(--fonts-64)]">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
              <span>Lagos Beauty &amp; Grooming</span>
            </div>
            <h2 className="text-[clamp(2.35rem,5.2vw,4.6rem)] font-normal leading-[0.98] tracking-[-0.04em] text-[var(--fonts-100)]">
              Ready for your next <span className="it">session</span>?
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--fonts-64)] sm:text-base">
              Find trusted barbers, salons, and skincare spas across Lagos—book
              in-store or at-home in minutes, or list your studio to reach new
              clients.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/discover"
              data-hover-stagger-wrap
              className="inline-flex h-[3.25rem] items-center justify-center rounded-full bg-[var(--btn-bg)] px-7 text-sm font-semibold text-[var(--btn-ink)] no-underline transition-colors hover:bg-[var(--accent)]"
            >
              <HoverStagger text="Browse Barbers & Spas" />
            </Link>
            <Link
              href="/book"
              className="inline-flex h-[3.25rem] items-center justify-center rounded-full border border-[var(--fonts-20)] bg-transparent px-7 text-sm font-medium text-[var(--fonts-100)] no-underline transition-colors hover:border-[var(--accent)] hover:bg-[var(--mainbg)]"
            >
              Book a Session
            </Link>
          </div>
        </div>

        {/* Navigation Columns */}
        <div className="grid grid-cols-2 gap-10 border-b border-[var(--lines)] py-12 sm:py-16 lg:grid-cols-4">
          <div>
            <p className="mb-4 text-xs font-medium uppercase tracking-[0.14em] text-[var(--fonts-50)]">
              Explore
            </p>
            <ul className="space-y-2.5">
              {EXPLORE_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="text-sm font-medium text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-4 text-xs font-medium uppercase tracking-[0.14em] text-[var(--fonts-50)]">
              Categories
            </p>
            <ul className="space-y-2.5">
              {CATEGORY_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm font-medium text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-4 text-xs font-medium uppercase tracking-[0.14em] text-[var(--fonts-50)]">
              For Barbers &amp; Spas
            </p>
            <ul className="space-y-2.5">
              {PRO_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm font-medium text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-4 text-xs font-medium uppercase tracking-[0.14em] text-[var(--fonts-50)]">
              Lagos Areas
            </p>
            <ul className="space-y-2.5">
              {LAGOS_AREAS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm font-medium text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bold Oversized Brand Display */}
        <div className="py-10 sm:py-14">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-5">
              <svg
                className="h-[clamp(2.5rem,7vw,6.25rem)] w-[clamp(2.5rem,7vw,6.25rem)] shrink-0 text-[var(--fonts-100)]"
                aria-hidden="true"
              >
                <use href="#discover-logo" />
              </svg>
              <span className="text-[clamp(3.1rem,12.5vw,10.5rem)] font-medium uppercase leading-[0.86] tracking-[-0.055em] text-[var(--fonts-100)] select-none">
                BARB SPA
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Meta Bar */}
        <div className="flex flex-col items-start justify-between gap-3 border-t border-[var(--lines)] pt-6 text-xs text-[var(--fonts-64)] sm:flex-row sm:items-center">
          <p>© {year} Barb Spa. Lagos, Nigeria.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/legal/terms" className="text-[var(--fonts-64)] no-underline hover:text-[var(--fonts-100)]">
              Terms
            </Link>
            <Link href="/legal/privacy" className="text-[var(--fonts-64)] no-underline hover:text-[var(--fonts-100)]">
              Privacy
            </Link>
            <Link href="/legal/cancellation-policy" className="text-[var(--fonts-64)] no-underline hover:text-[var(--fonts-100)]">
              Cancellation
            </Link>
            <Link href="/legal/provider-agreement" className="text-[var(--fonts-64)] no-underline hover:text-[var(--fonts-100)]">
              Provider Terms
            </Link>
          </div>
          <a
            href="#hero"
            className="font-medium text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
          >
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
