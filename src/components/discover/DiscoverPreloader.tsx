"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { PRELOADER_FRAMES } from "@/data/discoverData";

export function DiscoverPreloader({ onComplete }: { onComplete: () => void }) {
  const rootRef = useRef<HTMLElement>(null);
  const counterRef = useRef<HTMLDivElement>(null);
  const stackWrapRef = useRef<HTMLDivElement>(null);
  const bottomRowRef = useRef<HTMLDivElement>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const cutTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const completedRef = useRef(false);
  const [done, setDone] = useState(false);

  const orderedFrames = [
    PRELOADER_FRAMES[3],
    PRELOADER_FRAMES[0],
    PRELOADER_FRAMES[2],
    PRELOADER_FRAMES[1],
  ];

  const finishImmediately = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (cutTimerRef.current) clearInterval(cutTimerRef.current);
    tlRef.current?.kill();
    document.documentElement.classList.remove("is-loading");
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
    onComplete();
    setDone(true);
  }, [onComplete]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      finishImmediately();
      return;
    }

    let started = false;
    let failsafe: ReturnType<typeof setTimeout> | null = null;

    const startSequence = () => {
      if (started || completedRef.current) return;
      started = true;

      let returning = false;
      try {
        returning = localStorage.getItem("discover_preloader_v3") === "1";
        localStorage.setItem("discover_preloader_v3", "1");
      } catch {
        returning = false;
      }

      const sp = returning ? 0.25 : 1;

      window.scrollTo(0, 0);
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";

      let cutIdx = 0;
      cutTimerRef.current = setInterval(() => {
        layerRefs.current.forEach((layer, idx) => {
          if (layer) {
            layer.style.zIndex = idx === cutIdx ? "9" : "1";
          }
        });
        cutIdx = (cutIdx + 1) % 4;
      }, 300 * sp);

      const counterEl = counterRef.current;
      if (counterEl) {
        if (returning) {
          counterEl.textContent = "Welcome";
        } else {
          const steps = [0, 28, 59, 84, 100];
          const numObj = { val: 0 };
          const countTl = gsap.timeline({ delay: 0.15 });
          for (let i = 0; i < steps.length - 1; i++) {
            countTl.to(numObj, {
              val: steps[i + 1],
              duration: 1.0 / (steps.length - 1),
              ease: "power2.out",
              onUpdate: () => {
                if (counterEl) {
                  counterEl.textContent = String(Math.round(numObj.val));
                }
              },
            });
          }
        }
      }

      const children = [
        counterRef.current,
        stackWrapRef.current,
        bottomRowRef.current,
      ].filter(Boolean) as HTMLElement[];

      const tl = gsap.timeline({
        onComplete: () => {
          if (completedRef.current) return;
          completedRef.current = true;
          document.documentElement.classList.remove("is-loading");
          if (cutTimerRef.current) clearInterval(cutTimerRef.current);
          document.documentElement.style.overflow = "";
          document.body.style.overflow = "";
          onComplete();
          setDone(true);
        },
      });
      tlRef.current = tl;

      tl.set(children, { visibility: "visible" })
        .fromTo(
          children,
          { opacity: 0, filter: "blur(16px)" },
          {
            opacity: 1,
            filter: "blur(0px)",
            duration: 0.45 * sp,
            stagger: 0.04 * sp,
            ease: "power2.out",
          }
        )
        .to(children, {
          opacity: 0,
          filter: "blur(14px)",
          duration: 0.4 * sp,
          delay: 0.85 * sp,
          stagger: 0.03 * sp,
          ease: "power2.in",
        })
        .to(rootRef.current, {
          opacity: 0,
          duration: 0.3 * sp,
          ease: "power2.in",
        });
    };

    if (document.readyState === "complete") {
      startSequence();
    } else {
      window.addEventListener("load", startSequence, { once: true });
      failsafe = setTimeout(startSequence, 2500);
    }

    return () => {
      window.removeEventListener("load", startSequence);
      if (cutTimerRef.current) clearInterval(cutTimerRef.current);
      if (failsafe) clearTimeout(failsafe);
      tlRef.current?.kill();
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    };
  }, [finishImmediately, onComplete]);

  if (done) return null;

  return (
    <section
      ref={rootRef}
      aria-hidden="true"
      className="preloader fixed inset-0 z-[9999] flex flex-col items-start justify-between bg-[var(--mainbg)] p-[2rem] pointer-events-none"
    >
      <div
        ref={counterRef}
        className="u-h1 text-[var(--fonts-100)]"
        style={{ willChange: "opacity, filter" }}
      >
        0
      </div>

      <div
        ref={stackWrapRef}
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{ willChange: "opacity, filter" }}
      >
        <div className="relative h-[16rem] w-[10.5rem] md:h-[24rem] md:w-[16rem] overflow-hidden rounded-[1.25rem]">
          {orderedFrames.map((src, idx) => (
            <div
              key={idx}
              ref={(el) => {
                layerRefs.current[idx] = el;
              }}
              className="ph absolute inset-0"
              style={{
                backgroundImage: `url("${src}")`,
                zIndex: idx === 3 ? 9 : 1,
              }}
            />
          ))}
        </div>
      </div>

      <div
        ref={bottomRowRef}
        className="flex w-full items-center justify-between text-[var(--fonts-100)]"
        style={{ willChange: "opacity, filter" }}
      >
        <svg className="h-[2.5rem] w-[2.5rem] md:h-[3.5rem] md:w-[3.5rem]">
          <use href="#discover-logo" />
        </svg>
        <div className="h-[2.5rem] w-[2.5rem] md:h-[3.5rem] md:w-[3.5rem]">
          <svg className="spin-step h-full w-full">
            <use href="#discover-spin" />
          </svg>
        </div>
      </div>
    </section>
  );
}
