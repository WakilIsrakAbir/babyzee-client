"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Store } from "lucide-react";
import { Category, Product, SiteMedia } from "../lib/api";
import { optimizeWebpUrl } from "../lib/format";
import { ProductCard } from "./ProductCard";
import { FadeInUp } from "./MotionBits";

const DEFAULT_CATEGORY_TILES = [
  {
    name: "Newborn Essentials",
    slug: "newborn-essentials",
    img: "https://babyzeebd.com/wp-content/uploads/2025/11/Newborn-Essentials-315x394.jpg",
    bg: "bg-sky-50",
  },
  {
    name: "Boys",
    slug: "shop-boys",
    img: "https://babyzeebd.com/wp-content/uploads/2025/11/Boys-840x1050.jpg",
    bg: "bg-blue-50",
  },
  {
    name: "Girls",
    slug: "shop-girls",
    img: "https://babyzeebd.com/wp-content/uploads/2025/11/Girls-315x394.jpg",
    bg: "bg-rose-50",
  },
  {
    name: "Toys & Gifts",
    slug: "toys-gifts",
    img: "https://babyzeebd.com/wp-content/uploads/2025/11/Toys-and-Gifts-02-840x1050.jpg",
    bg: "bg-amber-50",
  },
  {
    name: "Footwear & Socks",
    slug: "footwear",
    img: "https://babyzeebd.com/wp-content/uploads/2025/11/Footwear-and-Socks-840x1050.jpg",
    bg: "bg-emerald-50",
  },
  {
    name: "Moms",
    slug: "moms",
    img: "https://babyzeebd.com/wp-content/uploads/2025/11/Moms-2-315x394.jpg",
    bg: "bg-pink-50",
  },
];

const FEATURED_TABS = [
  { id: "all", label: "Newborn Essentials" },
  { id: "boys-girls", label: "Girls & Boys" },
  { id: "toys-gifts", label: "Gifts" },
  { id: "moms", label: "Moms" },
  { id: "accessories", label: "Accessories" },
];

