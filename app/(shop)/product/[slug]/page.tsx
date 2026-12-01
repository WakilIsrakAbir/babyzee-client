"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Modal } from "@heroui/react";
import {
  ChevronDown,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Ruler,
  Share2,
  ShoppingBag,
} from "lucide-react";
import { apiFetch, Category, Product, ProductVariant } from "../../../lib/api";
import { formatBdt, getEffectiveVariantPrice, optimizeWebpUrl } from "../../../lib/format";
import { useStore } from "../../../lib/store";
import { ProductCard } from "../../../components/ProductCard";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;

  const { addToCart, toggleWishlist, isWishlisted, orderViaWhatsapp, notify } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [activeImage, setActiveImage] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<"details" | "shipping" | null>("details");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [loadedSlug, setLoadedSlug] = useState<string>("");
  const loading = Boolean(slug) && loadedSlug !== slug;

  useEffect(() => {
    if (!slug) return;
    let active = true;
    apiFetch<{ product: Product; related: Product[] }>(`/api/catalog/products/${slug}`)
      .then((res) => {
        if (!active) return;
        setProduct(res.data.product);
        setRelated(res.data.related);
        setSelectedVariant(res.data.product.variants[0] || null);
        setActiveImage(res.data.product.images[0]?.url || "/demo/cap-towel.svg");
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoadedSlug(slug);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-2xl bg-zinc-100 lg:col-span-6" />
          <div className="h-96 animate-pulse rounded-2xl bg-zinc-100 lg:col-span-6" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-zinc-900">Product not found</h1>
        <Link
          href="/shop"
          className="mt-4 inline-block rounded-lg bg-[#7A1C3D] px-5 py-2.5 text-sm font-bold text-white"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const variant = selectedVariant || product.variants[0];
  const { effective, regular, isOnSale, discountPercent } = getEffectiveVariantPrice(variant);
  const saved = isWishlisted(product._id);
  const catObj = typeof product.categoryId === "object" ? (product.categoryId as Category) : null;
  const subObj =
    product.subCategoryId && typeof product.subCategoryId === "object"
      ? (product.subCategoryId as Category)
      : null;

  const uniqueColors = Array.from(
    new Map(
      product.variants
        .filter((v) => v.color)
        .map((v) => [v.color!, { color: v.color!, colorHex: v.colorHex || "#E5E7EB" }])
    ).values()
  );

  const uniqueSizes = Array.from(
    new Set(product.variants.map((v) => v.size).filter(Boolean) as string[])
  );

  function selectColor(colorName: string) {
    if (!product) return;
    const match =
      product.variants.find((v) => v.color === colorName && v.size === variant?.size) ||
      product.variants.find((v) => v.color === colorName);
    if (match) setSelectedVariant(match);
    const colorImg = product.images.find(
      (img) => img.color?.toLowerCase() === colorName.toLowerCase()
    );
    if (colorImg) setActiveImage(colorImg.url);
  }

  function selectSize(sizeName: string) {
    if (!product) return;
    const match =
      product.variants.find((v) => v.size === sizeName && v.color === variant?.color) ||
      product.variants.find((v) => v.size === sizeName);
    if (match) setSelectedVariant(match);
  }

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify("Product link copied!", "success");
    } catch {
      notify("Copy link from address bar", "info");
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-0 pb-10 sm:px-6">
      {/* Sticky Breadcrumb */}
      <nav className="sticky top-[64px] z-30 -mx-4 mb-6 flex flex-wrap items-center gap-1.5 border-b border-zinc-100 bg-white/95 px-4 py-2.5 text-xs text-zinc-500 backdrop-blur-xs sm:-mx-6 sm:px-6 lg:top-[105px]">
        <Link href="/" className="hover:text-[#7A1C3D]">
          Home
        </Link>
        <span>/</span>
        {catObj && (
          <>
            <Link href={`/category/${catObj.slug}`} className="hover:text-[#7A1C3D]">
              {catObj.name}
            </Link>
            <span>/</span>
          </>
        )}
        {subObj && (
          <>
            <Link href={`/category/${subObj.slug}`} className="hover:text-[#7A1C3D]">
              {subObj.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="font-medium text-zinc-800">{product.title}</span>
      </nav>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left Gallery: Vertical Thumbnails + Fixed-Size Main .webp Image */}
        <div className="lg:col-span-6 lg:sticky lg:top-40 flex flex-col-reverse gap-3 sm:flex-row">
          <div className="flex gap-2 overflow-x-auto sm:flex-col sm:w-20">
            {(product.images.length > 0
              ? product.images
              : [{ publicId: "fallback", url: "/demo/cap-towel.svg", alt: product.title }]
            ).map((img, i) => (
              <button
                key={`${img.publicId}-${i}`}
                type="button"
                onClick={() => setActiveImage(img.url)}
                className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border bg-zinc-50 ${
                  activeImage === img.url ? "border-[#7A1C3D] ring-1 ring-[#7A1C3D]" : "border-zinc-200"
                }`}
              >
                <img
                  src={optimizeWebpUrl(img.url, 200)}
                  alt={img.alt || product.title}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>

          <div className="relative h-[380px] flex-1 overflow-hidden rounded-2xl border border-zinc-200/80 bg-zinc-50 sm:h-[460px]">
            <img
              src={optimizeWebpUrl(activeImage, 1000)}
              alt={product.title}
              className="h-full w-full object-cover"
            />
            {isOnSale && (
              <span className="absolute left-4 top-4 rounded-full bg-[#7A1C3D] px-3 py-1 text-xs font-bold text-white">
                {discountPercent}% OFF
              </span>
            )}
          </div>
        </div>

        {/* Right Details */}
        <div className="lg:col-span-6 space-y-5">
          {product.brand && (
            <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">
              {product.brand}
            </p>
          )}

          <div>
            <h1 className="text-2xl font-extrabold text-zinc-900 sm:text-3xl">{product.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
              <span>
                SKU: <strong className="font-mono text-zinc-800">{variant?.sku}</strong>
              </span>
              {variant?.barcode && (
                <span>
                  Barcode: <strong className="font-mono text-zinc-800">{variant.barcode}</strong>
                </span>
              )}
              <span
                className={`rounded-full px-2 py-0.5 font-semibold ${
                  (variant?.stock || 0) > 0
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {(variant?.stock || 0) > 0 ? `In Stock (${variant.stock})` : "Out of Stock"}
              </span>
            </div>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-extrabold tabular-nums text-[#B91C1C]">
              {formatBdt(effective)}
            </span>
            {isOnSale && (
              <span className="text-lg tabular-nums text-zinc-400 line-through">
                {formatBdt(regular)}
              </span>
            )}
          </div>

          {/* Size Guide Trigger */}
          <button
            type="button"
            onClick={() => setSizeGuideOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-700 underline underline-offset-4 hover:text-[#7A1C3D]"
          >
            <Ruler className="h-4 w-4" />
            <span>Size Guide</span>
          </button>

          {/* Color Swatches */}
          {uniqueColors.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-bold text-zinc-700">
                Color: <span className="font-normal text-zinc-500">{variant?.color}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {uniqueColors.map((c) => (
                  <button
                    key={c.color}
                    type="button"
                    onClick={() => selectColor(c.color)}
                    title={c.color}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                      variant?.color === c.color
                        ? "border-[#7A1C3D] bg-rose-50/70 text-[#7A1C3D]"
                        : "border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                    }`}
                  >
                    <span
                      style={{ backgroundColor: c.colorHex }}
                      className="h-4 w-4 rounded-sm border border-zinc-300"
                    />
                    <span>{c.color}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Size Selector */}
          {uniqueSizes.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-bold text-zinc-700">
                Size: <span className="font-normal text-zinc-500">{variant?.size}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {uniqueSizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => selectSize(s)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      variant?.size === s
                        ? "border-[#7A1C3D] bg-[#7A1C3D] text-white"
                        : "border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity + Add to Cart + Wishlist */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="inline-flex h-11 items-center rounded-lg border border-zinc-300">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3 text-zinc-600 hover:text-zinc-900"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(variant?.stock || 99, q + 1))}
                className="px-3 text-zinc-600 hover:text-zinc-900"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={(variant?.stock || 0) <= 0}
              onClick={() => addToCart(product, variant, qty)}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#9F6B7A] px-6 text-sm font-bold text-white transition-colors hover:bg-[#7A1C3D] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Add to cart</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product._id)}
              aria-label="Save to wishlist"
              className={`flex h-11 w-12 items-center justify-center rounded-lg border ${
                saved
                  ? "border-rose-300 bg-rose-50 text-rose-600"
                  : "border-zinc-300 text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              <Heart className={`h-5 w-5 ${saved ? "fill-rose-500 text-rose-500" : ""}`} />
            </button>
          </div>

          {/* Full-width WhatsApp Order Button */}
          <button
            type="button"
            onClick={() => orderViaWhatsapp(product, variant, qty)}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-600"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Order on Whatsapp</span>
          </button>

          {/* Details & Shipping Accordions */}
          <div className="divide-y divide-zinc-200 border-y border-zinc-200">
            <div>
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === "details" ? null : "details")}
                className="flex w-full items-center justify-between py-3.5 text-sm font-bold text-zinc-800"
              >
                <span>Details</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    openAccordion === "details" ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openAccordion === "details" && (
                <p className="pb-4 text-sm leading-relaxed text-zinc-600">
                  {product.description || "Soft, safe, authentic baby product from Babyzee BD."}
                </p>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === "shipping" ? null : "shipping")}
                className="flex w-full items-center justify-between py-3.5 text-sm font-bold text-zinc-800"
              >
                <span>Shipping &amp; Returns</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    openAccordion === "shipping" ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openAccordion === "shipping" && (
                <p className="pb-4 text-sm leading-relaxed text-zinc-600">
                  {product.shippingInfo}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Share product link</span>
          </button>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-14 border-t border-zinc-200 pt-10">
          <h2 className="mb-5 text-xl font-extrabold text-zinc-900">Related Baby Essentials</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* HeroUI Size Guide Modal */}
      <Modal.Backdrop isOpen={sizeGuideOpen} onOpenChange={setSizeGuideOpen}>
        <Modal.Container>
          <Modal.Dialog className="max-w-lg rounded-2xl bg-white p-6">
            <Modal.Header>
              <Modal.Heading className="text-lg font-extrabold text-zinc-900">
                Babyzee Age &amp; Size Guide
              </Modal.Heading>
              <Modal.CloseTrigger />
            </Modal.Header>
            <Modal.Body>
              <table className="mt-2 w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 text-zinc-500">
                    <th className="py-2">Age Group</th>
                    <th className="py-2">Weight</th>
                    <th className="py-2">Length / Towel Size</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-zinc-800">
                  <tr>
                    <td className="py-2 font-semibold">Newborn (0–3M)</td>
                    <td className="py-2">2.5 – 5 kg</td>
                    <td className="py-2">50 – 62 cm / 30&quot;×30&quot;</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-semibold">3–6 Months</td>
                    <td className="py-2">5 – 7.5 kg</td>
                    <td className="py-2">62 – 68 cm / 36&quot;×36&quot;</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-semibold">6–12 Months</td>
                    <td className="py-2">7.5 – 10 kg</td>
                    <td className="py-2">68 – 80 cm / 36&quot;×36&quot;</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-semibold">1–5 Years</td>
                    <td className="py-2">10 – 18 kg</td>
                    <td className="py-2">80 – 110 cm</td>
                  </tr>
                </tbody>
              </table>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </div>
  );
}
