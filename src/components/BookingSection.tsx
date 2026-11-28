"use client";

import React from "react";
import Link from "next/link";

export const BookingSection: React.FC = () => {
  return (
    <section className="py-16 text-center">
      <Link
        href="/book"
        className="inline-flex h-12 items-center justify-center rounded-full bg-[var(--btn-bg)] px-8 text-sm font-medium text-[var(--btn-ink)] no-underline hover:bg-[var(--accent)]"
      >
        Book Now →
      </Link>
    </section>
  );
};
