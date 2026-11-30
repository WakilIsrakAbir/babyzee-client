"use client";

import React from "react";
import Link from "next/link";
import { Heart, MessageCircle, ShoppingBag } from "lucide-react";
import { Product } from "../lib/api";
import { formatBdt, getEffectiveVariantPrice, optimizeWebpUrl } from "../lib/format";
import { useStore } from "../lib/store";
import { SmoothScaleCard } from "./MotionBits";

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, toggleWishlist, isWishlisted, orderViaWhatsapp } = useStore();
  const variant = product.variants[0];
  const { effective, regular, isOnSale, discountPercent } = getEffectiveVariantPrice(variant);
  const saved = isWishlisted(product._id);
  const totalStock = product.variants.reduce((acc, v) => acc + v.stock, 0);
  const imgUrl = optimizeWebpUrl(product.images[0]?.url, 500);

  return (
    <SmoothScaleCard className="group flex h-full flex-col overflow-hidden rounded-xl border border-zinc-200/80 bg-white shadow-xs transition-shadow hover:shadow-md">
      {/* Top green Buy via WhatsApp strip inspired by babyzeebd.com */}
      <button
        type="button"
        onClick={() => orderViaWhatsapp(product, variant, 1)}
        className="flex w-full items-center justify-center gap-1.5 bg-emerald-500 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-600"
      >
        <MessageCircle className="h-3.5 w-3.5" />
        <span>Buy via WhatsApp</span>
      </button>

      {/* Product Image + Badges */}
      <div className="relative aspect-square w-full overflow-hidden bg-zinc-50">
        <Link href={`/product/${product.slug}`} className="block h-full w-full">
          <img
            src={imgUrl}
            alt={product.images[0]?.alt || product.title}
            loading="lazy"
            className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        {isOnSale && (
          <span className="absolute left-2.5 top-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#7A1C3D] text-[11px] font-bold text-white shadow-sm">
            {discountPercent > 0 ? `-${discountPercent}%` : "Sale!"}
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product._id)}
          aria-label="Toggle wishlist"
          className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border bg-white/90 shadow-xs backdrop-blur-xs transition-colors ${
            saved
              ? "border-rose-200 text-rose-600"
              : "border-zinc-200 text-zinc-500 hover:text-rose-600"
          }`}
        >
          <Heart className={`h-4 w-4 ${saved ? "fill-rose-500 text-rose-500" : ""}`} />
        </button>

        {totalStock <= 0 && (
          <span className="absolute bottom-2 left-2 rounded-md bg-zinc-900/80 px-2 py-0.5 text-[10px] font-semibold text-white">
            Out of Stock
          </span>
        )}
      </div>

      {/* Product Info */}
      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <Link
            href={`/product/${product.slug}`}
            className="line-clamp-2 text-sm font-medium leading-snug text-zinc-800 transition-colors hover:text-[#7A1C3D]"
          >
            {product.title}
          </Link>

          {/* Subtle color swatches */}
          {product.variants.some((v) => v.colorHex) && (
            <div className="mt-2 flex flex-wrap items-center gap-1">
              {product.variants.slice(0, 5).map((v) =>
                v.colorHex ? (
                  <span
                    key={v.sku}
                    title={v.color}
                    style={{ backgroundColor: v.colorHex }}
                    className="h-3 w-3 rounded-full border border-zinc-300"
                  />
                ) : null
              )}
            </div>
          )}
        </div>

        <div className="mt-3 flex items-end justify-between gap-2 border-t border-zinc-100 pt-2.5">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="text-base font-bold tabular-nums text-zinc-950">
              {formatBdt(effective)}
            </span>
            {isOnSale && (
              <span className="text-xs tabular-nums text-rose-400 line-through">
                {formatBdt(regular)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={totalStock <= 0}
            onClick={() => addToCart(product, variant, 1)}
            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-[#7A1C3D] transition-colors hover:bg-[#7A1C3D] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </SmoothScaleCard>
  );
}
