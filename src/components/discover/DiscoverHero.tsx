"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { HERO_CHIPS, HERO_RING_ITEMS } from "@/data/discoverData";
import { splitElementWords } from "./DiscoverIcons";

export function DiscoverHero({ introReady }: { introReady: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const ringInRef = useRef<HTMLDivElement>(null);
  const holderRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const photoRefs = useRef<(HTMLDivElement | null)[]>([]);
  const chipRefs = useRef<(HTMLDivElement | null)[]>([]);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const scrollDownRef = useRef<HTMLAnchorElement>(null);

  const currentYear = new Date().getFullYear();

  useEffect(() => {
    if (typeof window === "undefined") return;

    HERO_RING_ITEMS.forEach((item, idx) => {
      const holder = holderRefs.current[idx];
      const photo = photoRefs.current[idx];
      if (holder) gsap.set(holder, { rotate: item.deg });
      if (photo) gsap.set(photo, { rotate: -item.deg });
    });

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const ringTween = ringInRef.current
      ? gsap.to(ringInRef.current, {
          rotate: 360,
          duration: 32,
          ease: "none",
          repeat: -1,
        })
      : null;

    const photos = photoRefs.current.filter(Boolean) as HTMLDivElement[];
    const photoTween =
      photos.length > 0
        ? gsap.to(photos, {
            rotate: "-=360",
            duration: 32,
            ease: "none",
            repeat: -1,
          })
        : null;

    return () => {
      ringTween?.kill();
      photoTween?.kill();
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const textEls = [copyRef.current, scrollDownRef.current, headlineRef.current].filter(
      Boolean
    ) as HTMLElement[];
    const cards = cardRefs.current.filter(Boolean) as HTMLDivElement[];
    const chips = chipRefs.current.filter(Boolean) as HTMLDivElement[];

    if (!introReady) {
      gsap.set(textEls, { opacity: 0 });
      gsap.set(cards, { opacity: 0, scale: 0.5 });
      gsap.set(chips, { opacity: 0, x: 40, scale: 0.9 });
      return;
    }

    const shell = sectionRef.current?.closest(".discover-shell") as HTMLElement | null;
    const styles = getComputedStyle(shell || document.body);
    const flashA = styles.getPropertyValue("--flash-a").trim() || "#b87932";
    const flashB = styles.getPropertyValue("--flash-b").trim() || "#dfab6b";

    const tl = gsap.timeline();

    textEls.forEach((el) => {
      const words = splitElementWords(el, "hero-flash-word");
      gsap.set(words, { opacity: 0, color: flashA });
      gsap.set(el, { opacity: 1 });

      words.forEach((word, wIdx) => {
        const finalOpacity = Number(word.dataset.finalOpacity || "1");
        tl.to(
          word,
          {
            keyframes: [
              { opacity: 1, color: flashA, duration: 0.05 },
              { color: flashB, duration: 0.05 },
              { opacity: finalOpacity, color: "var(--fonts-100)", duration: 0.05 },
            ],
            ease: "power2.out",
          },
          wIdx * 0.16
        );
      });
    });

    tl.to(
      cards,
      {
        opacity: 1,
        scale: 1,
        duration: 0.5,
        stagger: 0.12,
        ease: "power2.out",
      },
      0.3
    );

    tl.to(
      chips,
      {
        opacity: 1,
        x: 0,
        scale: 1,
        duration: 0.5,
        stagger: 0.12,
        ease: "power2.out",
      },
      0.35
    );

    return () => {
      tl.kill();
    };
  }, [introReady]);

  return (
    <section id="hero" ref={sectionRef} className="hero-section">
      {/* Bottom Bar */}
      <div className="relative z-[2] flex w-full items-end justify-center">
        <div className="flex-1" />
        <div
          ref={copyRef}
          data-hero-text
          className="u-small-text-2 absolute text-[var(--fonts-100)]"
        >
          ©<span data-current-year>{currentYear}</span>
        </div>
        <div className="flex flex-1 justify-end">
          <a
            ref={scrollDownRef}
            href="#how"
            data-hero-text
            className="u-small-text-2 text-[var(--fonts-100)] no-underline transition-opacity hover:opacity-65"
          >
            scroll down
          </a>
        </div>
      </div>

      {/* Right Looping Chip List */}
      <div aria-hidden="true" className="hero__slider">
        <div className="hero__slider-wrap">
          <div className="hero__fade-start" />
          {[0, 1].map((rowIdx) => (
            <div key={rowIdx} className="hero__slider-row">
              {HERO_CHIPS.map((chip, chipIdx) => {
                const flatIndex = rowIdx * HERO_CHIPS.length + chipIdx;
                return (
                  <div
                    key={`${rowIdx}-${chip}`}
                    ref={(el) => {
                      chipRefs.current[flatIndex] = el;
                    }}
                    className="hero__chip"
                  >
                    {chip}
                  </div>
                );
              })}
            </div>
          ))}
          <div className="hero__fade-end" />
        </div>
      </div>

      {/* Orbiting 8-Card Ring */}
      <div aria-hidden="true" className="hero__carousel__wrap">
        <div ref={ringInRef} className="hero__carousel__in">
          {HERO_RING_ITEMS.map((item, idx) => (
            <div
              key={item.deg}
              ref={(el) => {
                holderRefs.current[idx] = el;
              }}
              data-deg={item.deg}
              className="hero__carousel__deg"
            >
              <div
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                className="hero__ring-card"
              >
                <div
                  ref={(el) => {
                    photoRefs.current[idx] = el;
                  }}
                  className="ph hero__ring-photo"
                  style={{ backgroundImage: `url("${item.image}")` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Clean, Simple Center Headline Inside Ring */}
      <div className="hero__center">
        <h1 ref={headlineRef} data-hero-text className="hero__title">
          Great <span className="it">barbers</span>
          <br />
          &amp; calm <span className="it">spas.</span>
        </h1>
      </div>
    </section>
  );
}
