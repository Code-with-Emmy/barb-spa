"use client";

import { useRef } from 'react';
import { Scissors, Sparkles, Calendar, ArrowUpRight, Palette, Layers, Wand2, Star, Sparkle } from 'lucide-react';

const services = [
  { 
    name: 'Haircuts', 
    desc: 'Precision cuts from classic to modern trends',
    icon: Scissors,
    duration: '30-45 min'
  },
  { 
    name: 'Beard Grooming', 
    desc: 'Expert trimming, shaping, hot towel treatments',
    icon: Scissors,
    duration: '20-30 min'
  },
  { 
    name: 'Spa Treatments', 
    desc: 'Luxurious facials, skincare, body treatments',
    icon: Sparkle,
    duration: '60-90 min'
  },
  { 
    name: 'Massage Therapy', 
    desc: 'Therapeutic massages for stress relief',
    icon: Calendar,
    duration: '60-90 min'
  }
];

const techIcons = [Palette, Layers, Wand2, Scissors, Sparkles, Star, Calendar, Scissors];

export function Section2Services() {
  const sectionRef = useRef<HTMLElement>(null);

  return (
    <section id="services" ref={sectionRef} className="min-h-screen w-full bg-[#0a0a0a] text-white font-sans antialiased px-4 sm:px-6 md:px-10 lg:px-14 py-6 sm:py-8 md:py-10">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 mb-10 md:mb-12">
          <div className="max-w-3xl">
            <h1 className="text-[28px] sm:text-3xl md:text-4xl lg:text-[44px] font-normal leading-[1.15] tracking-tight mb-4">
              Premium <span className="text-amber-500">Services</span>
            </h1>
            <p className="text-sm md:text-[15px] leading-[1.6] text-white/60 max-w-3xl">
              Expert grooming and spa services delivered by world-class professionals. From precision haircuts to luxurious spa treatments, we craft experiences that help you look and feel your absolute best.
            </p>
          </div>
          <a
            href="#booking"
            className="liquid-glass rounded-full px-5 sm:px-6 py-2.5 sm:py-3 text-sm font-semibold hover:bg-white/5 transition-colors"
          >
            Book Now
          </a>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {/* Column 1 - Background */}
          <div className="rounded-2xl bg-black p-6 md:p-8 relative overflow-hidden">
            <div className="absolute inset-0 opacity-20">
              <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-transparent" />
            </div>
            
            <div className="relative z-10">
              <div className="flex items-center justify-center gap-3 mb-8">
                <Sparkle className="h-3 w-3 text-white/70" strokeWidth={1.5} />
                <span className="uppercase tracking-[0.22em] text-[11px] text-white/70">Our Expertise</span>
                <Sparkle className="h-3 w-3 text-white/70" strokeWidth={1.5} />
              </div>

              <div className="space-y-4">
                {services.map((service, i) => {
                  const Icon = service.icon;
                  return (
                    <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-colors">
                      <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-amber-500" strokeWidth={1.5} />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-sm">{service.name}</h3>
                        <p className="text-xs text-white/60">{service.duration}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Column 2 */}
          <div className="flex flex-col gap-4 md:gap-5">
            {/* Client Voice */}
            <div className="rounded-2xl bg-[#324444] p-5 md:p-6 noise-overlay relative overflow-hidden">
              <div className="flex items-center gap-3 mb-4">
                <Sparkle className="h-3 w-3 text-white/70" strokeWidth={1.5} />
                <span className="uppercase tracking-[0.22em] text-[11px] text-white/70">Client Voice</span>
              </div>
              <p className="text-[13px] sm:text-[13.5px] leading-[1.6] text-white/85 mb-4">
                &ldquo;The attention to detail is incredible. From the moment I walked in, I felt like a VIP. The stylists truly understand what you want and deliver beyond expectations.&rdquo;
              </p>
              <p className="text-sm font-semibold">
                <span className="text-amber-400">James Mitchell</span>
                <span className="text-white/60"> — Regular Client</span>
              </p>
            </div>

            {/* Stats */}
            <div className="rounded-2xl bg-black p-6 md:p-8 relative overflow-hidden">
              <div className="absolute inset-0 opacity-20">
                <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-transparent" />
              </div>
              <div className="relative z-10 text-center">
                <div className="text-5xl sm:text-6xl md:text-7xl lg:text-[88px] font-light tracking-tight drop-shadow-lg text-amber-500 mb-2">
                  10K+
                </div>
                <p className="text-white/85 text-sm md:text-base">Happy Clients Served</p>
              </div>
            </div>
          </div>

          {/* Column 3 */}
          <div className="flex flex-col gap-4 md:gap-5">
            {/* Services Marquee */}
            <div className="rounded-2xl bg-black p-6 md:p-8 relative overflow-hidden">
              <div className="flex items-center justify-center gap-3 mb-6">
                <Sparkle className="h-3 w-3 text-white/70" strokeWidth={1.5} />
                <span className="uppercase tracking-[0.22em] text-[11px] text-white/70">Our Services</span>
                <Sparkle className="h-3 w-3 text-white/70" strokeWidth={1.5} />
              </div>

              <div className="space-y-4">
                <div className="flex gap-3 overflow-hidden mask-fade">
                  <div className="flex gap-3 animate-marquee-left">
                    {[...techIcons, ...techIcons].map((Icon, i) => (
                      <div key={i} className="liquid-glass h-14 w-14 md:h-16 md:w-16 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Icon className="w-6 h-6 md:w-7 md:h-7 text-white/70" strokeWidth={1.5} />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex gap-3 overflow-hidden mask-fade">
                  <div className="flex gap-3 animate-marquee-right">
                    {[...techIcons.reverse(), ...techIcons.reverse()].map((Icon, i) => (
                      <div key={i} className="liquid-glass h-14 w-14 md:h-16 md:w-16 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Icon className="w-6 h-6 md:w-7 md:h-7 text-white/70" strokeWidth={1.5} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Reach Me */}
            <div className="rounded-2xl bg-[#324444] p-5 md:p-6 noise-overlay relative overflow-hidden">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Sparkle className="h-3 w-3 text-white/70" strokeWidth={1.5} />
                  <span className="uppercase tracking-[0.22em] text-[11px] text-white/70">Book Now</span>
                </div>
                <a
                  href="#booking"
                  className="h-9 w-9 rounded-full liquid-glass flex items-center justify-center hover:bg-white/10 transition-colors"
                >
                  <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
                </a>
              </div>
              <div className="space-y-2">
                <a href="#booking" className="block text-sm text-white/85 hover:text-amber-400 transition-colors">
                  Book Appointment
                </a>
                <p className="text-xs text-white/60">
                  Available 7 days a week
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .liquid-glass {
          background: rgba(255, 255, 255, 0.01);
          background-blend-mode: luminosity;
          backdrop-filter: blur(4px);
          box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.1);
          position: relative;
          overflow: hidden;
        }
        .liquid-glass::before {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1.4px;
          background: linear-gradient(180deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.15) 20%, rgba(255,255,255,0) 40%, rgba(255,255,255,0) 60%, rgba(255,255,255,0.15) 80%, rgba(255,255,255,0.45) 100%);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }

        @keyframes marquee-left { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @keyframes marquee-right { from { transform: translateX(-50%); } to { transform: translateX(0); } }
        .animate-marquee-left { animation: marquee-left 22s linear infinite; }
        .animate-marquee-right { animation: marquee-right 26s linear infinite; }

        .mask-fade {
          mask-image: linear-gradient(to_right,transparent,black_8%,black_92%,transparent);
          -webkit-mask-image: linear-gradient(to_right,transparent,black_8%,black_92%,transparent);
        }

        .noise-overlay::after {
          content: '';
          position: absolute;
          inset: 0;
          pointer-events: none;
          opacity: 0.55;
          mix-blend-mode: soft-light;
          background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='matrix' values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>");
          background-size: 240px 240px;
        }
      `}</style>
    </section>
  );
}
