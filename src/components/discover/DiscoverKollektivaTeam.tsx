"use client";

import React, { useState } from "react";
import Link from "next/link";
import { TEAM_ARTISANS } from "@/data/discoverData";

/**
 * Clean, minimal Kollektiva full-viewport team section with plain,
 * warm everyday words and a direct "Book now" link to /book.
 */
export function DiscoverKollektivaTeam() {
  const [active, setActive] = useState(0);
  const slide = TEAM_ARTISANS[active];

  return (
    <section
      id="team"
      className="relative mt-[6rem] md:mt-[8rem] h-screen w-full overflow-hidden font-geist text-white bg-[#171310]"
    >
      {/* All 8 Full-Bleed Stacked Portraits */}
      {TEAM_ARTISANS.map((member, idx) => (
        <div
          key={member.id}
          aria-hidden={idx !== active}
          className={`absolute inset-0 bg-cover bg-center transition-opacity duration-700 ease-out ${
            idx === active ? "opacity-100" : "opacity-0"
          }`}
          style={{ backgroundImage: `url("${member.image}")` }}
        />
      ))}

      {/* Soft Vignette */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-black/10 to-black/40" />

      {/* Content Layer */}
      <div className="relative z-10 flex h-full flex-col justify-between px-6 pb-6 pt-20 sm:px-10 sm:pb-8 sm:pt-24 lg:px-16">
        {/* Top Zone — Simple Headline + Plain-Language Bio */}
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between md:gap-16">
          <h2 className="max-w-xl text-3xl font-normal leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-7xl">
            Meet the barbers and spa pros ready for{"\u00A0"}you
          </h2>

          <p
            key={slide.name}
            className="max-w-xs text-sm font-medium leading-relaxed text-white/85 sm:text-base md:pt-2 animate-[fadeIn_0.5s_ease]"
          >
            {slide.description}
          </p>
        </div>

        {/* Bottom Zone — 8 Avatars + Clean 4-Item Footer */}
        <div className="flex flex-col gap-8">
          <div className="flex items-end gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-3 sm:overflow-visible sm:pb-0">
            {TEAM_ARTISANS.map((member, idx) => {
              const isActive = idx === active;
              return (
                <button
                  key={member.id}
                  type="button"
                  aria-label={`Show ${member.name}`}
                  onClick={() => setActive(idx)}
                  className="flex shrink-0 flex-col items-center gap-2 bg-transparent border-0 p-0 cursor-pointer"
                >
                  <span
                    className={`h-1 w-1 rounded-full bg-white transition-opacity duration-300 ${
                      isActive ? "opacity-100" : "opacity-0"
                    }`}
                  />
                  <span className="block h-10 w-10 overflow-hidden rounded-full sm:h-14 sm:w-14">
                    <img
                      src={member.image}
                      alt={member.name}
                      className="h-full w-full object-cover"
                    />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-5 text-sm font-medium">
            <span
              key={slide.name}
              className="text-white animate-[fadeIn_0.5s_ease]"
            >
              {slide.name}
            </span>

            <span key={slide.role} className="hidden text-white/75 sm:inline">
              {slide.role}
            </span>

            <span className="hidden text-white/75 md:inline">
              Open every day
            </span>

            <Link
              href={`/book?person=${encodeURIComponent(slide.name)}`}
              className="text-white underline underline-offset-4 transition-colors hover:text-white/70"
            >
              Book now
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
