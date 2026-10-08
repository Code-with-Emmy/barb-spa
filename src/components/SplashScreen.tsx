"use client";

import { useEffect, useState, useCallback } from 'react';

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [count, setCount] = useState(0);
  const [exiting, setExiting] = useState(false);

  const handleComplete = useCallback(() => {
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    let mounted = true;

    const startCounter = () => {
      interval = setInterval(() => {
        setCount((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            return 100;
          }
          return prev + 1;
        });
      }, 20);
    };

    startCounter();

    return () => {
      clearInterval(interval);
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (count === 100) {
      const fadeTimeout = setTimeout(() => {
        setExiting(true);
      }, 200);

      const completeTimeout = setTimeout(() => {
        handleComplete();
      }, 1100);

      return () => {
        clearTimeout(fadeTimeout);
        clearTimeout(completeTimeout);
      };
    }
  }, [count, handleComplete]);

  return (
    <div className={`fixed inset-0 z-[100] bg-white transition-opacity duration-700 ${exiting ? 'opacity-0' : 'opacity-100'}`}>
      <div className="h-full flex items-end justify-start">
        <div className="text-7xl md:text-9xl font-bold tabular-nums p-6 md:p-10 leading-none text-black">
          {count}
        </div>
      </div>
    </div>
  );
}
