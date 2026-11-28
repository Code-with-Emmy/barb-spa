"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SIMPLE_STEPS } from "@/data/discoverData";
import { splitElementWords } from "./DiscoverIcons";

export function DiscoverSteps() {
  const sectionRef = useRef<HTMLElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const perspRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const flashRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const shell = sectionRef.current?.closest(".discover-shell") as HTMLElement | null;
    const styles = getComputedStyle(shell || document.body);
    const flashA = styles.getPropertyValue("--flash-a").trim() || "#b87932";
    const flashB = styles.getPropertyValue("--flash-b").trim() || "#dfab6b";

    const ctx = gsap.context(() => {
      flashRefs.current.forEach((el) => {
        if (!el) return;
        const words = splitElementWords(el, "flash-word");
        if (reduced) return;

        gsap.set(words, { opacity: 0, color: flashA });

        ScrollTrigger.create({
          trigger: el,
          start: "top 90%",
          once: true,
          onEnter: () => {
            gsap.to(words, {
              keyframes: [
                { opacity: 1, color: flashA, duration: 0.2, ease: "power2.out" },
                { color: flashB, duration: 0.05 },
                { color: "#231912", duration: 0.1 },
              ],
              stagger: 0.1,
            });
          },
        });
      });

      if (!reduced) {
        SIMPLE_STEPS.forEach((_, idx) => {
          if (idx === SIMPLE_STEPS.length - 1) return;
          const slide = slideRefs.current[idx];
          const perspWrap = perspRefs.current[idx];
          const contentCard = cardRefs.current[idx];
          if (!slide || !perspWrap || !contentCard) return;

          const randomZ = (Math.random() - 0.5) * 10;

          gsap.to(contentCard, {
            rotationZ: randomZ,
            scale: 0.7,
            rotationX: 40,
            ease: "power1.in",
            scrollTrigger: {
              trigger: slide,
              pin: perspWrap,
              start: "top 0%",
              end: () => `+=${window.innerHeight}`,
              scrub: true,
              invalidateOnRefresh: true,
            },
          });

          gsap.to(contentCard, {
            autoAlpha: 0,
            ease: "power1.in",
            scrollTrigger: {
              trigger: contentCard,
              start: "top -80%",
              end: () => `+=${window.innerHeight * 0.5}`,
              scrub: true,
              invalidateOnRefresh: true,
            },
          });
        });
      }
    }, sectionRef);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <section ref={sectionRef} className="mt-[5rem] md:mt-[8rem]">
      <div id="list" className="relative flex flex-col">
        <div className="relative overflow-hidden">
          {SIMPLE_STEPS.map((step, sIdx) => (
            <div
              key={step.number}
              ref={(el) => {
                slideRefs.current[sIdx] = el;
              }}
              className="h-screen w-full"
            >
              <div
                ref={(el) => {
                  perspRefs.current[sIdx] = el;
                }}
                className="relative h-full w-full"
                style={{ perspective: "250vw" }}
              >
                <div
                  ref={(el) => {
                    cardRefs.current[sIdx] = el;
                  }}
                  className={`${step.gradientClass} absolute inset-0 flex flex-col justify-between overflow-hidden px-[1rem] pb-[1.25rem] pt-[6rem] md:px-[2rem] md:pb-[2rem] md:pt-[6.5rem] lg:px-[3rem] lg:pb-[3rem] lg:pt-[7.5rem] text-[#231912]`}
                  style={{ ["--ink" as string]: "#231912" }}
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <h3
                        ref={(el) => {
                          flashRefs.current[sIdx * 2] = el;
                        }}
                        data-flash-stb
                        className="text-[2.25rem] md:text-[3.6rem] lg:text-[4.6rem] font-normal leading-none tracking-[-0.05rem] md:tracking-[-0.14rem] text-[#231912]"
                      >
                        {step.headlineTop}
                        <br />
                        {step.headlineBottomPrefix || ""}
                        <span className="it text-[1.08em] tracking-[-0.04rem]">
                          {step.headlineItalic}
                        </span>
                      </h3>

                      <div
                        ref={(el) => {
                          flashRefs.current[sIdx * 2 + 1] = el;
                        }}
                        data-flash-stb
                        className="text-[3.4rem] md:text-[6rem] lg:text-[8.5rem] font-medium leading-[0.85] tracking-[-0.12rem] md:tracking-[-0.4rem] text-[#231912]"
                      >
                        {step.number}
                      </div>
                    </div>

                    <div className="mt-[1.5rem] md:mt-[2.6rem] grid grid-cols-1 md:grid-cols-2 gap-[1rem] md:gap-[3rem]">
                      {step.bullets.map((b, bIdx) => (
                        <div key={bIdx}>
                          <div className="flex items-center gap-[0.7rem] text-[1.05rem] md:text-[1.45rem] font-medium tracking-[-0.03rem] text-[#231912]">
                            <span className="h-[0.8rem] w-[0.8rem] flex-none rounded-full bg-[#b88954]" />
                            <span>{b.tag}</span>
                          </div>
                          <p className="ml-[1.5rem] mt-[0.3rem] md:mt-[0.6rem] text-[0.9rem] md:text-[1.15rem] leading-[1.4] text-[#231912b3]">
                            {b.line1}
                            <br className="hidden sm:inline" /> {b.line2}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 grid-rows-[9rem_7rem] gap-[0.5rem] md:flex md:h-[min(27rem,37vh)] md:gap-[1rem]">
                    {step.cards.map((card, cIdx) => {
                      const isLastSlideWide =
                        sIdx === SIMPLE_STEPS.length - 1 && card.wide;
                      return (
                        <div
                          key={cIdx}
                          className={`relative overflow-hidden rounded-[1.2rem] md:rounded-[1.6rem] shadow-[0_1.5rem_3rem_rgba(35,25,18,0.12)] ${
                            card.wide
                              ? "col-span-2 md:flex-[1.95]"
                              : "md:flex-1"
                          } ${card.hideOnMobile ? "hidden md:block" : ""} ${
                            card.pick
                              ? "outline outline-[3px] -outline-offset-[3px] outline-white"
                              : ""
                          }`}
                        >
                          <div
                            className="ph absolute inset-0"
                            style={{
                              backgroundImage: `url("${card.image}")`,
                              backgroundPosition:
                                card.focalPos || "center center",
                            }}
                          />

                          {card.chip && (
                            <div className="absolute left-[0.8rem] top-[0.8rem] z-[2] flex items-center gap-[0.4rem] rounded-full bg-[#ffffffd9] px-[0.7rem] py-[0.35rem] text-[0.72rem] font-medium text-[#231912]">
                              {card.spinningChip && (
                                <svg className="spin-step h-[0.8rem] w-[0.8rem]">
                                  <use href="#discover-spin" />
                                </svg>
                              )}
                              <span>{card.chip}</span>
                            </div>
                          )}

                          {card.caption &&
                            (isLastSlideWide ? (
                              <Link
                                href="/book"
                                className="absolute bottom-[0.6rem] md:bottom-[0.8rem] left-[0.6rem] md:left-[0.8rem] right-[0.6rem] md:right-[0.8rem] z-[2] flex h-[2.2rem] md:h-[2.8rem] items-center justify-between rounded-[0.85rem] md:rounded-[1rem] bg-[#22170f90] px-[0.85rem] md:px-[1rem] text-[0.75rem] md:text-[0.85rem] font-medium text-white no-underline backdrop-blur-[10px] transition-colors hover:bg-[#22170f]"
                              >
                                <span>{card.caption}</span>
                                <span>{card.captionArrow || "→"}</span>
                              </Link>
                            ) : (
                              <div className="absolute bottom-[0.6rem] md:bottom-[0.8rem] left-[0.6rem] md:left-[0.8rem] right-[0.6rem] md:right-[0.8rem] z-[2] flex h-[2.2rem] md:h-[2.8rem] items-center justify-between rounded-[0.85rem] md:rounded-[1rem] bg-[#22170f70] px-[0.85rem] md:px-[1rem] text-[0.75rem] md:text-[0.85rem] font-medium text-white backdrop-blur-[10px]">
                                <span>{card.caption}</span>
                                <span>{card.captionArrow || "→"}</span>
                              </div>
                            ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
