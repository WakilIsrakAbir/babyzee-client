import React, { Suspense } from "react";
import { ShopCatalog } from "../../../components/ShopCatalog";

async function CategoryContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ShopCatalog initialCategorySlug={slug} />;
}

export default function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <div className="mb-6 h-5 w-44 animate-pulse rounded bg-zinc-100" />
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="hidden space-y-3 lg:col-span-3 lg:block">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-zinc-100" />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:col-span-9 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-72 animate-pulse rounded-xl bg-zinc-100" />
              ))}
            </div>
          </div>
        </div>
      }
    >
      <CategoryContent params={params} />
    </Suspense>
  );
}
