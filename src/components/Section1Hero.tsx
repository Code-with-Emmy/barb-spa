"use client";

import { useRef } from 'react';
import { Star, ArrowRight } from 'lucide-react';

const HERO_IMAGE = 'https://images.pexels.com/photos/2379005/pexels-photo-2379005.jpeg?auto=compress&cs=tinysrgb&w=1280';

export function Section1Hero() {
  const sectionRef = useRef<HTMLElement>(null);

  return (
    <section id="home" ref={sectionRef} className="h-screen w-full pt-24 relative overflow-hidden">
      {/* Full Screen Background Image */}
      <div className="absolute inset-0">
        <img 
          src={HERO_IMAGE} 
          alt="Professional barber salon" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-black/30" />
      </div>

      {/* Content Overlay */}
      <div className="relative z-10 h-screen flex items-center">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-24 md:py-32 w-full">
          <div className="max-w-2xl space-y-8">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 rounded-full">
              <Star className="w-3 h-3 text-white fill-white" />
              <span className="text-white text-sm font-semibold">Rated 4.9 by 10,000+ customers</span>
            </div>

            {/* Heading */}
            <div>
              <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white leading-tight">
                Your Premium<br />
                <span className="text-amber-400">Barber & Spa</span><br />
                Experience
              </h1>
              <p className="mt-6 text-lg md:text-xl text-white/90 max-w-lg">
                Book professional haircuts, beard grooming, spa treatments, and massages in seconds. Expert stylists, premium products, guaranteed satisfaction.
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <a
                href="#booking"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-amber-600 text-white rounded-full font-semibold hover:bg-amber-700 transition-all duration-300 hover:scale-105 shadow-lg"
              >
                Book Appointment
                <ArrowRight className="w-5 h-5" />
              </a>
              <a
                href="#services"
                className="inline-flex items-center justify-center px-8 py-4 bg-white/20 backdrop-blur-sm text-white rounded-full font-semibold border border-white/30 hover:bg-white/30 transition-all duration-300"
              >
                View Services
              </a>
            </div>

            {/* Trust Indicators */}
            <div className="flex flex-wrap gap-8 pt-20 border-t border-white/20">
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
