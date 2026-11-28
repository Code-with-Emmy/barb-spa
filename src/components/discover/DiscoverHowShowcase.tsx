"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  PARTNER_WORDMARKS,
  SHOWCASE_CELLS,
  SHOWCASE_INPUT_IMAGE,
} from "@/data/discoverData";
import { splitElementWords } from "./DiscoverIcons";

export function DiscoverHowShowcase() {
  const sectionWrapRef = useRef<HTMLDivElement>(null);
  const howHeadingRef = useRef<HTMLHeadingElement>(null);
  const showcaseHeadingRef = useRef<HTMLHeadingElement>(null);
  const crawlWindowRef = useRef<HTMLDivElement>(null);
  const phraseRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [selectedIds, setSelectedIds] = useState<string[]>(
    SHOWCASE_CELLS.filter((c) => c.selected).map((c) => c.id)
  );

  const toggleCell = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const shell = sectionWrapRef.current?.closest(".discover-shell") as HTMLElement | null;
    const styles = getComputedStyle(shell || document.body);
    const flashA = styles.getPropertyValue("--flash-a").trim() || "#b87932";
    const flashB = styles.getPropertyValue("--flash-b").trim() || "#dfab6b";

    const targets = [howHeadingRef.current, showcaseHeadingRef.current].filter(
      Boolean
    ) as HTMLElement[];

    const triggers: ScrollTrigger[] = [];

    targets.forEach((el) => {
      const words = splitElementWords(el, "flash-word");
      if (reduced) return;

      gsap.set(words, { opacity: 0, color: flashA });

      const st = ScrollTrigger.create({
        trigger: el,
        start: "top 90%",
        once: true,
        onEnter: () => {
          gsap.to(words, {
            keyframes: [
              { opacity: 1, color: flashA, duration: 0.2, ease: "power2.out" },
              { color: flashB, duration: 0.05 },
              { color: "var(--fonts-100)", duration: 0.1 },
            ],
            stagger: 0.1,
          });
        },
      });
      triggers.push(st);
    });

    return () => {
      triggers.forEach((t) => t.kill());
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    const fadeFinish = 0.15;

    const updateBrightness = () => {
      const win = crawlWindowRef.current;
      if (win) {
        const winRect = win.getBoundingClientRect();
        const H = winRect.height;

        phraseRefs.current.forEach((phrase) => {
          if (!phrase) return;
          const r = phrase.getBoundingClientRect();
          const top = r.top - winRect.top;
          const bottom = top + r.height;

          let opacity = 0.2;
          if (bottom > 0 && top < H && H > 0) {
            const n = Math.min(1, Math.max(0, 1 - bottom / H));
            const p = Math.min(1, Math.max(0, n / (1 - fadeFinish)));
            opacity = 0.2 + 0.8 * p;
          }
          phrase.style.opacity = opacity.toFixed(3);
        });
      }
      rafId = requestAnimationFrame(updateBrightness);
    };

    rafId = requestAnimationFrame(updateBrightness);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const crawlPhrases = [
    { plain: "Book a haircut", italic: "" },
    { plain: "Relax at the spa", italic: "" },
    { plain: "Grow your ", italic: "shop" },
  ];

  return (
    <div ref={sectionWrapRef}>
      {/* SECTION 2: SIMPLE, UNCLUTTERED "WHAT WE DO" */}
      <section
        id="how"
        className="relative flex flex-col border-t border-[var(--lines)] px-[1rem] py-[5rem] md:px-[2rem] md:pt-[9rem] md:pb-[7rem]"
      >
        <div className="flex flex-col lg:flex-row items-stretch gap-[2rem] lg:gap-[4rem]">
          {/* Left Column */}
          <div className="flex w-full lg:w-[33rem] flex-none flex-col gap-[2rem] lg:gap-[3.5rem] pb-[2rem] lg:pb-0 lg:pt-[2rem]">
            <span className="u-tag text-[var(--fonts-100)]">For everyone</span>
            <h2
              ref={howHeadingRef}
              data-flash
              className="text-[2.5rem] md:text-[4.6rem] font-normal leading-[1.02] tracking-[-0.06rem] md:tracking-[-0.14rem] text-[var(--fonts-100)]"
            >
              Easy for <span className="it text-[1.06em]">clients,</span>
              <br />
              great for <span className="it text-[1.06em]">barbers</span>
              <br />
              &amp; spas.
            </h2>
          </div>

          {/* Right Crawling Column */}
          <div ref={crawlWindowRef} className="how__crawl-window">
            {[0, 1].map((colIdx) => (
              <div
                key={colIdx}
                aria-hidden={colIdx === 1 ? "true" : undefined}
                className="how__crawl-col"
              >
                {crawlPhrases.map((p, pIdx) => {
                  const flatIdx = colIdx * crawlPhrases.length + pIdx;
                  return (
                    <div
                      key={`${colIdx}-${pIdx}`}
                      ref={(el) => {
                        phraseRefs.current[flatIdx] = el;
                      }}
                      className="py-[1rem] pb-[1.2rem] md:pt-[1.6rem] md:pb-[1.9rem]"
                    >
                      <div className="whitespace-nowrap text-[2.6rem] md:text-[6.5rem] font-medium leading-none tracking-[-0.08rem] md:tracking-[-0.24rem] text-[var(--fonts-100)]">
                        {p.plain}
                        {p.italic && (
                          <span className="it text-[1.06em] font-normal tracking-[-0.04rem] md:tracking-[-0.1rem]">
                            {p.italic}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Clean Marquee Row */}
        <div className="mt-[2.5rem] md:mt-[4.5rem] flex flex-col lg:flex-row items-start gap-[1.25rem] lg:gap-0 border-t border-[var(--lines)] pt-[2.5rem]">
          <div className="w-full lg:w-[33rem] flex-none">
            <span className="u-tag text-[var(--fonts-100)]">What you get</span>
          </div>

          <div className="relative flex w-full flex-1 min-w-0 overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-0 top-0 z-[2] w-[4rem] md:w-[6.5rem]"
              style={{
                background:
                  "linear-gradient(-90deg, var(--mainbg), var(--mainbg-gradient))",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 top-0 z-[2] w-[4rem] md:w-[6.5rem]"
              style={{
                background:
                  "linear-gradient(90deg, var(--mainbg), var(--mainbg-gradient))",
              }}
            />

            {[0, 1].map((rowIdx) => (
              <div
                key={rowIdx}
                aria-hidden={rowIdx === 1 ? "true" : undefined}
                className="how__marquee-row"
              >
                {PARTNER_WORDMARKS.map((wm, wmIdx) => (
                  <div
                    key={`${rowIdx}-${wmIdx}`}
                    className="flex h-[6.5rem] w-[9rem] md:h-[9.5rem] md:w-[13rem] flex-none items-center justify-center rounded-[1rem] bg-[var(--secondbg)] text-[var(--fonts-100)]"
                  >
                    <span className={`wm wm-${wm.variant}`}>
                      {wm.variant === "d" && <i />}
                      {wm.name}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: CLEAN VISUAL SHOWCASE PANEL */}
      <section className="flex flex-col">
        <div id="pdp" className="-mt-[6.5rem] pt-[6.5rem]" />
        <div className="relative flex h-[36.5rem] md:h-[66rem] lg:h-[70rem] w-full flex-col items-start justify-between overflow-hidden rounded-[1.5rem] md:rounded-[3rem] bg-[var(--secondbg)] p-[2rem] md:p-[5rem]">
          {/* Spark CTA Button -> /book */}
          <Link
            href="/book"
            aria-label="Go to booking page"
            className="absolute right-[2rem] top-[1.35rem] md:top-auto md:bottom-[1.5rem] md:right-[1.5rem] z-[5] flex h-[2.5rem] w-[2.5rem] md:h-[4rem] md:w-[4rem] items-center justify-center rounded-full bg-white text-[#22170f] shadow-lg transition-all duration-200 hover:scale-90 hover:bg-[var(--accent)]"
          >
            <svg className="h-[1.4rem] w-[1.4rem] md:h-[2rem] md:w-[2rem]">
              <use href="#discover-spark" />
            </svg>
          </Link>

          {/* Top-Left Tag */}
          <div className="relative z-[2] flex items-center gap-[0.5rem]">
            <span className="h-[0.25rem] w-[0.25rem] rounded-full bg-[var(--fonts-30)]" />
            <span className="u-title-2 text-[var(--fonts-100)]">
              Barber &amp; Spa in One Place
            </span>
          </div>

          {/* Desktop Showcase Strip */}
          <div className="hidden lg:flex absolute left-[5rem] right-0 top-[5rem] h-[45rem] items-center gap-[3.5rem]">
            <div
              className="ph h-[26.5rem] w-[17.5rem] flex-none overflow-hidden rounded-[2rem] border border-[var(--mainbg)] shadow-xl"
              style={{ backgroundImage: `url("${SHOWCASE_INPUT_IMAGE}")` }}
            />

            <svg
              className="h-[1.5rem] w-[1.5rem] flex-none text-[var(--fonts-30)]"
              viewBox="0 0 24 24"
              fill="none"
            >
              <path
                d="M4 12H19M19 12L13 6M19 12L13 18"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <div className="flex flex-1 min-w-0 overflow-hidden rounded-l-[2rem] border border-r-0 border-[var(--mainbg)] bg-[var(--dash)] text-[#f5ede2] shadow-2xl">
              <div className="flex flex-1 min-w-0 flex-col gap-[1.2rem] py-[1.6rem] pl-[1.6rem]">
                <div className="flex items-center justify-between pr-[1.6rem]">
                  <div>
                    <div className="text-[1.1rem] font-medium leading-tight">
                      Haircuts &amp; Spa Care
                    </div>
                    <div className="mt-[0.15rem] text-[0.72rem] font-normal text-[#f5ede280]">
                      Pick what you like · Book in seconds
                    </div>
                  </div>
                  <Link
                    href="/book"
                    className="flex h-[2.2rem] items-center gap-[0.4rem] rounded-full bg-[#d9be96] px-[1rem] text-[0.78rem] font-medium text-[#22170f] no-underline transition-colors hover:bg-[var(--accent)]"
                  >
                    <span>✦</span>
                    <span>Book now</span>
                  </Link>
                </div>

                <div className="grid grid-cols-5 gap-[0.7rem] pr-[1.6rem]">
                  {SHOWCASE_CELLS.map((cell) => {
                    const isSel = selectedIds.includes(cell.id);
                    return (
                      <button
                        key={cell.id}
                        type="button"
                        onClick={() => toggleCell(cell.id)}
                        title={cell.title}
                        className={`group relative aspect-[3/4] overflow-hidden rounded-[1rem] bg-[#ffffff0d] text-left cursor-pointer border-0 p-0 ${
                          isSel
                            ? "outline outline-2 -outline-offset-2 outline-[#d9be96]"
                            : ""
                        }`}
                      >
                        <div
                          className="ph absolute inset-0 transition-transform duration-500 group-hover:scale-105"
                          style={{ backgroundImage: `url("${cell.image}")` }}
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent p-[0.55rem]">
                          <span className="text-[0.7rem] font-medium text-white">
                            {cell.title}
                          </span>
                        </div>
                        <span
                          className={`absolute right-[0.55rem] top-[0.55rem] flex h-[1.35rem] w-[1.35rem] items-center justify-center rounded-full text-[#22170f] transition-colors ${
                            isSel ? "bg-[#d9be96]" : "bg-[#ffffffd9]"
                          }`}
                        >
                          <svg
                            className="h-[0.75rem] w-[0.75rem]"
                            viewBox="0 0 12 12"
                            fill="none"
                          >
                            <path
                              d="M2.5 6.2L4.9 8.6L9.5 3.6"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Tablet / Mobile Alternate Collage */}
          <div className="flex lg:hidden absolute left-0 right-0 top-[5rem] md:top-[9rem] items-start justify-center gap-[0.5rem] md:gap-[1rem] px-[1rem] md:px-[2rem] pointer-events-none">
            <div className="flex flex-col gap-[0.5rem] md:gap-[1rem] pt-[1.5rem] md:pt-[2.5rem]">
              <div
                className="ph h-[8.5rem] w-[6rem] md:h-[18rem] md:w-[13rem] rounded-[0.5rem]"
                style={{ backgroundImage: `url("${SHOWCASE_CELLS[9].image}")` }}
              />
              <div
                className="ph h-[6rem] w-[6rem] md:h-[13rem] md:w-[13rem] rounded-[0.5rem]"
                style={{ backgroundImage: `url("${SHOWCASE_CELLS[0].image}")` }}
              />
            </div>

            <div className="flex flex-1 flex-col gap-[0.5rem] md:gap-[1rem]">
              <div
                className="ph h-[13rem] md:h-[24rem] w-full rounded-[0.5rem]"
                style={{ backgroundImage: `url("${SHOWCASE_CELLS[3].image}")` }}
              />
              <div
                className="ph hidden md:block h-[13rem] w-full rounded-[0.5rem]"
                style={{ backgroundImage: `url("${SHOWCASE_CELLS[6].image}")` }}
              />
            </div>

            <div className="flex flex-col gap-[0.5rem] md:gap-[1rem] pt-[1.5rem] md:pt-[2.5rem]">
              <div
                className="ph h-[8.5rem] w-[6rem] md:h-[18rem] md:w-[13rem] rounded-[0.5rem]"
                style={{ backgroundImage: `url("${SHOWCASE_CELLS[1].image}")` }}
              />
              <div
                className="ph h-[6rem] w-[6rem] md:h-[13rem] md:w-[13rem] rounded-[0.5rem]"
                style={{ backgroundImage: `url("${SHOWCASE_CELLS[4].image}")` }}
              />
            </div>
          </div>

          {/* Bottom-Left Plain, Clear Title & Copy */}
          <div className="relative z-[2] flex w-full lg:w-[36rem] flex-col gap-[0.75rem] md:gap-[1rem]">
            <h3
              ref={showcaseHeadingRef}
              data-flash
              className="u-h3 w-full lg:w-[88%] text-[var(--fonts-100)]"
            >
              Look sharp,
              <br />
              feel relaxed.
            </h3>
            <p className="u-body-2 u-fonts-64 w-full lg:w-[88%]">
              Find barbers and spas near you, book in seconds, and pay before or
              after your visit.{" "}
              <br className="hidden md:inline" />
              Service providers list their work, set prices, and get bookings
              automatically.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
