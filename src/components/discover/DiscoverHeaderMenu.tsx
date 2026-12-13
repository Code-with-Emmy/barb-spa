"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import gsap from "gsap";
import { HoverStagger } from "./DiscoverIcons";

interface DiscoverHeaderMenuProps {
  isLight: boolean;
  onToggleTheme: () => void;
  introReady: boolean;
}

export function DiscoverHeaderMenu({
  isLight,
  onToggleTheme,
  introReady,
}: DiscoverHeaderMenuProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuLabel, setMenuLabel] = useState("Menu");
  const [scrollPct, setScrollPct] = useState("0%");

  const logoLinkRef = useRef<HTMLAnchorElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const rightBtnsRef = useRef<HTMLDivElement>(null);
  const menuHolderRef = useRef<HTMLDivElement>(null);
  const menuCardRef = useRef<HTMLElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const barTopRef = useRef<HTMLSpanElement>(null);
  const barBotRef = useRef<HTMLSpanElement>(null);
  const groupRefs = useRef<(HTMLDivElement | null)[]>([]);

  const openTlRef = useRef<gsap.core.Timeline | null>(null);
  const burgerTlRef = useRef<gsap.core.Timeline | null>(null);
  const scrambleTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const openStateRef = useRef(false);

  const scrambleTo = useCallback((oldText: string, nextText: string) => {
    if (scrambleTimerRef.current) clearInterval(scrambleTimerRef.current);
    const totalFrames = 20;
    const maxLen = Math.max(oldText.length, nextText.length);
    let frame = 0;

    scrambleTimerRef.current = setInterval(() => {
      frame += 1;
      if (frame >= totalFrames) {
        setMenuLabel(nextText);
        if (scrambleTimerRef.current) clearInterval(scrambleTimerRef.current);
        return;
      }
      let out = "";
      for (let i = 0; i < maxLen; i++) {
        if (i < nextText.length && frame / totalFrames > i / maxLen) {
          out += nextText[i];
        } else {
          out += "•";
        }
      }
      setMenuLabel(out);
    }, 20);
  }, []);

  const applyCollapsedCard = useCallback(() => {
    const card = menuCardRef.current;
    if (!card || typeof window === "undefined") return;
    const isMobile = window.innerWidth <= 767;
    gsap.set(card, {
      width: isMobile ? "15.5rem" : "15rem",
      height: "2.7rem",
      y: isMobile ? "0.5rem" : "1.25rem",
      padding: 0,
      overflow: "hidden",
    });
  }, []);

  const buildMenuTimelines = useCallback(() => {
    const card = menuCardRef.current;
    if (!card || typeof window === "undefined") return;

    const isTabletDown = window.innerWidth <= 991;
    const groups = groupRefs.current.filter(Boolean) as HTMLDivElement[];

    openTlRef.current?.kill();
    const tl = gsap.timeline({ paused: true });
    tl.to(card, {
      y: 0,
      width: isTabletDown ? "16.5rem" : "18rem",
      height: isTabletDown ? "40rem" : "40rem",
      padding: isTabletDown
        ? "5rem 1rem 1.25rem 1rem"
        : "6.25rem 1.25rem 2.25rem 1.25rem",
      duration: 0.4,
      ease: "power2.out",
    }).to(
      groups,
      {
        opacity: 1,
        duration: 0.3,
        stagger: 0.05,
        ease: "power2.out",
      },
      "-=0.2"
    );
    openTlRef.current = tl;
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (barTopRef.current && barBotRef.current) {
      gsap.set(barTopRef.current, { y: "-0.2rem", rotate: 0 });
      gsap.set(barBotRef.current, { y: "0.2rem", rotate: 0 });

      const bTl = gsap.timeline({
        paused: true,
        defaults: { duration: 0.25, ease: "power2.out" },
      });
      bTl
        .to(barTopRef.current, { y: "0.025rem", rotate: 45 }, 0)
        .to(barBotRef.current, { y: "-0.025rem", rotate: -45 }, 0);
      burgerTlRef.current = bTl;
    }

    const groups = groupRefs.current.filter(Boolean) as HTMLDivElement[];
    gsap.set(groups, { opacity: 0 });
    applyCollapsedCard();
    buildMenuTimelines();

    const onResize = () => {
      if (openStateRef.current && menuCardRef.current) {
        const isTabletDown = window.innerWidth <= 991;
        gsap.to(menuCardRef.current, {
          width: isTabletDown ? "16.5rem" : "18rem",
          height: "40rem",
          padding: isTabletDown
            ? "5rem 1rem 1.25rem 1rem"
            : "6.25rem 1.25rem 2.25rem 1.25rem",
          duration: 0.2,
        });
      } else {
        applyCollapsedCard();
        buildMenuTimelines();
      }
    };

    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      openTlRef.current?.kill();
      burgerTlRef.current?.kill();
      if (scrambleTimerRef.current) clearInterval(scrambleTimerRef.current);
    };
  }, [applyCollapsedCard, buildMenuTimelines]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const logo = logoLinkRef.current;
    const pill = pillRef.current;
    const holder = menuHolderRef.current;
    const rightItems = rightBtnsRef.current
      ? Array.from(rightBtnsRef.current.querySelectorAll(".is-header-btn"))
      : [];

    if (!introReady) {
      gsap.set([logo, pill, holder, ...rightItems].filter(Boolean), {
        opacity: 0,
        y: 24,
        scale: 0.9,
      });
      return;
    }

    const tl = gsap.timeline();
    if (logo) {
      tl.to(logo, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "power2.out" }, 0.1);
    }
    if (pill && holder) {
      tl.to([pill, holder], { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "power2.out" }, 0.2);
    }
    if (rightItems.length > 0) {
      tl.to(rightItems, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "power2.out" }, 0.35);
    }

    return () => {
      tl.kill();
    };
  }, [introReady]);

  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const m = document.documentElement.scrollHeight - window.innerHeight;
      const pct = m <= 0 ? 0 : Math.min(100, Math.max(0, (window.scrollY / m) * 100));
      setScrollPct(`${Math.round(pct)}%`);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const openMenu = useCallback(() => {
    openStateRef.current = true;
    setMenuOpen(true);
    buildMenuTimelines();
    burgerTlRef.current?.play();
    scrambleTo("Menu", "Close");
    openTlRef.current?.play(0);
  }, [buildMenuTimelines, scrambleTo]);

  const closeMenu = useCallback(() => {
    if (!openStateRef.current) return;
    openStateRef.current = false;
    setMenuOpen(false);
    burgerTlRef.current?.reverse();
    scrambleTo("Close", "Menu");

    const groups = groupRefs.current.filter(Boolean).slice().reverse() as HTMLDivElement[];
    gsap.to(groups, { opacity: 0, stagger: 0.05, duration: 0.2 });
    openTlRef.current?.reverse(0.3);
  }, [scrambleTo]);

  const toggleMenu = () => {
    if (openStateRef.current) {
      closeMenu();
    } else {
      openMenu();
    }
  };

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!openStateRef.current) return;
      const target = e.target as Node;
      if (
        menuCardRef.current &&
        !menuCardRef.current.contains(target) &&
        menuBtnRef.current &&
        !menuBtnRef.current.contains(target)
      ) {
        closeMenu();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && openStateRef.current) {
        closeMenu();
      }
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [closeMenu]);

  return (
    <>
      {/* Clean Fixed Header */}
      <header className="fixed left-0 right-0 top-0 z-[999] flex items-start md:items-center justify-between px-[1rem] py-[1.2rem] md:px-[2rem] md:py-[1.5rem] transition-all duration-200 pointer-events-none">
        {/* Left Logo */}
        <div className="w-auto md:w-[11rem] pointer-events-auto">
          <a
            ref={logoLinkRef}
            href="#hero"
            aria-label="Discover home"
            className="group inline-flex items-center gap-[0.6rem] text-[var(--fonts-100)] no-underline"
          >
            <svg className="h-[2.6rem] w-[2.6rem] transition-opacity duration-200 group-hover:opacity-65">
              <use href="#discover-logo" />
            </svg>
            <span className="hidden md:inline text-[1.45rem] font-medium tracking-[-0.04rem]">
              Discover
            </span>
          </a>
        </div>

        {/* Center Pill */}
        <div
          ref={pillRef}
          className="relative z-[2] flex h-[3rem] items-center justify-center gap-[1.5rem] rounded-full bg-[var(--menu)] p-[0.5rem] text-[var(--pill-ink)] pointer-events-auto shadow-sm"
        >
          <button
            ref={menuBtnRef}
            type="button"
            onClick={toggleMenu}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className={`flex items-center gap-[0.75rem] py-[0.5rem] pl-[0.5rem] pr-0 bg-transparent border-0 text-[var(--pill-ink)] cursor-pointer transition-opacity hover:opacity-65 ${
              menuOpen ? "is-open" : ""
            }`}
          >
            <span className="flex h-[1.65rem] w-[1.65rem] flex-col items-center justify-center">
              <span
                ref={barTopRef}
                className="block h-[0.0625rem] w-[1.65rem] bg-[var(--pill-ink)] origin-center"
              />
              <span
                ref={barBotRef}
                className="block h-[0.0625rem] w-[1.65rem] bg-[var(--pill-ink)] origin-center"
              />
            </span>
            <span className="u-btn w-[3.1rem] flex-none text-left">{menuLabel}</span>
          </button>

          <button
            type="button"
            data-theme-toggle
            onClick={onToggleTheme}
            aria-label="Switch light or dark look"
            aria-pressed={!isLight}
            className="flex h-[2rem] w-[2rem] items-center justify-center rounded-full border border-[var(--menu-colors)] bg-transparent text-[var(--pill-ink)] transition-colors hover:border-[var(--fonts-64)] cursor-pointer"
          >
            {isLight ? (
              <svg className="h-[1rem] w-[1rem]" viewBox="0 0 20 20" fill="none">
                <circle cx="10" cy="10" r="3.6" stroke="currentColor" strokeWidth="1.4" />
                <path
                  d="M10 2.2V4M10 16V17.8M2.2 10H4M16 10H17.8M4.5 4.5L5.8 5.8M14.2 14.2L15.5 15.5M15.5 4.5L14.2 5.8M5.8 14.2L4.5 15.5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg className="h-[1rem] w-[1rem]" viewBox="0 0 16 16" fill="none">
                <path
                  d="M13.2 9.8A5.6 5.6 0 0 1 6.2 2.8a5.6 5.6 0 1 0 7 7Z"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>

          <div className="flex h-[2rem] items-center justify-center rounded-full bg-[var(--prc)] px-[0.55rem]">
            <span id="progress" className="u-btn w-[2.5rem] text-center">
              {scrollPct}
            </span>
          </div>
        </div>

        {/* Right Sign-in + Book Now -> /book */}
        <div
          ref={rightBtnsRef}
          className="hidden md:flex w-[11rem] items-center justify-end gap-[0.65rem] pointer-events-auto"
        >
          <Link
            href="/auth/login"
            aria-label="Sign in"
            title="Barber & Spa Sign In"
            className="is-header-btn flex h-[2rem] w-[2rem] items-center justify-center rounded-full border border-[var(--fonts-20)] text-[var(--fonts-100)] transition-colors hover:border-[var(--fonts-64)]"
          >
            <svg className="h-[1rem] w-[1rem]" viewBox="0 0 16 16" fill="currentColor">
              <circle cx="8" cy="5.2" r="2.7" />
              <path d="M2.8 13.6c0-2.5 2.3-4.2 5.2-4.2s5.2 1.7 5.2 4.2a.6.6 0 0 1-.6.6H3.4a.6.6 0 0 1-.6-.6Z" />
            </svg>
          </Link>

          <Link
            href="/book"
            data-hover-stagger-wrap
            className="is-header-btn flex h-[3rem] items-center justify-center whitespace-nowrap rounded-full bg-[var(--btn-bg)] px-[1.5rem] py-[0.875rem] text-[var(--btn-ink)] no-underline transition-colors duration-200 hover:bg-[var(--accent)]"
          >
            <HoverStagger text="Book now" className="u-btn font-medium" />
          </Link>
        </div>
      </header>

      {/* Clean Menu Panel */}
      <section className="fixed left-0 right-0 top-0 z-[998] flex justify-end pr-[0.65rem] md:pr-0 md:justify-center pt-[0.75rem] pointer-events-none transition-all duration-200">
        <div
          ref={menuHolderRef}
          className="flex w-[16.5rem] md:w-[18rem] items-start justify-center"
        >
          <nav
            ref={menuCardRef}
            aria-label="Site menu"
            className="flex flex-col gap-[1.8rem] md:gap-[2.1rem] rounded-[2rem] bg-[var(--dots-pattern)] pointer-events-auto shadow-2xl"
          >
            {/* Group 1: Explore */}
            <div
              ref={(el) => {
                groupRefs.current[0] = el;
              }}
              onClick={closeMenu}
              className="flex flex-col gap-[0.55rem]"
            >
              <span className="u-small-text-1 u-fonts-50">Explore</span>
              <div className="flex flex-col gap-[0.2rem]">
                <Link
                  href="/discover"
                  className="u-title-3 text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
                >
                  <HoverStagger text="Browse Marketplace" />
                </Link>
                <a
                  href="#how"
                  className="u-title-3 text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
                >
                  <HoverStagger text="What we do" />
                </a>
                <a
                  href="#pdp"
                  className="u-title-3 text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
                >
                  <HoverStagger text="Barber & Spa" />
                </a>
                <a
                  href="#team"
                  className="u-title-3 text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
                >
                  <HoverStagger text="Our team" />
                </a>
                <a
                  href="#list"
                  className="u-title-3 text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
                >
                  <HoverStagger text="How to book" />
                </a>
              </div>
            </div>

            {/* Group 2: For Barbers & Spas */}
            <div
              ref={(el) => {
                groupRefs.current[1] = el;
              }}
              onClick={closeMenu}
              className="flex flex-col gap-[0.55rem] border-t border-[var(--fonts-20)] pt-[1.25rem]"
            >
              <span className="u-small-text-1 u-fonts-50">For Barbers & Spas</span>
              <div className="flex flex-col gap-[0.2rem]">
                <Link
                  href="/staff/dashboard"
                  className="u-title-2 text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
                >
                  <HoverStagger text="My daily bookings" />
                </Link>
                <Link
                  href="/admin/dashboard"
                  className="u-title-2 text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
                >
                  <HoverStagger text="Manage shop & team" />
                </Link>
                <Link
                  href="/auth/login"
                  className="u-title-2 text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
                >
                  <HoverStagger text="Worker sign in" />
                </Link>
              </div>
            </div>

            {/* Group 3: Social */}
            <div
              ref={(el) => {
                groupRefs.current[2] = el;
              }}
              onClick={closeMenu}
              className="flex flex-col gap-[0.55rem] pt-[0.5rem]"
            >
              <span className="u-small-text-1 u-fonts-50">Connect</span>
              <div className="flex items-center gap-[0.75rem]">
                <Link
                  href="/book"
                  className="u-title-2 text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
                >
                  <HoverStagger text="Book now" />
                </Link>
                <a
                  href="#team"
                  className="u-title-2 text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
                >
                  <HoverStagger text="WhatsApp" />
                </a>
                <Link
                  href="/auth/signup"
                  className="u-title-2 text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
                >
                  <HoverStagger text="Join us" />
                </Link>
              </div>
            </div>

            {/* Group 4: Mobile Book Now -> /book */}
            <div
              ref={(el) => {
                groupRefs.current[3] = el;
              }}
              onClick={closeMenu}
              className="flex md:hidden items-center gap-[0.25rem]"
            >
              <Link
                href="/book"
                data-hover-stagger-wrap
                className="flex h-[2.8rem] flex-1 items-center justify-center rounded-full bg-[var(--btn-bg)] px-[1.25rem] text-[var(--btn-ink)] no-underline transition-colors hover:bg-[var(--accent)]"
              >
                <HoverStagger text="Book now" className="u-btn font-medium" />
              </Link>
            </div>
          </nav>
        </div>
      </section>
    </>
  );
}
