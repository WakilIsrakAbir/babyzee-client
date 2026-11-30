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
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-zinc-500">
          Loading category...
        </div>
      }
    >
      <CategoryContent params={params} />
    </Suspense>
  );
}
