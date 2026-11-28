"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";

export function DiscoverSvgSprite() {
  return (
    <svg
      aria-hidden="true"
      style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}
    >
      <defs>
        {/* Diamond of 4 rotated squares crest */}
        <symbol id="discover-logo" viewBox="0 0 56 56">
          <rect
            x="20"
            y="2"
            width="16"
            height="16"
            rx="4"
            fill="currentColor"
            transform="rotate(45 28 10)"
          />
          <rect
            x="34"
            y="16"
            width="16"
            height="16"
            rx="4"
            fill="currentColor"
            opacity="0.55"
            transform="rotate(45 42 24)"
          />
          <rect
            x="6"
            y="16"
            width="16"
            height="16"
            rx="4"
            fill="currentColor"
            opacity="0.8"
            transform="rotate(45 14 24)"
          />
          <rect
            x="20"
            y="30"
            width="16"
            height="16"
            rx="4"
            fill="currentColor"
            opacity="0.35"
            transform="rotate(45 28 38)"
          />
        </symbol>

        {/* 8-bar stepped spinner */}
        <symbol id="discover-spin" viewBox="0 0 56 56">
          {[1, 0.3, 0.6, 0.2, 0.4, 0.5, 0.8, 0.1].map((op, idx) => (
            <rect
              key={idx}
              x="25"
              y="4"
              width="6"
              height="14"
              rx="3"
              fill="currentColor"
              opacity={op}
              transform={`rotate(${idx * 45} 28 28)`}
            />
          ))}
        </symbol>

        {/* 4-point curved star + 2 dots */}
        <symbol id="discover-spark" viewBox="0 0 32 32">
          <path
            d="M16 4C16.8 10.6 19.4 13.2 26 14C19.4 14.8 16.8 17.4 16 24C15.2 17.4 12.6 14.8 6 14C12.6 13.2 15.2 10.6 16 4Z"
            fill="currentColor"
          />
          <circle cx="25" cy="25" r="2.2" fill="currentColor" />
          <circle cx="7" cy="7" r="1.6" fill="currentColor" />
        </symbol>
      </defs>
    </svg>
  );
}

/**
 * Character-splitting hover roll (Reshoot section 8.7)
 */
export function HoverStagger({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const topCharsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const botCharsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const el = wrapRef.current;
    if (!el) return;

    const target = (el.closest("[data-hover-stagger-wrap]") as HTMLElement) || el;
    const topChars = topCharsRef.current.filter(Boolean) as HTMLSpanElement[];
    const botChars = botCharsRef.current.filter(Boolean) as HTMLSpanElement[];

    const tl = gsap.timeline({
      paused: true,
      defaults: { duration: 0.2, stagger: 0.02, ease: "power1.inOut" },
    });

    tl.to(topChars, { yPercent: -100, opacity: 1 }, 0).to(
      botChars,
      { yPercent: -100, opacity: 1 },
      0
    );
    tlRef.current = tl;

    const onEnter = () => tl.restart();
    const onLeave = () => tl.reverse();

    target.addEventListener("mouseenter", onEnter);
    target.addEventListener("mouseleave", onLeave);

    return () => {
      target.removeEventListener("mouseenter", onEnter);
      target.removeEventListener("mouseleave", onLeave);
      tl.kill();
    };
  }, [text]);

  const chars = Array.from(text);

  return (
    <span ref={wrapRef} className={`hover-stagger-mask ${className}`}>
      <span className="inline-block whitespace-nowrap">
        {chars.map((ch, i) => (
          <span
            key={`t-${i}`}
            ref={(node) => {
              topCharsRef.current[i] = node;
            }}
            className="inline-block"
          >
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-full inline-block whitespace-nowrap"
      >
        {chars.map((ch, i) => (
          <span
            key={`b-${i}`}
            ref={(node) => {
              botCharsRef.current[i] = node;
            }}
            className="inline-block"
          >
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * TreeWalker word-split helper (Reshoot section 8.11)
 * Preserves nested italic spans and <br> elements while wrapping words.
 */
export function splitElementWords(
  element: HTMLElement,
  wordClass = "flash-word"
): HTMLSpanElement[] {
  const existing = element.querySelectorAll<HTMLSpanElement>(`.${wordClass}`);
  if (existing.length > 0) {
    return Array.from(existing);
  }

  const textNodes: Text[] = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    if (current.nodeValue && current.nodeValue.trim().length > 0) {
      textNodes.push(current as Text);
    }
    current = walker.nextNode();
  }

  const createdSpans: HTMLSpanElement[] = [];

  textNodes.forEach((node) => {
    const raw = node.nodeValue || "";
    const parts = raw.split(/(\s+)/);
    const frag = document.createDocumentFragment();
    const inMuted = Boolean(node.parentElement?.closest(".u-fonts-50"));

    parts.forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        frag.appendChild(document.createTextNode(part));
      } else {
        const span = document.createElement("span");
        span.className = wordClass;
        span.style.display = "inline-block";
        span.dataset.finalOpacity = inMuted ? "0.5" : "1";
        span.textContent = part;
        frag.appendChild(span);
        createdSpans.push(span);
      }
    });

    node.parentNode?.replaceChild(frag, node);
  });

  return createdSpans;
}
