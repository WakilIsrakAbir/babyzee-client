import React, { Suspense } from "react";
import { cacheLife } from "next/cache";
import { API_BASE, Category, HeroBanner, Product } from "../lib/api";
import { HeroCarousel } from "../components/HeroCarousel";
import { HomeSections } from "../components/HomeSections";

interface HomePayload {
  heroBanners: HeroBanner[];
  categories: Category[];
  deals: Product[];
  featured: Product[];
  latest: Product[];
  totalCount: number;
}

async function fetchHomeData(): Promise<HomePayload> {
  "use cache";
  cacheLife("seconds");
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
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-zinc-500">
          Loading Babyzee Storefront...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
