"use client";

import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = ['Home', 'Services', 'Book Now', 'Gallery', 'Contact'];

  return (
    <>
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-white shadow-lg' : 'bg-transparent'
      }`}>
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <a href="#home" className={`flex flex-col ${scrolled ? 'text-black' : 'text-white'}`}>
              <div className="text-xl md:text-2xl font-extrabold uppercase tracking-tight leading-none">
                Salon
                <span className="-mt-1.5 md:-mt-2 block">& Spa</span>
              </div>
              {/* <span className="text-[8px] md:text-[9px] font-medium leading-none mt-1.5 md:mt-2">
                premium grooming
              </span> */}
            </a>

            {/* Desktop nav */}
            <div className="hidden md:flex items-center gap-8">
              {navLinks.map((link) => (
                <a
                  key={link}
                  href={`#${link.toLowerCase()}`}
                  className={`text-sm font-semibold hover:text-amber-500 transition-colors ${
                    scrolled ? 'text-black' : 'text-white'
                  }`}
                >
                  {link}
                </a>
              ))}
              <a
                href="#booking"
                className="px-6 py-3 bg-amber-600 rounded-full text-white text-sm font-semibold hover:bg-amber-700 transition-colors duration-200"
              >
                Book Appointment
              </a>
            </div>

            {/* Mobile hamburger */}
            <button
              onClick={() => setIsOpen(true)}
              className={`md:hidden w-10 h-10 flex items-center justify-center ${scrolled ? 'text-black' : 'text-white'}`}
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile menu overlay */}
      {isOpen && (
        <div className="md:hidden fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-0 right-0 h-full w-[85%] max-w-sm bg-white shadow-2xl">
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center text-black"
            >
              <X className="w-6 h-6" />
            </button>
            <div className="flex flex-col justify-center h-full px-8 gap-6">
              {navLinks.map((link) => (
                <a
                  key={link}
                  href={`#${link.toLowerCase()}`}
                  onClick={() => setIsOpen(false)}
                  className="text-3xl font-bold text-black hover:text-amber-600 transition-colors"
                >
                  {link}
                </a>
              ))}
              <div className="pt-8 border-t border-neutral-200">
                <a
                  href="#booking"
                  onClick={() => setIsOpen(false)}
                  className="block w-full px-6 py-4 bg-amber-600 rounded-full text-white text-center text-sm font-semibold hover:bg-amber-700 transition-colors"
                >
                  Book Appointment
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
