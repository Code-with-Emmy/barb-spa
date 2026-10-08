"use client";

import { forwardRef } from 'react';

interface MaskPosition {
  x: number;
  y: number;
  sw: number;
  sh: number;
}

interface MaskedCardProps {
  bgImage: string;
  position: MaskPosition;
  imageWidth: number;
  focalX: number;
  className?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}

export const MaskedCard = forwardRef<HTMLDivElement, MaskedCardProps>(
  ({ bgImage, position, imageWidth, focalX, className = '', children, style = {} }, ref) => {
    const overflow = imageWidth > position.sw ? imageWidth - position.sw : 0;
    const focalOffset = overflow * focalX;

    // If positions are not set yet, use simple background
    const isPositionValid = position.sw > 0 && position.sh > 0;
    
    const bgStyle = {
      backgroundImage: `url(${bgImage})`,
      backgroundSize: isPositionValid ? `auto ${position.sh}px` : 'cover',
      backgroundPosition: isPositionValid 
        ? `-${position.x + focalOffset}px -${position.y}px` 
        : 'center',
      backgroundRepeat: 'no-repeat',
      backgroundColor: '#f5f5f5',
      ...style,
    };

    return (
      <div ref={ref} className={className} style={bgStyle}>
        {children}
      </div>
    );
  }
);

MaskedCard.displayName = 'MaskedCard';
