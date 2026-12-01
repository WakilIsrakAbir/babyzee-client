"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from "lucide-react";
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
  const topRef = useRef<HTMLDivElement | null>(null);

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
    params.set("limit", "12");

    let active = true;
    queueMicrotask(() => {
      if (active) setLoading(true);
    });
    apiFetch<Product[]>(`/api/catalog/products?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setProducts(res.data);
        setTotal(Number(res.meta?.total || 0));
        setTotalPages(Number(res.meta?.totalPages || 1));
        if (res.meta?.facets) setFacets(res.meta.facets as Facets);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, category, brand, color, size, minPrice, maxPrice, deal, sort, page]);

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
    <div className="space-y-5 text-sm">
      <div className="flex items-center justify-between border-b border-zinc-200 pb-2.5">
        <span className="font-bold text-zinc-900">Filters</span>
        <button
          type="button"
          onClick={clearAll}
          className="text-xs font-semibold text-[#7A1C3D] underline underline-offset-2"
        >
          Clear all
        </button>
      </div>

      {/* Price Range (only when priced products exist) */}
      {hasPriceFacet && (
        <div className="border-b border-zinc-100 pb-4">
          <h3 className="mb-2.5 font-bold text-zinc-800">Price range (৳)</h3>
          <div className="grid grid-cols-2 gap-2">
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
        </div>
      )}

      {/* Discount / Deals toggle (only when discounted products exist) */}
      {hasDealFacet && (
        <div className="border-b border-zinc-100 pb-4">
          <h3 className="mb-2.5 font-bold text-zinc-800">Offers</h3>
          <button
            type="button"
            onClick={() => updateFilter("deal", deal === "true" ? "" : "true")}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              deal === "true"
                ? "border-[#7A1C3D] bg-rose-50 text-[#7A1C3D]"
                : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            On Sale / Deals Only
          </button>
        </div>
      )}

      {/* Category Filter (only shows categories that currently have products) */}
      {visibleCategories.length > 0 && (
        <div className="border-b border-zinc-100 pb-4">
          <h3 className="mb-2.5 font-bold text-zinc-800">Category</h3>
          <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
            <Link
              href="/shop"
              className={`block rounded-md px-2 py-1 text-xs ${
                !category ? "bg-rose-50 font-bold text-[#7A1C3D]" : "text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              All Categories
            </Link>
            {visibleCategories.map((cat) => (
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
        </div>
      )}

      {/* Brand */}
      {facets.brands.length > 0 && (
        <div className="border-b border-zinc-100 pb-4">
          <h3 className="mb-2.5 font-bold text-zinc-800">Brand</h3>
          <div className="flex flex-wrap gap-1.5">
            {facets.brands.map((b) => (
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
            ))}
          </div>
        </div>
      )}

      {/* Color */}
      {facets.colors.length > 0 && (
        <div className="border-b border-zinc-100 pb-4">
          <h3 className="mb-2.5 font-bold text-zinc-800">Color</h3>
          <div className="flex flex-wrap gap-1.5">
            {facets.colors.map((c) => (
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
            ))}
          </div>
        </div>
      )}

      {/* Size */}
      {facets.sizes.length > 0 && (
        <div>
          <h3 className="mb-2.5 font-bold text-zinc-800">Size</h3>
          <div className="flex flex-wrap gap-1.5">
            {facets.sizes.map((s) => (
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
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div ref={topRef} className="mx-auto max-w-7xl scroll-mt-24 px-4 py-6 sm:px-6">
      {/* Breadcrumb & Header */}
      <div className="mb-6">
        <div className="text-xs text-zinc-500">
          <Link href="/" className="hover:text-[#7A1C3D]">
            Home
          </Link>{" "}
          / <span className="text-zinc-800">{activeCategoryObj?.name || "Shop"}</span>
        </div>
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
          {loading ? (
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
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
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
              )}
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
