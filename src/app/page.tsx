"use client";

import React, { useCallback, useEffect, useState } from "react";
import { DiscoverSvgSprite } from "@/components/discover/DiscoverIcons";
import { DiscoverPreloader } from "@/components/discover/DiscoverPreloader";
import { DiscoverHeaderMenu } from "@/components/discover/DiscoverHeaderMenu";
import { DiscoverHero } from "@/components/discover/DiscoverHero";
import { DiscoverHowShowcase } from "@/components/discover/DiscoverHowShowcase";
import { DiscoverKollektivaTeam } from "@/components/discover/DiscoverKollektivaTeam";
import { DiscoverSteps } from "@/components/discover/DiscoverSteps";
import { DiscoverFooter } from "@/components/discover/DiscoverFooter";

export default function Home() {
  const [isLight, setIsLight] = useState(true);
  const [introReady, setIntroReady] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("discover-landing");

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      html.classList.add("is-loading");
    }

    // Defer the initial state sync by one frame so React does not perform a
    // cascading update inside the effect body.
    const frame = requestAnimationFrame(() => {
      if (reduced) {
        setIntroReady(true);
      }
      try {
        const stored = localStorage.getItem("discover-light");
        setIsLight(stored !== "false");
      } catch {
        setIsLight(true);
      }
    });

    return () => {
      cancelAnimationFrame(frame);
      html.classList.remove("discover-landing", "is-loading");
    };
  }, []);

  const handleToggleTheme = useCallback(() => {
    setIsLight((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("discover-light", String(next));
      } catch {
        // ignore storage restrictions
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("theme:changed", { detail: next }));
      }
      return next;
    });
  }, []);

  const handlePreloaderComplete = useCallback(() => {
    setIntroReady(true);
  }, []);

  return (
    <div className={`discover-shell ${isLight ? "light" : ""}`}>
      <DiscoverSvgSprite />

      <DiscoverPreloader onComplete={handlePreloaderComplete} />

      <DiscoverHeaderMenu
        isLight={isLight}
        onToggleTheme={handleToggleTheme}
        introReady={introReady}
      />

      <main className="page flex min-h-[100svh] flex-col overflow-x-hidden">
        <DiscoverHero introReady={introReady} />

        <DiscoverHowShowcase />

        <DiscoverKollektivaTeam />

        <DiscoverSteps />
      </main>

      <DiscoverFooter />
    </div>
  );
}
