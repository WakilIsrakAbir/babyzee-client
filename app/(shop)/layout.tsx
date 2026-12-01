import React, { Suspense } from "react";
import { cacheLife } from "next/cache";
import { API_BASE, Category, SiteConfig } from "../lib/api";
import { StoreShell } from "../components/StoreShell";

async function loadShellData(): Promise<{ categories: Category[]; siteConfig?: SiteConfig }> {
  "use cache";
  cacheLife("minutes");
  try {
    const [catRes, cfgRes] = await Promise.all([
      fetch(`${API_BASE}/api/catalog/categories`),
      fetch(`${API_BASE}/api/catalog/site-config`),
    ]);
    const categories = catRes.ok ? (await catRes.json()).data || [] : [];
    const siteConfig = cfgRes.ok ? (await cfgRes.json()).data : undefined;
    return { categories, siteConfig };
  } catch {
    return { categories: [], siteConfig: undefined };
  }
}

async function ShellWithCategories({ children }: { children: React.ReactNode }) {
  const { categories, siteConfig } = await loadShellData();
  return (
    <StoreShell categories={categories} siteConfig={siteConfig}>
      {children}
    </StoreShell>
  );
}

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white">
          <div className="border-b border-zinc-200/80 bg-white px-4 py-3 sm:px-6">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
              <img src="/logo-babyzee.svg" alt="Babyzee BD" className="h-10 w-auto" />
              <div className="hidden h-10 flex-1 max-w-xl animate-pulse rounded-lg bg-zinc-100 md:block" />
              <div className="h-8 w-36 animate-pulse rounded-lg bg-zinc-100" />
            </div>
          </div>
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
            <div className="h-64 w-full animate-pulse rounded-xl bg-zinc-100 sm:h-80" />
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="aspect-[4/5] animate-pulse rounded-xl bg-zinc-100" />
              ))}
            </div>
          </div>
        </div>
      }
    >
      <ShellWithCategories>{children}</ShellWithCategories>
    </Suspense>
  );
}
