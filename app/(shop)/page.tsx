import React, { Suspense } from "react";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Truck } from "lucide-react";
import { API_BASE, Category, Product } from "../lib/api";
import { ProductCard } from "../components/ProductCard";
import { FadeInUp } from "../components/MotionBits";
import { HeroCarousel } from "../components/HeroCarousel";

interface HomePayload {
  categories: Category[];
  deals: Product[];
  featured: Product[];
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
    return { categories: [], deals: [], featured: [], totalCount: 0 };
  }
}

async function HomeContent() {
  const data = await fetchHomeData();
  const topCategories = data.categories.filter((c) => !c.parentId);

  return (
    <div className="space-y-12 pb-10">
      {/* Auto-rotating Hero Banner Carousel using public/hero/*.webp */}
      <HeroCarousel />

      {/* Categories Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeInUp>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-extrabold text-zinc-900 sm:text-2xl">Categories</h2>
              <p className="text-xs text-zinc-500 sm:text-sm">
                Curated essentials by age, comfort, and daily baby routine
              </p>
            </div>
            <Link
              href="/shop"
              className="text-xs font-bold text-[#7A1C3D] hover:underline underline-offset-4 sm:text-sm"
            >
              View all ({data.totalCount}) →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {(topCategories.length > 0
              ? topCategories
              : [
                  { _id: "1", name: "Newborn Essentials", nameBn: "নিউবর্ন এসেনশিয়ালস", slug: "newborn-essentials" },
                  { _id: "2", name: "Boys & Girls", nameBn: "বয়েজ ও গার্লস", slug: "boys-girls" },
                  { _id: "3", name: "Moms", nameBn: "মায়ের যত্ন", slug: "moms" },
                  { _id: "4", name: "Accessories", nameBn: "এক্সেসরিজ", slug: "accessories" },
                  { _id: "5", name: "Toys & Gifts", nameBn: "খেলনা ও গিফট", slug: "toys-gifts" },
                ]
            ).map((cat) => (
              <Link
                key={cat._id}
                href={`/category/${cat.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-zinc-50/60 p-4 transition-all hover:border-rose-200 hover:bg-[#FFF7F9] hover:shadow-sm"
              >
                <span className="text-sm font-bold text-zinc-900 group-hover:text-[#7A1C3D]">
                  {cat.name}
                </span>
                {cat.nameBn && (
                  <span className="mt-1 text-xs text-zinc-500">{cat.nameBn}</span>
                )}
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-sky-600">
                  Browse <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </FadeInUp>
      </section>

      {/* Split Promo + Winter Care Guide Editorial Block */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeInUp>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4 relative flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-rose-50 p-7 text-center shadow-xs">
              <img
                src="/demo/bedding-set.svg"
                alt="Newborn Combo Set"
                className="mx-auto h-44 w-full object-contain"
              />
              <div className="mt-4 rounded-xl bg-white/90 p-5 shadow-xs backdrop-blur-xs">
                <div className="text-4xl font-extrabold text-zinc-900">-30%</div>
                <p className="mt-1 text-sm font-medium text-zinc-600">for newborn combo set</p>
                <Link
                  href="/category/combo"
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#7A1C3D] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#61142F]"
                >
                  <span>Shop now</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-8 flex flex-col justify-between gap-6">
              <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/50 p-6 sm:p-7">
                <h2 className="text-2xl font-extrabold text-zinc-900">
                  Winter Care Guide for Your Newborn Baby
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">
                  Thin skin and fast temperature change make the right newborn clothing more than
                  fashion — it becomes daily comfort. Our essential items focus on soft breathable
                  cotton, easy wear, and calm sleep so parents feel confident every day.
                </p>
                <ul className="mt-4 grid grid-cols-1 gap-2 text-sm text-zinc-700 sm:grid-cols-3">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C3D]" />
                    <span>Soft cotton layers for sensitive skin</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C3D]" />
                    <span>Trusted newborn wear for day &amp; night</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7A1C3D]" />
                    <span>Parent-approved cozy warmth sets</span>
                  </li>
                </ul>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xl font-extrabold text-zinc-900">Deals</h3>
                  <Link
                    href="/shop?deal=true"
                    className="text-xs font-bold text-[#7A1C3D] hover:underline"
                  >
                    View all →
                  </Link>
                </div>
                {data.deals.length > 0 ? (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {data.deals.slice(0, 3).map((product) => (
                      <ProductCard key={product._id} product={product} />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500">
                    Start the API server &amp; run <code className="font-mono">npm run seed</code> to
                    view live deals.
                  </div>
                )}
              </div>
            </div>
          </div>
        </FadeInUp>
      </section>

      {/* Featured & Latest Products */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeInUp>
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-zinc-900 sm:text-2xl">
                Popular Baby Essentials
              </h2>
              <p className="text-xs text-zinc-500 sm:text-sm">
                Order directly online or click &ldquo;Buy via WhatsApp&rdquo; for instant support
              </p>
            </div>
            <Link
              href="/shop"
              className="rounded-lg border border-zinc-200 px-3.5 py-2 text-xs font-bold text-zinc-800 hover:bg-zinc-50"
            >
              Shop All Products
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {data.featured.slice(0, 8).map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        </FadeInUp>
      </section>

      {/* Trust Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-zinc-200/80 bg-[#FFF7F9] p-6 sm:grid-cols-3">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#7A1C3D] shadow-xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-900">100% Baby-Safe &amp; Authentic</h3>
              <p className="text-xs text-zinc-600">Quality checked soft fabrics &amp; hygiene products</p>
            </div>
          </div>
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-sky-600 shadow-xs">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Fast Nationwide Delivery</h3>
              <p className="text-xs text-zinc-600">Dhaka 24–48h (৳70) • Outside Dhaka 2–4 days (৳130)</p>
            </div>
          </div>
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-xs">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Cash on Delivery &amp; MFS</h3>
              <p className="text-xs text-zinc-600">Pay via COD, bKash, Nagad, or Card seamlessly</p>
            </div>
          </div>
        </div>
      </section>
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