function ProductCarouselRow({
  products,
  showSoldCount = false,
  emptyText = "No products in this section yet. Add products from Admin Dashboard.",
}: {
  products: Product[];
  showSoldCount?: boolean;
  emptyText?: string;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  function scrollByDir(dir: -1 | 1) {
    if (!scrollerRef.current) return;
    scrollerRef.current.scrollBy({ left: dir * 560, behavior: "smooth" });
  }

  if (products.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50/40 p-8 text-center text-sm text-zinc-500">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => scrollByDir(-1)}
        aria-label="Scroll products left"
        className="hidden sm:flex absolute -left-3 top-1/2 z-10 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 shadow-md hover:bg-zinc-50"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <div
        ref={scrollerRef}
        className="grid grid-flow-col auto-cols-[54%] gap-3.5 overflow-x-auto pb-2 scroll-smooth sm:auto-cols-[32%] md:auto-cols-[24%] lg:auto-cols-[19.2%] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {products.map((product) => (
          <div key={product._id} className="h-full">
            <ProductCard product={product} showSoldCount={showSoldCount} />
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => scrollByDir(1)}
        aria-label="Scroll products right"
        className="hidden sm:flex absolute -right-3 top-1/2 z-10 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 shadow-md hover:bg-zinc-50"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}

export function HomeSections({
  categories,
  deals,
  featured,
  latest,
  bestSelling = [],
  media,
}: {
  categories: Category[];
  deals: Product[];
  featured: Product[];
  latest: Product[];
  bestSelling?: Product[];
  media?: SiteMedia;
}) {
  const [activeTab, setActiveTab] = useState("all");
  const [storyExpanded, setStoryExpanded] = useState(false);

  const filteredFeatured = useMemo(() => {
    if (activeTab === "all") return featured;
    const match = featured.filter((p) => {
      const catSlug =
        typeof p.categoryId === "object" ? (p.categoryId as Category).slug : "";
      const subSlug =
        p.subCategoryId && typeof p.subCategoryId === "object"
          ? (p.subCategoryId as Category).slug
          : "";
      return catSlug === activeTab || subSlug === activeTab;
    });
    return match.length > 0 ? match : featured;
  }, [activeTab, featured]);

  const catBySlug = useMemo(() => new Map(categories.map((c) => [c.slug, c])), [categories]);

  const categoryTiles = useMemo(() => {
    const core = DEFAULT_CATEGORY_TILES.map((tile) => {
      const match = catBySlug.get(tile.slug);
      return {
        name: match?.name || tile.name,
        slug: tile.slug,
        img: match?.imageUrl ? optimizeWebpUrl(match.imageUrl, 480) : tile.img,
        bg: tile.bg,
      };
    });
    const knownSlugs = new Set(core.map((t) => t.slug));
    const extras = categories
      .filter((c) => !c.parentId && !knownSlugs.has(c.slug) && c.imageUrl)
      .map((c) => ({
        name: c.name,
        slug: c.slug,
        img: optimizeWebpUrl(c.imageUrl, 480),
        bg: "bg-zinc-50",
      }));
    return [...core, ...extras].slice(0, 12);
  }, [catBySlug, categories]);

  return (
    <div className="space-y-12 pb-8">
      {/* 1. Categories Visual Strip (Admin-editable Category Images) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeInUp>
          <h2 className="mb-6 text-center text-2xl font-extrabold text-zinc-900">Categories</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {categoryTiles.map((tile) => (
              <Link
                key={tile.slug}
                href={`/category/${tile.slug}`}
                className="group flex flex-col items-center text-center"
              >
                <div
                  className={`aspect-[4/5] w-full overflow-hidden rounded-xl border border-zinc-200/80 ${tile.bg} transition-all group-hover:border-[#7A1C3D]/40 group-hover:shadow-md`}
                >
                  <img
                    src={tile.img}
                    alt={tile.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <span className="mt-2.5 text-sm font-semibold text-zinc-800 group-hover:text-[#7A1C3D]">
                  {tile.name}
                </span>
              </Link>
            ))}
          </div>
        </FadeInUp>
      </section>

      {/* 2. Framed Editorial Intro Box */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeInUp>
          <div className="rounded-lg border border-zinc-200 bg-white px-6 py-10 text-center shadow-2xs sm:px-12">
            <h2 className="text-xl font-extrabold text-zinc-900 sm:text-2xl">
              All the Little Things Your Baby Needs, In One Place
            </h2>
            <p className="mx-auto mt-3 max-w-4xl text-sm leading-relaxed text-zinc-600">
              From the first day at home to every tiny step that follows, your baby deserves comfort
              that parents can trust. Our collection of newborn clothes brings soft fabric, easy
              fits, and gentle designs made for daily wear. Along with the best newborn products, we
              keep every detail in mind from sleep time to outdoor moments. Browse our full range
              and find shoes for babies that support small feet while staying light and flexible.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-flex items-center gap-2 rounded bg-[#7A1C3D] px-6 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#5E142E]"
            >
              <span>Shop now</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </FadeInUp>
      </section>

      {/* 3. Two-Card Ribbon Promo Row */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeInUp>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="group relative overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-2xs">
              <span className="absolute -left-8 top-4 z-10 w-28 -rotate-45 bg-[#7A1C3D] py-1 text-center text-[11px] font-bold text-white shadow-xs">
                Sale
              </span>
              <div className="h-64 w-full overflow-hidden bg-zinc-100 sm:h-72">
                <img
                  src={optimizeWebpUrl(
                    media?.winterDealsUrl ||
                      "https://babyzeebd.com/wp-content/uploads/2022/05/iStock-1072547000.jpg",
                    900
                  )}
                  alt="-20% Winter Deals"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-6">
                <h3 className="text-lg font-extrabold text-zinc-900">-20% Winter Deals</h3>
                <p className="mt-1 text-xs text-zinc-600">
                  Choose from warm blankets, fleece sweaters &amp; cozy winter combos up to 20% off.
                </p>
                <Link
                  href="/shop?deal=true"
                  className="mt-4 inline-flex items-center gap-2 rounded bg-[#7A1C3D] px-5 py-2 text-xs font-bold text-white hover:bg-[#5E142E]"
                >
                  <span>Shop now</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="group relative overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-2xs">
              <span className="absolute -left-8 top-4 z-10 w-28 -rotate-45 border border-zinc-200 bg-white py-1 text-center text-[11px] font-bold text-zinc-800 shadow-xs">
                New
              </span>
              <div className="h-64 w-full overflow-hidden bg-zinc-100 sm:h-72">
                <img
                  src={optimizeWebpUrl(
                    media?.babyBoySetUrl ||
                      "https://babyzeebd.com/wp-content/uploads/2025/11/Baby-Complete-Set.jpg",
                    900
                  )}
                  alt="Complete Set For Baby Boy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-6">
                <h3 className="text-lg font-extrabold text-zinc-900">Complete Set For Baby Boy</h3>
                <p className="mt-1 text-xs text-zinc-600">
                  Perfect for weddings, birthdays, Eid, and any special family celebration.
                </p>
                <Link
                  href="/category/boys-girls"
                  className="mt-4 inline-flex items-center gap-2 rounded bg-[#7A1C3D] px-5 py-2 text-xs font-bold text-white hover:bg-[#5E142E]"
                >
                  <span>Shop now</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </FadeInUp>
      </section>

      {/* 4. Split -30% Newborn Combo + Winter Care Guide + Deals */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeInUp>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4 group relative flex flex-col justify-between overflow-hidden rounded-lg border border-zinc-200 bg-white text-center shadow-2xs">
              <div className="h-64 w-full flex-1 overflow-hidden bg-zinc-100">
                <img
                  src={optimizeWebpUrl(
                    media?.newbornComboUrl ||
                      "https://babyzeebd.com/wp-content/uploads/2025/10/Newborn-840x1050.webp",
                    800
                  )}
                  alt="Newborn Combo Set"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="bg-white p-6">
                <div className="text-4xl font-extrabold text-zinc-900">-30%</div>
                <p className="mt-1 text-sm font-medium text-zinc-600">for newborn combo set</p>
                <Link
                  href="/category/combo"
                  className="mt-4 inline-flex items-center gap-2 rounded bg-[#7A1C3D] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#5E142E]"
                >
                  <span>Shop now</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-8 flex flex-col justify-between gap-6">
              <div className="rounded-lg border border-zinc-200 bg-white p-6 sm:p-7">
                <h2 className="text-2xl font-extrabold text-zinc-900">
                  Winter Care Guide for Your Newborn Baby
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">
                  Thin skin and fast temperature change make the right newborn clothing more than
                  fashion — it becomes daily comfort. Our essential newborn items focus on soft
                  fabric, easy wear, and calm sleep so parents feel confident every day.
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
                    <span>Parent-approved winter warmth sets</span>
                  </li>
                </ul>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xl font-extrabold text-zinc-900">Deals</h3>
                  <Link
                    href="/shop?deal=true"
                    className="text-xs font-bold text-zinc-700 hover:text-[#7A1C3D] hover:underline"
                  >
                    View all
                  </Link>
                </div>
                <ProductCarouselRow products={deals} />
              </div>
            </div>
          </div>
        </FadeInUp>
      </section>

      {/* 5. Best Selling Products (Ranked Dynamically by Sales History) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeInUp>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-zinc-900 sm:text-2xl">
                Best Selling Products
              </h2>
              <p className="text-xs text-zinc-500">
                Top picks ranked automatically from verified POS &amp; Online customer sales
              </p>
            </div>
            <Link
              href="/shop?sort=best_selling"
              className="text-xs font-bold text-zinc-700 hover:text-[#7A1C3D] hover:underline"
            >
              View all
            </Link>
          </div>
          <ProductCarouselRow
            products={bestSelling}
            showSoldCount
            emptyText="Best-selling products appear here automatically as customers complete POS and Online orders."
          />
        </FadeInUp>
      </section>

      {/* 6. Featured Products with Category Tabs */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeInUp>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-zinc-900 sm:text-2xl">Featured Products</h2>

            <div className="flex flex-wrap items-center gap-1.5">
              {FEATURED_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === t.id
                      ? "bg-slate-200/80 text-zinc-900"
                      : "text-zinc-600 hover:bg-zinc-100"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <Link
              href="/shop"
              className="text-xs font-bold text-zinc-700 hover:text-[#7A1C3D] hover:underline"
            >
              View all
            </Link>
          </div>
          <ProductCarouselRow products={filteredFeatured} />
        </FadeInUp>
      </section>

      {/* 6. New Products Carousel (Screenshot 6) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeInUp>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-zinc-900 sm:text-2xl">New Products</h2>
            <Link
              href="/shop?sort=newest"
              className="text-xs font-bold text-zinc-700 hover:text-[#7A1C3D] hover:underline"
            >
              View all
            </Link>
          </div>
          <ProductCarouselRow products={latest.length > 0 ? latest : featured} />
        </FadeInUp>
      </section>

      {/* 7. Retail Stores Split Banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeInUp>
          <div className="grid grid-cols-1 overflow-hidden rounded-lg border border-zinc-200 bg-[#F7F7F7] md:grid-cols-2">
            <div className="h-64 w-full overflow-hidden bg-zinc-200 md:h-full md:min-h-[280px]">
              <img
                src={optimizeWebpUrl(
                  media?.retailStoreUrl ||
                    "https://babyzeebd.com/wp-content/uploads/2022/05/pexels-pixabay-63637.webp",
                  900
                )}
                alt="Babyzee Dhaka Outlet"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col items-start justify-center p-8 sm:p-12">
              <Store className="h-8 w-8 text-zinc-400" />
              <h3 className="mt-3 text-2xl font-extrabold text-zinc-900">Retail stores</h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-600">
                Visit our Dhaka outlet at Modina Shopping Complex, Bosila City Developers,
                Mohammadpur to check fabric quality, sizing, and newborn combos in person.
              </p>
              <Link
                href="/shop"
                className="mt-5 inline-flex items-center gap-2 rounded bg-[#7A1C3D] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#5E142E]"
              >
                <span>Shop now</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </FadeInUp>
      </section>

      {/* 8. 3-Card Editorial Showcase Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <FadeInUp>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                title: "New Arrivals",
                desc: "Get our newest authentic baby products here.",
                href: "/shop?sort=newest",
                img: optimizeWebpUrl(
                  media?.newArrivalsUrl ||
                    "https://babyzeebd.com/wp-content/uploads/2025/11/New-Products.jpg",
                  700
                ),
                bg: "bg-rose-50/70",
              },
              {
                title: "Let’s Play",
                desc: "Shop our incredible range of safe toys for toddlers, babies & kids!",
                href: "/category/toys-gifts",
                img: optimizeWebpUrl(
                  media?.letsPlayUrl ||
                    "https://babyzeebd.com/wp-content/uploads/2025/11/Lets-Play.jpg",
                  700
                ),
                bg: "bg-amber-50/70",
              },
              {
                title: "Seasonal Look Book",
                desc: "Explore our soft breathable cotton & winter newborn collection.",
                href: "/category/boys-girls",
                img: optimizeWebpUrl(
                  media?.seasonalLookbookUrl ||
                    "https://babyzeebd.com/wp-content/uploads/2022/05/pexels-cottonbro-8141984.jpg",
                  700
                ),
                bg: "bg-sky-50/70",
              },
            ].map((card) => (
              <div
                key={card.title}
                className="group overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-2xs"
              >
                <div className={`h-56 w-full overflow-hidden ${card.bg}`}>
                  <img
                    src={card.img}
                    alt={card.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-extrabold text-zinc-900">{card.title}</h3>
                  <p className="mt-1 text-xs text-zinc-600">{card.desc}</p>
                  <Link
                    href={card.href}
                    className="mt-4 inline-flex items-center gap-2 rounded bg-[#7A1C3D] px-5 py-2 text-xs font-bold text-white hover:bg-[#5E142E]"
                  >
                    <span>Shop now</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </FadeInUp>
      </section>

      {/* 9. SEO Brand Story Section with Show More Fade (Screenshot 9) */}
      <section className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
        <h2 className="text-center text-2xl font-extrabold text-zinc-900 sm:text-3xl">
          Baby Zee BD - Premium Baby Products - Baby Shop in Dhaka, Bangladesh
        </h2>

        <div className={`relative mt-6 space-y-4 text-sm leading-relaxed text-zinc-700 ${storyExpanded ? "" : "max-h-44 overflow-hidden"}`}>
          <p>
            Parenting gets practical fast. One day you need diapers at midnight. Next day you need
            a bottle nipple that fits. Then a rash cream because the weather changed. In those
            moments, parents do not want a long search. They want a safe place for baby products
            that feels reliable.
          </p>
          <p>
            That is why families across the country come to us. Some arrive after searching for a
            baby shop near me. Some walk into our{" "}
            <Link href="/shop" className="font-semibold text-[#7A1C3D] hover:underline">
              baby shop Dhaka
            </Link>{" "}
            outlet for quick help. Many visit our outlet because they want to touch fabric, check
            size, and compare options in person. Others prefer the comfort of ordering from an
            online baby shop Bangladesh families already use regularly.
          </p>
          <p>
            We work as a true baby shop Bangladesh parents depend on, not a random marketplace. You
            will find everyday essentials, premium items, and practical bundles that cover newborn
            to toddler needs. People often call us a trusted{" "}
            <Link href="/" className="font-semibold text-[#7A1C3D] hover:underline">
              baby shop BD
            </Link>{" "}
            because we keep things simple: safe products, clear choices, and honest guidance.
          </p>

          <h3 className="pt-2 text-lg font-extrabold text-zinc-900">Why parents choose us</h3>
          <p>
            <strong>We sell routines, not only items:</strong> A baby’s day is connected: feeding
            leads to cleaning, which leads to sleep, which leads to skin care. So we organize our
            store like real life, whether you shop in-store or through{" "}
            <a
              href="https://www.facebook.com/babyzeebd"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#7A1C3D] hover:underline"
            >
              baby products online
            </a>
            .
          </p>
          <p>
            <strong>We respect real feedback:</strong> Parents rely on baby product reviews because
            one baby’s skin can react differently from another. We pay attention to what families
            say, and we keep improving what we stock.
          </p>
          <p>
            <strong>Easy shopping from anywhere:</strong> If you want baby products online
            Bangladesh wide, our website keeps ordering simple. If you want to visit physically,
            our Dhaka outlet helps with sizing and quick comparisons.
          </p>

          <h3 className="pt-2 text-lg font-extrabold text-zinc-900">
            New Born Baby Products — the first thirty days that change everything
          </h3>
          <p>
            Our{" "}
            <Link
              href="/category/newborn-essentials"
              className="font-semibold text-[#7A1C3D] hover:underline"
            >
              newborn baby products
            </Link>{" "}
            exist for those silent hours. Soft cotton clothes feel gentle on delicate skin. Mittens
            stop tiny nails from scratching cheeks. Changing mats and mosquito nets protect through
            humid Dhaka nights.
          </p>

          <h3 className="pt-2 text-lg font-extrabold text-zinc-900">
            Baby Clothes for Real Movement — Boy Products &amp; Girl Products
          </h3>
          <p>
            Breathable frocks, rompers, bodysuits, and two-piece sets handle long days. Flexible{" "}
            <Link href="/category/shop-boys" className="font-semibold text-[#7A1C3D] hover:underline">
              boy products
            </Link>{" "}
            support messy play while soft{" "}
            <Link
              href="/category/shop-girls"
              className="font-semibold text-[#7A1C3D] hover:underline"
            >
              girl products
            </Link>{" "}
            use gentle seams, alongside hoodies, sweaters, and season-friendly winter layers.
          </p>

          <h3 className="pt-2 text-lg font-extrabold text-zinc-900">
            Baby Skin Care Products, Feeding &amp; Nursing, Diapers &amp; Wipes
          </h3>
          <p>
            Browse mild tear-free shampoos and{" "}
            <Link
              href="/category/bath-skin-care"
              className="font-semibold text-[#7A1C3D] hover:underline"
            >
              baby skin care products
            </Link>
            , bottles, sterilizers, breast pumps,{" "}
            <Link
              href="/category/disposable-baby-diaper"
              className="font-semibold text-[#7A1C3D] hover:underline"
            >
              pant-style &amp; tape-style diapers
            </Link>{" "}
            (Newborn to XXXL), and sensitive unscented wipes.
          </p>

          <h3 className="pt-2 text-lg font-extrabold text-zinc-900">
            Nursery &amp; Sleep, Toys, Footwear, Accessories &amp; Moms’ Essentials
          </h3>
          <p>
            Find baby katha,{" "}
            <Link
              href="/category/bedding-pillow"
              className="font-semibold text-[#7A1C3D] hover:underline"
            >
              bedding pillows
            </Link>
            , mosquito net sets,{" "}
            <Link
              href="/category/toys-gifts"
              className="font-semibold text-[#7A1C3D] hover:underline"
            >
              toys for comfort
            </Link>
            , soft{" "}
            <Link href="/category/footwear" className="font-semibold text-[#7A1C3D] hover:underline">
              winter footwear
            </Link>
            ,{" "}
            <Link
              href="/category/accessories"
              className="font-semibold text-[#7A1C3D] hover:underline"
            >
              baby accessories
            </Link>
            , and breathable maternity &amp; nursing essentials for mothers.
          </p>

          <h3 className="pt-2 text-lg font-extrabold text-zinc-900">
            Why families trust this baby shop
          </h3>
          <ul className="list-disc space-y-1 pl-5">
            <li>Authentic baby products, never grey imports</li>
            <li>Easy exchange and return rules</li>
            <li>Friendly help for first-time parents</li>
            <li>Fast delivery across Bangladesh</li>
          </ul>

          <p>
            Whether families visit our{" "}
            <a
              href="https://www.google.com/maps/place/23%C2%B044'45.7%22N+90%C2%B020'57.2%22E/@23.746039,90.349212,1518m/data=!3m1!1e3!4m4!3m3!8m2!3d23.7460388!4d90.3492115?hl=en-GB&entry=ttu&g_ep=EgoyMDI2MTEyMy4wIKXMDSoASAFQAw%3D%3D"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#7A1C3D] hover:underline"
            >
              baby shop in Mohammadpur
            </a>{" "}
            (Modina Shopping Complex, Bosila City Developers) or order baby products online
            Bangladesh wide, their journey begins with trust.
          </p>

          {!storyExpanded && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white via-white/90 to-transparent" />
          )}
        </div>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => setStoryExpanded((v) => !v)}
            className="text-sm font-semibold text-rose-500 transition-colors hover:text-[#7A1C3D]"
          >
            {storyExpanded ? "Show less" : "Show more..."}
          </button>
        </div>
      </section>
    </div>
  );
}
