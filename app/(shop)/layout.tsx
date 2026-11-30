import React, { Suspense } from "react";
import { cacheLife } from "next/cache";
import { API_BASE, Category, SiteConfig } from "../lib/api";
import { StoreShell } from "../components/StoreShell";

async function loadShellData(): Promise<{ categories: Category[]; siteConfig?: SiteConfig }> {
  "use cache";
  cacheLife("seconds");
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
        <div className="min-h-screen bg-white p-6 text-center text-sm text-zinc-500">
          Loading Babyzee...
        </div>
      }
    >
      <ShellWithCategories>{children}</ShellWithCategories>
    </Suspense>
  );
}
