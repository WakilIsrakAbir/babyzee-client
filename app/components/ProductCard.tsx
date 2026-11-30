"use client";

import React from "react";
import Link from "next/link";
import { Heart, MessageCircle } from "lucide-react";
import { Product } from "../lib/api";
import { getEffectiveVariantPrice, optimizeWebpUrl } from "../lib/format";
import { useStore } from "../lib/store";
import { SmoothScaleCard } from "./MotionBits";

function formatCardTaka(amount: number) {
  return `${Number(amount || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}৳`;
}

export function ProductCard({
  product,
  showSoldCount = false,
}: {
  product: Product;
  showSoldCount?: boolean;
}) {
  const { addToCart, toggleWishlist, isWishlisted, orderViaWhatsapp } = useStore();
  const variant = product.variants[0];
  const { effective, regular, isOnSale } = getEffectiveVariantPrice(variant);
  const saved = isWishlisted(product._id);
  const totalStock = product.variants.reduce((acc, v) => acc + v.stock, 0);
  const hasMultipleVariants = product.variants.length > 1;
  const imgUrl = optimizeWebpUrl(product.images[0]?.url, 500);

  return (
    <SmoothScaleCard className="group flex h-full flex-col overflow-hidden rounded-lg border border-zinc-200/80 bg-white transition-shadow hover:shadow-md">
      {/* Top green Buy via WhatsApp strip — identical across storefront */}
      <button
        type="button"
        onClick={() => orderViaWhatsapp(product, variant, 1)}
        className="flex w-full items-center justify-center gap-1.5 bg-[#25D366] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1EB958]"
      >
        <MessageCircle className="h-3.5 w-3.5" />
        <span>Buy via WhatsApp</span>
      </button>

      {/* 4:5 Portrait/Full-Bleed Image + Sale Circle + Hover Select Options / Add to Cart */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-zinc-50">
        <Link href={`/product/${product.slug}`} className="block h-full w-full">
          <img
            src={imgUrl}
            alt={product.images[0]?.alt || product.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        {isOnSale && (
          <span className="absolute left-2.5 top-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-[#7A1C3D] text-xs font-bold text-white shadow-sm">
            Sale!
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product._id)}
          aria-label="Toggle wishlist"
          className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border bg-white/90 shadow-xs transition-all ${
            saved
              ? "border-rose-200 text-rose-600 opacity-100"
              : "border-zinc-200 text-zinc-500 opacity-85 hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100"
          }`}
        >
          <Heart className={`h-4 w-4 ${saved ? "fill-rose-500 text-rose-500" : ""}`} />
        </button>

        {totalStock <= 0 ? (
          <span className="absolute inset-x-3 bottom-2.5 rounded bg-zinc-900/85 py-1.5 text-center text-xs font-bold text-white">
            Out of Stock
          </span>
        ) : hasMultipleVariants ? (
          <Link
            href={`/product/${product.slug}`}
            className="absolute inset-x-3 bottom-2.5 rounded bg-[#7A1C3D] py-2 text-center text-xs font-bold text-white shadow-md transition-all hover:bg-[#5E142E] sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
          >
            Select options
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => addToCart(product, variant, 1)}
            className="absolute inset-x-3 bottom-2.5 rounded bg-[#7A1C3D] py-2 text-center text-xs font-bold text-white shadow-md transition-all hover:bg-[#5E142E] sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
          >
            Add to cart
          </button>
        )}
      </div>

      {/* Clean Product Details matching babyzeebd.com */}
      <div className="flex flex-1 flex-col justify-between p-3.5">
        <Link
          href={`/product/${product.slug}`}
          className="line-clamp-2 text-[13px] font-medium leading-snug text-zinc-800 transition-colors hover:text-[#7A1C3D]"
        >
          {product.title}
        </Link>

        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-[15px] font-extrabold tabular-nums text-zinc-950">
              {formatCardTaka(effective)}
            </span>
            {isOnSale && (
              <span className="text-xs tabular-nums text-rose-400 line-through">
                {formatCardTaka(regular)}
              </span>
            )}
          </div>
          {showSoldCount && (product.soldCount || 0) > 0 && (
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
              {product.soldCount} sold
            </span>
          )}
        </div>
      </div>
    </SmoothScaleCard>
  );
}
