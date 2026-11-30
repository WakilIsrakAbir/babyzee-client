"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const HERO_SLIDES = [
  {
    src: "/hero/hero-banner.jpg.webp",
    alt: "Babyzee BD — 100% Authentic & Soft Care Products for Newborn to 5 Years",
    href: "/shop",
    label: "100% Authentic Soft Care",
  },
  {
    src: "/hero/2nd-banner.jpg.webp",
    alt: "Babyzee BD — Winter Warmth Combo Set Starting at 999 Taka",
    href: "/shop?deal=true",
    label: "Winter Combo Starts at ৳999",
  },
  {
    src: "/hero/3rd-banner.jpg.webp",
    alt: "Why Parents Love Babyzee BD — Safety Tested, 100% Authentic, Fast Delivery",
    href: "/category/newborn-essentials",
    label: "Newborn Essentials",
  },
];

export function HeroCarousel() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [paused]);

  const prevSlide = () =>
    setActiveIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const nextSlide = () => setActiveIdx((prev) => (prev + 1) % HERO_SLIDES.length);
  const current = HERO_SLIDES[activeIdx];

  return (
    <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="group relative overflow-hidden rounded-2xl border border-rose-100/90 bg-[#FFF7F9] shadow-sm"
      >
        <Link href={current.href} className="block w-full">
          <div className="relative w-full overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.img
                key={current.src}
                src={current.src}
                alt={current.alt}
                initial={{ opacity: 0.35 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0.35 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="block h-auto w-full object-contain"
              />
            </AnimatePresence>
          </div>
        </Link>

        {/* Prev / Next Arrows */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            prevSlide();
          }}
          aria-label="Previous banner"
          className="absolute left-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-zinc-700 shadow-md backdrop-blur-xs transition-all hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            nextSlide();
          }}
          aria-label="Next banner"
          className="absolute right-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-zinc-700 shadow-md backdrop-blur-xs transition-all hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Bottom Indicator Dots */}
        <div className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/75 px-2.5 py-1 shadow-xs backdrop-blur-xs">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.src}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`Show slide ${idx + 1}: ${slide.label}`}
              className={`h-2 rounded-full transition-all ${
                idx === activeIdx ? "w-6 bg-[#7A1C3D]" : "w-2 bg-zinc-400/70 hover:bg-zinc-600"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
