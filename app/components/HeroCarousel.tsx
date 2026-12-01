"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { HeroBanner } from "../lib/api";
import { optimizeWebpUrl } from "../lib/format";

const DEFAULT_HERO_SLIDES: HeroBanner[] = [
  {
    _id: "default-1",
    title: "Babyzee BD — 100% Authentic & Soft Care Products for Newborn to 5 Years",
    imageUrl: "/hero/hero-banner.jpg.webp",
    linkUrl: "/shop",
    sortOrder: 1,
    isActive: true,
  },
  {
    _id: "default-2",
    title: "Babyzee BD — Winter Warmth Combo Set Starting at 999 Taka",
    imageUrl: "/hero/2nd-banner.jpg.webp",
    linkUrl: "/shop?deal=true",
    sortOrder: 2,
    isActive: true,
  },
  {
    _id: "default-3",
    title: "Why Parents Love Babyzee BD — Safety Tested, 100% Authentic, Fast Delivery",
    imageUrl: "/hero/3rd-banner.jpg.webp",
    linkUrl: "/category/newborn-essentials",
    sortOrder: 3,
    isActive: true,
  },
];

export function HeroCarousel({ banners }: { banners?: HeroBanner[] }) {
  const slides = banners && banners.length > 0 ? banners : DEFAULT_HERO_SLIDES;
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIdx = activeIdx % slides.length;
  const current = slides[safeIdx];

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  const prevSlide = () =>
    setActiveIdx((prev) => (prev - 1 + slides.length) % slides.length);
  const nextSlide = () => setActiveIdx((prev) => (prev + 1) % slides.length);

  return (
    <section className="mx-auto max-w-7xl px-4 pt-3 sm:px-6">
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="group relative overflow-hidden rounded-xl border border-rose-100/90 bg-[#FFF7F9] shadow-xs"
      >
        <Link href={current.linkUrl || "/shop"} className="block w-full">
          <div className="relative w-full overflow-hidden">
            {slides.map((slide, idx) => {
              const isActive = idx === safeIdx;
              return (
                <img
                  key={slide._id || slide.imageUrl}
                  src={optimizeWebpUrl(slide.imageUrl, 1600)}
                  alt={slide.title}
                  loading="eager"
                  decoding="async"
                  className={`block h-auto w-full object-contain transition-opacity duration-500 ease-out ${
                    idx === 0 ? "relative" : "absolute inset-0 h-full w-full"
                  } ${isActive ? "z-10 opacity-100" : "z-0 opacity-0 pointer-events-none"}`}
                />
              );
            })}
          </div>
        </Link>

        {slides.length > 1 && (
          <>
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

            <div className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 shadow-xs backdrop-blur-xs">
              {slides.map((slide, idx) => (
                <button
                  key={slide._id || slide.imageUrl}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`Show slide ${idx + 1}: ${slide.title}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === safeIdx ? "w-6 bg-[#7A1C3D]" : "w-2 bg-zinc-400/70 hover:bg-zinc-600"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
