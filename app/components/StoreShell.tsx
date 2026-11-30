"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUp,
  ChevronDown,
  Heart,
  LayoutDashboard,
  Menu,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  User,
  X,
} from "lucide-react";
import { apiFetch, Category, Product } from "../lib/api";
import { formatBdt, getEffectiveVariantPrice, optimizeWebpUrl } from "../lib/format";
import { useStore } from "../lib/store";
import { SlideDrawer } from "./MotionBits";

export function StoreShell({
  categories = [],
  children,
}: {
  categories?: Category[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const {
    user,
    cart,
    cartCount,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    wishlistIds,
  } = useStore();

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hoveredCatId, setHoveredCatId] = useState<string | null>(null);
  const [showTopBtn, setShowTopBtn] = useState(false);

  const topCategories = useMemo(
    () => categories.filter((c) => !c.parentId).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const childrenByParent = useMemo(() => {
    const map = new Map<string, Category[]>();
    for (const c of categories) {
      if (c.parentId) {
        const list = map.get(c.parentId) || [];
        list.push(c);
        map.set(c.parentId, list);
      }
    }
    return map;
  }, [categories]);

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 380);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    const timer = setTimeout(async () => {
      try {
        const res = await apiFetch<Product[]>(
          `/api/catalog/products?q=${encodeURIComponent(trimmed)}&limit=6`
        );
        setSearchResults(res.data);
      } catch {
        setSearchResults([]);
      }
    }, 240);
    return () => clearTimeout(timer);
  }, [query]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSearchOpen(false);
    router.push(query.trim() ? `/shop?q=${encodeURIComponent(query.trim())}` : "/shop");
  }

  const activeMegaChildren = hoveredCatId ? childrenByParent.get(hoveredCatId) || [] : [];
  const activeMegaParent = topCategories.find((c) => c._id === hoveredCatId);

  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-900">
      {/* Top Announcement Strip */}
      <div className="bg-[#7A1C3D] px-4 py-1.5 text-center text-xs font-medium text-white">
        100% Authentic Baby Care Products • Fast Delivery All Over Bangladesh • Use code{" "}
        <span className="rounded bg-white/15 px-1.5 py-0.5 font-bold">WELCOME10</span>
      </div>

      {/* Main Sticky Header */}
      <header
        onMouseLeave={() => setHoveredCatId(null)}
        className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/95 backdrop-blur-md print:hidden"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Mobile Menu + Logo */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="rounded-lg border border-zinc-200 p-2 text-zinc-700 hover:bg-zinc-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <img src="/logo-babyzee.svg" alt="Babyzee BD" className="h-10 w-auto" />
            </Link>
          </div>

          {/* Search Input */}
          <div className="relative hidden flex-1 max-w-xl md:block">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={query}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuery(val);
                  if (val.trim().length < 2) setSearchResults([]);
                  setSearchOpen(true);
                }}
                placeholder="Search baby diapers, blankets, towels, SKU..."
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50/70 py-2.5 pl-10 pr-4 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#7A1C3D] focus:bg-white focus:outline-none"
              />
            </form>

            {searchOpen && searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl">
                {searchResults.map((p) => {
                  const { effective } = getEffectiveVariantPrice(p.variants[0]);
                  return (
                    <Link
                      key={p._id}
                      href={`/product/${p.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-3 border-b border-zinc-100 px-3.5 py-2.5 transition-colors last:border-0 hover:bg-rose-50/50"
                    >
                      <img
                        src={optimizeWebpUrl(p.images[0]?.url, 120)}
                        alt={p.title}
                        className="h-11 w-11 rounded-lg bg-zinc-50 object-contain"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-zinc-900">{p.title}</p>
                        <p className="text-xs font-bold text-[#7A1C3D]">{formatBdt(effective)}</p>
                      </div>
                    </Link>
                  );
                })}
                <button
                  type="button"
                  onClick={handleSearchSubmit}
                  className="block w-full bg-zinc-50 py-2 text-center text-xs font-semibold text-[#7A1C3D] hover:bg-rose-50"
                >
                  View all results for &ldquo;{query}&rdquo;
                </button>
              </div>
            )}
          </div>

          {/* Right Action Links */}
          <div className="flex items-center gap-2 sm:gap-4">
            {user?.role === "admin" && (
              <Link
                href="/admin/pos"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 border border-sky-200 hover:bg-sky-100"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Admin &amp; POS</span>
              </Link>
            )}

            <Link
              href="/account"
              className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-700 hover:bg-zinc-100"
            >
              <User className="h-4 w-4 text-zinc-600" />
              <span className="hidden lg:inline">{user ? user.name.split(" ")[0] : "Your Account"}</span>
            </Link>

            <Link
              href="/account?tab=wishlist"
              className="relative flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-700 hover:bg-zinc-100"
            >
              <Heart className="h-4 w-4 text-zinc-600" />
              <span className="hidden lg:inline">Wishlist</span>
              {wishlistIds.length > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-100 px-1 text-[10px] font-bold text-[#7A1C3D]">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open cart"
              className="relative flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-2 text-xs font-bold text-[#7A1C3D] hover:bg-rose-100"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">{formatBdt(cartSubtotal)}</span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#7A1C3D] px-1.5 text-[11px] font-bold text-white">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="px-4 pb-2.5 md:hidden">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search baby products..."
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-sm focus:border-[#7A1C3D] focus:bg-white focus:outline-none"
            />
          </form>
        </div>

        {/* Desktop Category Nav + Mega Menu */}
        <nav className="relative hidden border-t border-zinc-100 bg-white lg:block">
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-7 px-6 py-2.5 text-sm font-semibold text-zinc-800">
            <Link
              href="/"
              onMouseEnter={() => setHoveredCatId(null)}
              className="transition-colors hover:text-[#7A1C3D]"
            >
              Home
            </Link>
            <Link
              href="/shop"
              onMouseEnter={() => setHoveredCatId(null)}
              className="transition-colors hover:text-[#7A1C3D]"
            >
              All Products
            </Link>
            {topCategories.map((cat) => {
              const hasSub = (childrenByParent.get(cat._id) || []).length > 0;
              return (
                <div
                  key={cat._id}
                  onMouseEnter={() => setHoveredCatId(hasSub ? cat._id : null)}
                  className="py-0.5"
                >
                  <Link
                    href={`/category/${cat.slug}`}
                    className={`inline-flex items-center gap-1 transition-colors hover:text-[#7A1C3D] ${
                      hoveredCatId === cat._id ? "text-[#7A1C3D]" : ""
                    }`}
                  >
                    <span>{cat.name}</span>
                    {hasSub && <ChevronDown className="h-3.5 w-3.5 opacity-60" />}
                  </Link>
                </div>
              );
            })}
          </div>

          <AnimatePresence>
            {hoveredCatId && activeMegaChildren.length > 0 && activeMegaParent && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="absolute left-0 right-0 top-full z-50 border-t border-zinc-100 bg-white shadow-xl"
              >
                <div className="mx-auto grid max-w-7xl grid-cols-4 gap-6 px-8 py-7">
                  <div className="col-span-3 grid grid-cols-3 gap-x-6 gap-y-2.5">
                    <div className="col-span-3 mb-1 border-b border-zinc-100 pb-2 text-xs font-bold uppercase tracking-wider text-[#7A1C3D]">
                      {activeMegaParent.name}
                    </div>
                    {activeMegaChildren.map((sub) => (
                      <Link
                        key={sub._id}
                        href={`/category/${sub.slug}`}
                        onClick={() => setHoveredCatId(null)}
                        className="rounded-md py-1 text-sm text-zinc-600 transition-colors hover:text-[#7A1C3D]"
                      >
                        {sub.name}
                      </Link>
                    ))}
                  </div>
                  <div className="flex flex-col justify-between rounded-xl bg-[#FFF7F9] p-4 border border-rose-100">
                    <img
                      src="/demo/bedding-set.svg"
                      alt={activeMegaParent.name}
                      className="mx-auto h-36 w-full object-contain"
                    />
                    <Link
                      href={`/category/${activeMegaParent.slug}`}
                      onClick={() => setHoveredCatId(null)}
                      className="mt-3 text-center text-sm font-bold text-[#7A1C3D] underline underline-offset-4"
                    >
                      Shop {activeMegaParent.name} →
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Editorial Clean Footer */}
      <footer className="mt-16 border-t border-zinc-200 bg-zinc-50/80 pb-20 pt-12 lg:pb-10 print:hidden">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <img src="/logo-babyzee.svg" alt="Babyzee BD" className="h-10 w-auto" />
            <p className="mt-3 text-sm leading-relaxed text-zinc-600">
              100% authentic newborn essentials, soft care apparel, diapers, blankets, and safe toys
              for babies aged 0 to 5 years across Bangladesh.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900">Categories</h3>
            <ul className="mt-3 space-y-2 text-sm text-zinc-600">
              <li>
                <Link href="/shop" className="hover:text-[#7A1C3D]">
                  All Products
                </Link>
              </li>
              {topCategories.slice(0, 5).map((c) => (
                <li key={c._id}>
                  <Link href={`/category/${c.slug}`} className="hover:text-[#7A1C3D]">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900">
              Customer Care
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-zinc-600">
              <li>
                <Link href="/account" className="hover:text-[#7A1C3D]">
                  My Account &amp; Orders
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-[#7A1C3D]">
                  Checkout &amp; Delivery Info
                </Link>
              </li>
              <li>
                <Link href="/shop?deal=true" className="hover:text-[#7A1C3D]">
                  Hot Deals &amp; Combo Offers
                </Link>
              </li>
              <li>
                <Link href="/admin/pos" className="hover:text-[#7A1C3D]">
                  Staff / POS Portal
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900">
              Delivery &amp; Payments
            </h3>
            <p className="mt-3 text-sm text-zinc-600">
              Inside Dhaka: ৳70 (24–48h)
              <br />
              Outside Dhaka: ৳130 (2–4 days)
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {["Cash on Delivery", "bKash", "Nagad", "Card"].map((m) => (
                <span
                  key={m}
                  className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700"
                >
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-7xl flex-col items-center justify-between gap-2 border-t border-zinc-200 px-4 pt-6 text-xs text-zinc-500 sm:flex-row sm:px-6">
          <p>© 2026 Babyzee BD. All rights reserved.</p>
          <p>Authentic Baby Care • Dhaka, Bangladesh</p>
        </div>
      </footer>

      {/* Mobile Bottom Quick Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 border-t border-zinc-200 bg-white/95 py-2 text-[11px] font-medium text-zinc-600 backdrop-blur-md lg:hidden print:hidden">
        <Link href="/" className="flex flex-col items-center gap-0.5 hover:text-[#7A1C3D]">
          <ShoppingBag className="h-4 w-4" />
          <span>Home</span>
        </Link>
        <Link href="/shop" className="flex flex-col items-center gap-0.5 hover:text-[#7A1C3D]">
          <Search className="h-4 w-4" />
          <span>Shop</span>
        </Link>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="flex flex-col items-center gap-0.5 text-[#7A1C3D]"
        >
          <ShoppingBag className="h-4 w-4" />
          <span>Cart ({cartCount})</span>
        </button>
        <Link href="/account" className="flex flex-col items-center gap-0.5 hover:text-[#7A1C3D]">
          <User className="h-4 w-4" />
          <span>Account</span>
        </Link>
      </div>

      {/* Floating WhatsApp Contact + Back to top */}
      <div className="fixed bottom-16 right-4 z-40 flex items-center gap-2 lg:bottom-5 print:hidden">
        {showTopBtn && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Scroll to top"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-700 shadow-md hover:bg-zinc-50"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}
        <a
          href={`https://wa.me/${(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "8801700000000").replace(/\D/g, "")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg transition-transform hover:scale-105 hover:bg-emerald-600"
        >
          <MessageCircle className="h-4 w-4" />
          <span className="hidden sm:inline">Contact us</span>
        </a>
      </div>

      {/* Mobile Navigation Drawer */}
      <SlideDrawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} side="left" widthClass="max-w-xs">
        <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3.5">
          <img src="/logo-babyzee.svg" alt="Babyzee" className="h-8 w-auto" />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="space-y-1">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-semibold text-zinc-900 hover:bg-rose-50"
            >
              Home
            </Link>
            <Link
              href="/shop"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-semibold text-zinc-900 hover:bg-rose-50"
            >
              All Products
            </Link>
            {user?.role === "admin" && (
              <Link
                href="/admin/pos"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg bg-sky-50 px-3 py-2 text-sm font-bold text-sky-700"
              >
                Admin &amp; POS Terminal
              </Link>
            )}
          </div>

          {topCategories.map((cat) => {
            const subs = childrenByParent.get(cat._id) || [];
            return (
              <div key={cat._id} className="border-t border-zinc-100 pt-3">
                <Link
                  href={`/category/${cat.slug}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-sm font-bold text-[#7A1C3D]"
                >
                  {cat.name}
                </Link>
                {subs.length > 0 && (
                  <div className="mt-1.5 space-y-1 pl-3">
                    {subs.map((sub) => (
                      <Link
                        key={sub._id}
                        href={`/category/${sub.slug}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="block py-1 text-xs text-zinc-600 hover:text-zinc-900"
                      >
                        {sub.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </SlideDrawer>

      {/* Slide-Over Cart Drawer */}
      <SlideDrawer open={cartOpen} onClose={() => setCartOpen(false)} side="right" widthClass="max-w-md">
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#7A1C3D]" />
            <h2 className="text-base font-bold text-zinc-900">Your Cart ({cartCount})</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {cart.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-zinc-300" />
              <p className="mt-3 text-sm font-medium text-zinc-600">Your shopping cart is empty.</p>
              <Link
                href="/shop"
                onClick={() => setCartOpen(false)}
                className="mt-4 rounded-lg bg-[#7A1C3D] px-4 py-2 text-xs font-bold text-white"
              >
                Browse Products
              </Link>
            </div>
          ) : (
            <div className="space-y-3.5">
              {cart.map((item) => (
                <div
                  key={item.sku}
                  className="flex gap-3 rounded-xl border border-zinc-200/80 p-3"
                >
                  <img
                    src={optimizeWebpUrl(item.imageUrl, 160)}
                    alt={item.title}
                    className="h-16 w-16 shrink-0 rounded-lg bg-zinc-50 object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/product/${item.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="line-clamp-1 text-sm font-semibold text-zinc-900 hover:text-[#7A1C3D]"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-zinc-500">
                      {[item.color, item.size].filter(Boolean).join(" • ") || item.sku}
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-zinc-200">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.sku, item.qty - 1)}
                          className="p-1 text-zinc-600 hover:bg-zinc-50"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold tabular-nums">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.sku, item.qty + 1)}
                          className="p-1 text-zinc-600 hover:bg-zinc-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold tabular-nums text-zinc-950">
                          {formatBdt(item.unitPrice * item.qty)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.sku)}
                          className="text-zinc-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-zinc-200 bg-zinc-50/70 p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-zinc-600">Subtotal</span>
              <span className="text-lg font-extrabold tabular-nums text-zinc-950">
                {formatBdt(cartSubtotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-500">Delivery fee calculated at checkout.</p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                href="/shop"
                onClick={() => setCartOpen(false)}
                className="rounded-xl border border-zinc-300 bg-white py-2.5 text-center text-xs font-bold text-zinc-700 hover:bg-zinc-50"
              >
                Continue Shopping
              </Link>
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="rounded-xl bg-[#7A1C3D] py-2.5 text-center text-xs font-bold text-white shadow-sm hover:bg-[#61142F]"
              >
                Checkout Now
              </Link>
            </div>
          </div>
        )}
      </SlideDrawer>
    </div>
  );
}
