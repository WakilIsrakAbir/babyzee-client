"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUp,
  ChevronDown,
  ChevronsRight,
  Heart,
  LayoutDashboard,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  User,
  X,
} from "lucide-react";
import { apiFetch, Category, Product, SiteConfig } from "../lib/api";
import { formatBdt, getEffectiveVariantPrice, optimizeWebpUrl } from "../lib/format";
import { useStore } from "../lib/store";
import { SlideDrawer } from "./MotionBits";

export function StoreShell({
  categories = [],
  siteConfig,
  children,
}: {
  categories?: Category[];
  siteConfig?: SiteConfig;
  children: React.ReactNode;
}) {
  const logoSrc = siteConfig?.media?.headerLogoUrl
    ? optimizeWebpUrl(siteConfig.media.headerLogoUrl, 320)
    : "/logo-babyzee.svg";
  const router = useRouter();
  const pathname = usePathname();
  const {
    user,
    authLoading,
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
  const [contactOpen, setContactOpen] = useState(false);

  const STORE_MAP_LINK =
    "https://www.google.com/maps/place/23%C2%B044'45.7%22N+90%C2%B020'57.2%22E/@23.746039,90.349212,1518m/data=!3m1!1e3!4m4!3m3!8m2!3d23.7460388!4d90.3492115?hl=en-GB&entry=ttu&g_ep=EgoyMDI2MTEyMy4wIKXMDSoASAFQAw%3D%3D";
  const WHATSAPP_NUM = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "8801719618153").replace(
    /\D/g,
    ""
  );

  const topCategories = useMemo(
    () => categories.filter((c) => !c.parentId).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const childrenByParent = useMemo(() => {
    const map = new Map<string, Category[]>();
    for (const c of categories) {
      if (c.parentId && (c.productCount ?? 1) > 0) {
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

  if (pathname === "/account") {
    return <div className="min-h-screen bg-zinc-50 text-zinc-900">{children}</div>;
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-900">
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
              <img src={logoSrc} alt="Babyzee BD" className="h-10 w-auto object-contain" />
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

        {/* Desktop Category Nav + Compact Anchored Submenu */}
        <nav className="relative hidden border-t border-zinc-100 bg-white lg:block">
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-7 px-6 py-2.5 text-sm font-semibold text-zinc-800">
            <Link
              href="/"
              onMouseEnter={() => setHoveredCatId(null)}
              className={`border-b-2 py-0.5 transition-colors hover:text-[#7A1C3D] ${
                pathname === "/"
                  ? "border-[#7A1C3D] font-bold text-[#7A1C3D]"
                  : "border-transparent"
              }`}
            >
              Home
            </Link>
            <Link
              href="/shop"
              onMouseEnter={() => setHoveredCatId(null)}
              className={`border-b-2 py-0.5 transition-colors hover:text-[#7A1C3D] ${
                pathname === "/shop"
                  ? "border-[#7A1C3D] font-bold text-[#7A1C3D]"
                  : "border-transparent"
              }`}
            >
              All Products
            </Link>
            {topCategories.map((cat) => {
              const subs = childrenByParent.get(cat._id) || [];
              const hasSub = subs.length > 0;
              const isOpen = hoveredCatId === cat._id && hasSub;
              const isActive =
                pathname === `/category/${cat.slug}` ||
                subs.some((s) => pathname === `/category/${s.slug}`);
              return (
                <div
                  key={cat._id}
                  onMouseEnter={() => setHoveredCatId(hasSub ? cat._id : null)}
                  onMouseLeave={() => setHoveredCatId(null)}
                  className="relative py-0.5"
                >
                  <Link
                    href={`/category/${cat.slug}`}
                    className={`inline-flex items-center gap-1 border-b-2 py-0.5 transition-colors hover:text-[#7A1C3D] ${
                      isActive
                        ? "border-[#7A1C3D] font-bold text-[#7A1C3D]"
                        : isOpen
                        ? "border-transparent text-[#7A1C3D]"
                        : "border-transparent"
                    }`}
                  >
                    <span>{cat.name}</span>
                    {hasSub && (
                      <ChevronDown
                        className={`h-3.5 w-3.5 opacity-60 transition-transform duration-150 ${
                          isOpen ? "rotate-180 opacity-100" : ""
                        }`}
                      />
                    )}
                  </Link>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.98 }}
                        transition={{ duration: 0.14 }}
                        className={`absolute left-1/2 top-full z-50 -translate-x-1/2 pt-2.5 ${
                          subs.length > 5 ? "w-[400px]" : "w-[250px]"
                        }`}
                      >
                        <div className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white p-3 shadow-xl">
                          <div className="mb-2 flex items-center justify-between gap-2 border-b border-zinc-100 pb-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {cat.imageUrl && (
                                <img
                                  src={optimizeWebpUrl(cat.imageUrl, 120)}
                                  alt={cat.name}
                                  className="h-7 w-7 shrink-0 rounded-md bg-zinc-50 object-contain"
                                />
                              )}
                              <span className="truncate text-xs font-extrabold text-zinc-900">
                                {cat.name}
                              </span>
                            </div>
                            <Link
                              href={`/category/${cat.slug}`}
                              onClick={() => setHoveredCatId(null)}
                              className="shrink-0 text-[11px] font-bold text-[#7A1C3D] hover:underline"
                            >
                              View all
                            </Link>
                          </div>

                          <div
                            className={`grid gap-1 ${
                              subs.length > 5 ? "grid-cols-2 gap-x-2" : "grid-cols-1"
                            }`}
                          >
                            {subs.map((sub) => (
                              <Link
                                key={sub._id}
                                href={`/category/${sub.slug}`}
                                onClick={() => setHoveredCatId(null)}
                                className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-zinc-600 transition-colors hover:bg-rose-50/70 hover:text-[#7A1C3D]"
                              >
                                <span className="truncate">{sub.name}</span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Editorial Storefront Footer (hidden on product/catalog pages) */}
      {!(
        pathname.startsWith("/shop") ||
        pathname.startsWith("/category") ||
        pathname.startsWith("/product")
      ) && (
        <footer className="mt-16 border-t border-zinc-200 bg-white pb-24 pt-12 lg:pb-10 print:hidden">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {/* Useful Links */}
          <div>
            <h3 className="font-mono text-xs font-bold tracking-[0.12em] text-zinc-900">
              Useful links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-zinc-600">
              {[
                { label: "Our Story", href: "/shop" },
                { label: "Our blog", href: "/shop?deal=true" },
                { label: "Contact", href: `https://wa.me/${WHATSAPP_NUM}`, external: true },
                { label: "Size Charts", href: "/product/cap-tawal-36-36" },
                { label: "Track Order", href: "/account" },
                { label: "Return & Cancellations", href: "/account" },
              ].map((item) => (
                <li key={item.label}>
                  {item.external ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 transition-colors hover:text-[#7A1C3D]"
                    >
                      <ChevronsRight className="h-3.5 w-3.5 text-zinc-800" />
                      <span>{item.label}</span>
                    </a>
                  ) : (
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-2 transition-colors hover:text-[#7A1C3D]"
                    >
                      <ChevronsRight className="h-3.5 w-3.5 text-zinc-800" />
                      <span>{item.label}</span>
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h3 className="font-mono text-xs font-bold tracking-[0.12em] text-zinc-900">
              Categories
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-zinc-600">
              {[
                { label: "Newborn Essentials", href: "/category/newborn-essentials" },
                { label: "Girls", href: "/category/boys-girls" },
                { label: "Boys", href: "/category/boys-girls" },
                { label: "Toys & Gifts", href: "/category/toys-gifts" },
                { label: "Moms", href: "/category/moms" },
              ].map((cat) => (
                <li key={cat.label}>
                  <Link
                    href={cat.href}
                    className="inline-flex items-center gap-2 transition-colors hover:text-[#7A1C3D]"
                  >
                    <ChevronsRight className="h-3.5 w-3.5 text-zinc-800" />
                    <span>{cat.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Us */}
          <div>
            <h3 className="font-mono text-xs font-bold tracking-[0.12em] text-zinc-900">
              Contact us
            </h3>
            <div className="mt-4 space-y-3.5 text-sm text-zinc-600">
              <a
                href={STORE_MAP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2.5 leading-relaxed transition-colors hover:text-[#7A1C3D]"
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-700" />
                <span>Modina Shopping Complex, Bosila City Developers, Mohammadpur</span>
              </a>

              <a
                href="tel:+8801719618153"
                className="flex items-center gap-2.5 transition-colors hover:text-[#7A1C3D]"
              >
                <Phone className="h-4 w-4 shrink-0 text-zinc-700" />
                <span>Phone: 01719-618153</span>
              </a>

              <a
                href="mailto:babyzeebd@gmail.com"
                className="flex items-center gap-2.5 transition-colors hover:text-[#7A1C3D]"
              >
                <Mail className="h-4 w-4 shrink-0 text-zinc-700" />
                <span>babyzeebd@gmail.com</span>
              </a>
            </div>
          </div>

          {/* Map Location & Follow us On */}
          <div>
            <h3 className="font-mono text-xs font-bold tracking-[0.12em] text-zinc-900">
              Map Location
            </h3>
            <div className="mt-4 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 shadow-2xs">
              <iframe
                title="Babyzee Store Location — Modina Shopping Complex, Bosila, Mohammadpur"
                src="https://maps.google.com/maps?q=23.7460388,90.3492115&z=16&output=embed"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-32 w-full border-0"
              />
            </div>
            <a
              href={STORE_MAP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 inline-block text-[11px] font-semibold text-sky-600 hover:underline"
            >
              Open exact pin in Google Maps →
            </a>

            <h4 className="mt-4 font-mono text-xs font-bold tracking-[0.12em] text-zinc-900">
              Follow us On
            </h4>
            <div className="mt-3 flex items-center gap-3">
              <a
                href="https://www.facebook.com/babyzeebd"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Babyzee Facebook"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-800 shadow-2xs transition-all hover:border-blue-500 hover:bg-blue-50 hover:text-blue-600"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                  <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/babyzeebd"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Babyzee Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-800 shadow-2xs transition-all hover:border-rose-500 hover:bg-rose-50 hover:text-rose-600"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                  <rect x="2" y="2" width="20" height="20" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="https://www.youtube.com/@babyzee-d2d"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Babyzee YouTube"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-800 shadow-2xs transition-all hover:border-red-600 hover:bg-red-50 hover:text-red-600"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                  <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.94C17.93 4.8 12 4.8 12 4.8s-5.93 0-7.64.45A2.75 2.75 0 0 0 2.42 7.19 28.6 28.6 0 0 0 2 12a28.6 28.6 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.94c1.71.45 7.64.45 7.64.45s5.93 0 7.64-.45a2.75 2.75 0 0 0 1.94-1.94A28.6 28.6 0 0 0 22 12a28.6 28.6 0 0 0-.42-4.81ZM10 15.2V8.8l5.6 3.2-5.6 3.2Z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-7xl flex-col items-center justify-between gap-3 border-t border-zinc-200 px-4 pt-6 text-xs text-zinc-500 sm:flex-row sm:px-6">
          <p>© 2026 Babyzee BD. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-2">
            {["Cash on Delivery", "bKash", "Nagad", "Card"].map((m) => (
              <span
                key={m}
                className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-semibold text-zinc-600"
              >
                {m}
              </span>
            ))}
          </div>
        </div>
      </footer>
      )}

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

      {/* Expandable Floating Contact Us Widget + Back to Top */}
      <div className="fixed bottom-16 right-4 z-40 flex flex-col items-end gap-2.5 lg:bottom-5 print:hidden">
        <AnimatePresence>
          {contactOpen && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.9 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col items-end gap-2.5"
            >
              <a
                href={`https://wa.me/${WHATSAPP_NUM}`}
                target="_blank"
                rel="noopener noreferrer"
                title="Order on WhatsApp"
                className="flex items-center gap-2 group"
              >
                <span className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 shadow-sm opacity-0 transition-opacity group-hover:opacity-100">
                  WhatsApp
                </span>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg transition-transform hover:scale-105">
                  <MessageCircle className="h-5 w-5" />
                </span>
              </a>

              <a
                href="https://www.facebook.com/babyzeebd"
                target="_blank"
                rel="noopener noreferrer"
                title="Message on Facebook"
                className="flex items-center gap-2 group"
              >
                <span className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 shadow-sm opacity-0 transition-opacity group-hover:opacity-100">
                  Facebook
                </span>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0084FF] text-white shadow-lg transition-transform hover:scale-105">
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                    <path d="M12 2C6.477 2 2 6.145 2 11.259c0 2.912 1.454 5.512 3.728 7.21V22l3.405-1.869c.909.252 1.872.387 2.867.387 5.523 0 10-4.145 10-9.259C22 6.145 17.523 2 12 2Zm.994 12.467-2.546-2.715-4.968 2.715 5.465-5.8 2.608 2.715 4.906-2.715-5.465 5.8Z" />
                  </svg>
                </span>
              </a>

              <a
                href="tel:+8801719618153"
                title="Call 01719-618153"
                className="flex items-center gap-2 group"
              >
                <span className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 shadow-sm opacity-0 transition-opacity group-hover:opacity-100">
                  01719-618153
                </span>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0EA5E9] text-white shadow-lg transition-transform hover:scale-105">
                  <Phone className="h-5 w-5" />
                </span>
              </a>

              <a
                href={STORE_MAP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                title="Shop Map Location"
                className="flex items-center gap-2 group"
              >
                <span className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 shadow-sm opacity-0 transition-opacity group-hover:opacity-100">
                  Store Map
                </span>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-600 text-white shadow-lg transition-transform hover:scale-105">
                  <MapPin className="h-5 w-5" />
                </span>
              </a>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center gap-2">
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

          {!contactOpen && (
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 shadow-md hover:bg-zinc-50"
            >
              Contact us
            </button>
          )}

          <button
            type="button"
            onClick={() => setContactOpen((v) => !v)}
            aria-label={contactOpen ? "Close contact menu" : "Open contact menu"}
            className={`flex h-11 w-11 items-center justify-center rounded-full text-white shadow-lg transition-all hover:scale-105 ${
              contactOpen ? "bg-[#9584DA]" : "bg-[#8B7AE8]"
            }`}
          >
            {contactOpen ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <SlideDrawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} side="left" widthClass="max-w-xs">
        <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3.5">
          <img src={logoSrc} alt="Babyzee" className="h-8 w-auto object-contain" />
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
