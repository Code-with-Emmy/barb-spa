"use client";

import { useEffect, useState, RefObject } from 'react';

export function useImageWidth(
  imageUrl: string,
  sectionRef: RefObject<HTMLElement | null>
) {
  const [imageWidth, setImageWidth] = useState<number>(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const img = new Image();
    img.src = imageUrl;

    img.onload = () => {
      const sectionHeight = section.getBoundingClientRect().height;
      const renderWidth = img.naturalWidth * (sectionHeight / img.naturalHeight);
      setImageWidth(renderWidth);
    };

    const resizeObserver = new ResizeObserver(() => {
      const sectionHeight = section.getBoundingClientRect().height;
      if (img.naturalHeight > 0) {
        const renderWidth = img.naturalWidth * (sectionHeight / img.naturalHeight);
        setImageWidth(renderWidth);
      }
    });

    resizeObserver.observe(section);

    return () => resizeObserver.disconnect();
  }, [imageUrl, sectionRef]);

  return imageWidth;
}
