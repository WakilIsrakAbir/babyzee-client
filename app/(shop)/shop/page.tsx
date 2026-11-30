import React, { Suspense } from "react";
import { ShopCatalog } from "../../components/ShopCatalog";

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-zinc-500">
          Loading catalog...
        </div>
      }
    >
      <ShopCatalog />
    </Suspense>
  );
}
