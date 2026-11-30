import React, { Suspense } from "react";
import { cacheLife } from "next/cache";
import { API_BASE, Category } from "../lib/api";
import { StoreShell } from "../components/StoreShell";

async function loadCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("minutes");
  try {
    const res = await fetch(`${API_BASE}/api/catalog/categories`);
    if (!res.ok) return [];
    const json = await res.json();
    return json.data || [];
  } catch {
    return [];
  }
}

async function ShellWithCategories({ children }: { children: React.ReactNode }) {
  const categories = await loadCategories();
  return <StoreShell categories={categories}>{children}</StoreShell>;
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
