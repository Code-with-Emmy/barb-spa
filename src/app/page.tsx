"use client";

import { useState } from 'react';
import { SplashScreen } from '@/components/SplashScreen';
import { Navbar } from '@/components/Navbar';
import { Section1Hero } from '@/components/Section1Hero';
import { Section2Services } from '@/components/Section2Services';
import { Section3Spa } from '@/components/Section3Spa';
import { BookingSection } from '@/components/BookingSection';

export default function Home() {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <div className="bg-white">
      {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}
      <Navbar />
      <Section1Hero />
      <Section2Services />
      <BookingSection />
      <Section3Spa />
    </div>
  );
}
