"use client";

import { useEffect, useState, RefObject } from 'react';

interface MaskPosition {
  x: number;
  y: number;
  sw: number;
  sh: number;
}

export function useMaskPositions(
  sectionRef: RefObject<HTMLElement | null>,
  cardRefs: RefObject<HTMLDivElement | null>[]
) {
  const [positions, setPositions] = useState<MaskPosition[]>([]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const updatePositions = () => {
      const sectionRect = section.getBoundingClientRect();
      const newPositions: MaskPosition[] = cardRefs.map((cardRef) => {
        const card = cardRef.current;
        if (!card) return { x: 0, y: 0, sw: sectionRect.width, sh: sectionRect.height };
        
        const cardRect = card.getBoundingClientRect();
        return {
          x: cardRect.left - sectionRect.left,
          y: cardRect.top - sectionRect.top,
          sw: sectionRect.width,
          sh: sectionRect.height,
        };
      });
      
      // Only update if positions actually changed
      setPositions((prev) => {
        const hasChanged = newPositions.some((pos, i) => 
          !prev[i] || pos.x !== prev[i].x || pos.y !== prev[i].y || pos.sw !== prev[i].sw || pos.sh !== prev[i].sh
        );
        return hasChanged ? newPositions : prev;
      });
    };

    const resizeObserver = new ResizeObserver(updatePositions);
    resizeObserver.observe(section);

    // Initial update after a small delay to ensure refs are attached
    const timeout = setTimeout(updatePositions, 100);

    return () => {
      resizeObserver.disconnect();
      clearTimeout(timeout);
    };
  }, [sectionRef, cardRefs]);

  return positions;
}
