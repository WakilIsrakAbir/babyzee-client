"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, SlidersHorizontal, X } from "lucide-react";
import { apiFetch, Category, Product } from "../lib/api";
import { ProductCard } from "./ProductCard";
import { SlideDrawer } from "./MotionBits";

interface Facets {
  categories: string[];
  brands: string[];
  colors: string[];
  sizes: string[];
  hasDeals: boolean;
  minPrice: number;
  maxPrice: number;
}

export function ShopCatalog({ initialCategorySlug = "" }: { initialCategorySlug?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [facets, setFacets] = useState<Facets>({
    categories: [],
    brands: [],
    colors: [],
    sizes: [],
    hasDeals: false,
    minPrice: 0,
    maxPrice: 0,
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    price: false,
    category: false,
    brand: false,
    color: false,
    size: false,
  });
  const topRef = useRef<HTMLDivElement | null>(null);

  function toggleSection(key: string) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const q = searchParams.get("q") || "";
  const category = initialCategorySlug || searchParams.get("category") || "";
  const brand = searchParams.get("brand") || "";
  const color = searchParams.get("color") || "";
  const size = searchParams.get("size") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const deal = searchParams.get("deal") || "";
  const sort = searchParams.get("sort") || "newest";
  const page = Number(searchParams.get("page") || 1);
  const limit = Number(searchParams.get("limit") || 12);
  const cacheRef = useRef<
    Map<string, { items: Product[]; total: number; totalPages: number; facets?: Facets }>
  >(new Map());

  useEffect(() => {
    apiFetch<Category[]>("/api/catalog/categories")
      .then((res) => setCategories(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (brand) params.set("brand", brand);
    if (color) params.set("color", color);
    if (size) params.set("size", size);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (deal) params.set("deal", deal);
    if (sort) params.set("sort", sort);
    params.set("page", String(page));
    params.set("limit", String(limit));

    const queryKey = params.toString();
    const cached = cacheRef.current.get(queryKey);
    if (cached) {
      setProducts(cached.items);
      setTotal(cached.total);
      setTotalPages(cached.totalPages);
      if (cached.facets) setFacets(cached.facets);
      setLoading(false);
    }

    let active = true;
    if (!cached) {
      queueMicrotask(() => {
        if (active) setLoading(true);
      });
    }
    apiFetch<Product[]>(`/api/catalog/products?${queryKey}`)
      .then((res) => {
        if (!active) return;
        const t = Number(res.meta?.total || 0);
        const tp = Number(res.meta?.totalPages || 1);
        const f = res.meta?.facets as Facets | undefined;
        cacheRef.current.set(queryKey, { items: res.data, total: t, totalPages: tp, facets: f });
        setProducts(res.data);
        setTotal(t);
        setTotalPages(tp);
        if (f) setFacets(f);

        // Prefetch next page silently for instant pagination
        if (page < tp) {
          const nextParams = new URLSearchParams(params.toString());
          nextParams.set("page", String(page + 1));
          const nextKey = nextParams.toString();
          if (!cacheRef.current.has(nextKey)) {
            apiFetch<Product[]>(`/api/catalog/products?${nextKey}`)
              .then((nRes) => {
                cacheRef.current.set(nextKey, {
                  items: nRes.data,
                  total: Number(nRes.meta?.total || t),
                  totalPages: Number(nRes.meta?.totalPages || tp),
                  facets: nRes.meta?.facets as Facets | undefined,
                });
              })
              .catch(() => {});
          }
        }
      })
      .catch(() => {
        if (active && !cached) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, category, brand, color, size, minPrice, maxPrice, deal, sort, page, limit]);

  function updateFilter(key: string, val: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (val) next.set(key, val);
    else next.delete(key);
    if (key !== "page") {
      next.set("page", "1");
    }
    const base = initialCategorySlug ? `/category/${initialCategorySlug}` : "/shop";
    router.push(`${base}?${next.toString()}`, { scroll: false });
    if (key === "page") {
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function clearAll() {
    router.push("/shop");
  }

  const activeCategoryObj = categories.find((c) => c.slug === category);
  const availableCatSet = new Set(facets.categories || []);
  const visibleCategories = categories.filter(
    (c) => availableCatSet.has(c._id) || c.slug === category
  );
  const hasPriceFacet = facets.maxPrice > 0 || Boolean(minPrice || maxPrice);
  const hasDealFacet = facets.hasDeals || deal === "true";

  const FilterPanel = (
    <div className="space-y-1 text-sm">
      <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
        <span className="font-bold text-zinc-900">Filters</span>
        <button
          type="button"
          onClick={clearAll}
          className="text-xs font-semibold text-[#7A1C3D] underline underline-offset-2"
        >
          Clear all
        </button>
      </div>

      {/* Price Range */}
      <div className="border-b border-zinc-200 py-3">
        <button
          type="button"
          onClick={() => toggleSection("price")}
          className="flex w-full items-center justify-between text-left font-bold text-zinc-800"
        >
          <span>Price range (৳)</span>
          <ChevronDown
            className={`h-4 w-4 text-zinc-500 transition-transform duration-150 ${
              openSections.price || minPrice || maxPrice ? "rotate-180" : ""
            }`}
          />
        </button>
        {(openSections.price || minPrice || maxPrice) && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <input
              type="number"
              placeholder={facets.minPrice ? `Min ${facets.minPrice}` : "Min"}
              defaultValue={minPrice}
              onBlur={(e) => updateFilter("minPrice", e.target.value)}
              className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs focus:border-[#7A1C3D] focus:outline-none"
            />
            <input
              type="number"
              placeholder={facets.maxPrice ? `Max ${facets.maxPrice}` : "Max"}
              defaultValue={maxPrice}
              onBlur={(e) => updateFilter("maxPrice", e.target.value)}
              className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs focus:border-[#7A1C3D] focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Category */}
      <div className="border-b border-zinc-200 py-3">
        <button
          type="button"
          onClick={() => toggleSection("category")}
          className="flex w-full items-center justify-between text-left font-bold text-zinc-800"
        >
          <span>Category</span>
          <ChevronDown
            className={`h-4 w-4 text-zinc-500 transition-transform duration-150 ${
              openSections.category ? "rotate-180" : ""
            }`}
          />
        </button>
        {openSections.category && (
          <div className="mt-2.5 max-h-52 space-y-1 overflow-y-auto pr-1">
            <Link
              href="/shop"
              className={`block rounded-md px-2 py-1 text-xs ${
                !category ? "bg-rose-50 font-bold text-[#7A1C3D]" : "text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              All Categories
            </Link>
            {(visibleCategories.length > 0 ? visibleCategories : categories).map((cat) => (
              <Link
                key={cat._id}
                href={`/category/${cat.slug}`}
                className={`block rounded-md px-2 py-1 text-xs ${
                  cat.parentId ? "pl-4" : "font-semibold"
                } ${
                  category === cat.slug
                    ? "bg-rose-50 font-bold text-[#7A1C3D]"
                    : "text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Brand */}
      <div className="border-b border-zinc-200 py-3">
        <button
          type="button"
          onClick={() => toggleSection("brand")}
          className="flex w-full items-center justify-between text-left font-bold text-zinc-800"
        >
          <span>Brand</span>
          <ChevronDown
            className={`h-4 w-4 text-zinc-500 transition-transform duration-150 ${
              openSections.brand || brand ? "rotate-180" : ""
            }`}
          />
        </button>
        {(openSections.brand || brand) && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {facets.brands.length === 0 ? (
              <span className="text-xs text-zinc-400">No brands</span>
            ) : (
              facets.brands.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => updateFilter("brand", brand === b ? "" : b)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    brand === b
                      ? "border-[#7A1C3D] bg-rose-50 text-[#7A1C3D]"
                      : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  {b}
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Color */}
      <div className="border-b border-zinc-200 py-3">
        <button
          type="button"
          onClick={() => toggleSection("color")}
          className="flex w-full items-center justify-between text-left font-bold text-zinc-800"
        >
          <span>Color</span>
          <ChevronDown
            className={`h-4 w-4 text-zinc-500 transition-transform duration-150 ${
              openSections.color || color ? "rotate-180" : ""
            }`}
          />
        </button>
        {(openSections.color || color) && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {facets.colors.length === 0 ? (
              <span className="text-xs text-zinc-400">No colors</span>
            ) : (
              facets.colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => updateFilter("color", color === c ? "" : c)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    color === c
                      ? "border-[#7A1C3D] bg-rose-50 text-[#7A1C3D]"
                      : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  {c}
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Size */}
      <div className="border-b border-zinc-200 py-3">
        <button
          type="button"
          onClick={() => toggleSection("size")}
          className="flex w-full items-center justify-between text-left font-bold text-zinc-800"
        >
          <span>Size</span>
          <ChevronDown
            className={`h-4 w-4 text-zinc-500 transition-transform duration-150 ${
              openSections.size || size ? "rotate-180" : ""
            }`}
          />
        </button>
        {(openSections.size || size) && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {facets.sizes.length === 0 ? (
              <span className="text-xs text-zinc-400">No sizes</span>
            ) : (
              facets.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => updateFilter("size", size === s ? "" : s)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    size === s
                      ? "border-[#7A1C3D] bg-rose-50 text-[#7A1C3D]"
                      : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                  }`}
                >
                  {s}
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Offers */}
      {hasDealFacet && (
        <div className="pt-3">
          <button
            type="button"
            onClick={() => updateFilter("deal", deal === "true" ? "" : "true")}
            className={`w-full rounded-lg border px-3 py-2 text-xs font-semibold ${
              deal === "true"
                ? "border-[#7A1C3D] bg-rose-50 text-[#7A1C3D]"
                : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            On Sale / Deals Only
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div ref={topRef} className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-0 pb-10 sm:px-6">
      {/* Sticky Breadcrumb */}
      <div className="sticky top-[64px] z-30 -mx-4 mb-4 border-b border-zinc-100 bg-white/95 px-4 py-2.5 text-xs text-zinc-500 backdrop-blur-xs sm:-mx-6 sm:px-6 lg:top-[105px]">
        <Link href="/" className="hover:text-[#7A1C3D]">
          Home
        </Link>{" "}
        / <span className="font-medium text-zinc-800">{activeCategoryObj?.name || "Shop"}</span>
      </div>

      {/* Header */}
      <div className="mb-6">
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-zinc-900 sm:text-3xl">
              {activeCategoryObj?.name || (deal === "true" ? "Hot Deals" : "Shop")}
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500">
              Showing {products.length} of {total} results
              {q ? ` for "${q}"` : ""}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-700 lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Filters</span>
            </button>

            <select
              value={sort}
              onChange={(e) => updateFilter("sort", e.target.value)}
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 focus:border-[#7A1C3D] focus:outline-none"
            >
              <option value="newest">Sort: Latest</option>
              <option value="best_selling">Sort: Best Selling</option>
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">{FilterPanel}</aside>

        <div className="lg:col-span-9">
          {loading && products.length === 0 ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="h-72 animate-pulse rounded-xl border border-zinc-200 bg-zinc-100"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/50 py-16 text-center">
              <p className="text-base font-bold text-zinc-800">No products match your filters.</p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-4 rounded-lg bg-[#7A1C3D] px-5 py-2 text-xs font-bold text-white"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div
                className={`grid grid-cols-2 gap-4 transition-opacity duration-200 sm:grid-cols-3 xl:grid-cols-4 ${
                  loading ? "pointer-events-none opacity-60" : "opacity-100"
                }`}
              >
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-5">
                <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-zinc-500">
                  <span>
                    Page {page} of {totalPages} ({total} products)
                  </span>
                  <label className="inline-flex items-center gap-1.5">
                    <span>Show:</span>
                    <select
                      value={limit}
                      onChange={(e) => updateFilter("limit", e.target.value)}
                      className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs font-bold text-zinc-700 focus:border-[#7A1C3D] focus:outline-none"
                    >
                      {[12, 24, 36, 48].map((n) => (
                        <option key={n} value={n}>
                          {n} / page
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => updateFilter("page", String(Math.max(1, page - 1)))}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-bold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                    <button
                      key={pg}
                      type="button"
                      onClick={() => updateFilter("page", String(pg))}
                      className={`h-9 min-w-9 rounded-lg border px-3 text-xs font-bold transition-colors ${
                        page === pg
                          ? "border-[#7A1C3D] bg-[#7A1C3D] text-white"
                          : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      {pg}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => updateFilter("page", String(Math.min(totalPages, page + 1)))}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-bold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <SlideDrawer open={mobileFilterOpen} onClose={() => setMobileFilterOpen(false)} side="left" widthClass="max-w-xs">
        <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3.5">
          <span className="font-bold text-zinc-900">Filter Products</span>
          <button type="button" onClick={() => setMobileFilterOpen(false)}>
            <X className="h-5 w-5 text-zinc-500" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{FilterPanel}</div>
      </SlideDrawer>
    </div>
  );
}
