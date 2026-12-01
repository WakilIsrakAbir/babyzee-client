import React, { Suspense } from "react";
import { cacheLife } from "next/cache";
import { API_BASE, Category, HeroBanner, Product, SiteConfig } from "../lib/api";
import { HeroCarousel } from "../components/HeroCarousel";
import { HomeSections } from "../components/HomeSections";

interface HomePayload {
  heroBanners: HeroBanner[];
  categories: Category[];
  deals: Product[];
  featured: Product[];
  latest: Product[];
  bestSelling?: Product[];
  siteConfig?: SiteConfig;
  totalCount: number;
}

async function fetchHomeData(): Promise<HomePayload> {
  "use cache";
  cacheLife("minutes");
  try {
    const res = await fetch(`${API_BASE}/api/catalog/home`);
    if (!res.ok) throw new Error("Failed");
    const json = await res.json();
    return json.data;
  } catch {
    return {
      heroBanners: [],
      categories: [],
      deals: [],
      featured: [],
      latest: [],
      bestSelling: [],
      totalCount: 0,
    };
  }
}

async function HomeContent() {
  const data = await fetchHomeData();
  return (
    <div className="space-y-10">
      <HeroCarousel banners={data.heroBanners} />
      <HomeSections
        categories={data.categories}
        deals={data.deals}
        featured={data.featured}
        latest={data.latest}
        bestSelling={data.bestSelling || []}
        media={data.siteConfig?.media}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl space-y-10 px-4 pt-3 pb-10 sm:px-6">
          <div className="h-64 w-full animate-pulse rounded-xl bg-zinc-100 sm:h-80" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="aspect-[4/5] animate-pulse rounded-xl bg-zinc-100" />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-xl bg-zinc-100" />
            ))}
          </div>
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
