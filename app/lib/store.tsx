"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiFetch, Product, ProductVariant, setAuthToken, UserProfile } from "./api";
import { buildWhatsappDirectLink, getEffectiveVariantPrice } from "./format";

export interface CartItem {
  productId: string;
  slug: string;
  title: string;
  imageUrl: string;
  sku: string;
  color?: string;
  size?: string;
  unitPrice: number;
  regularPrice: number;
  stock: number;
  qty: number;
}

export interface ToastItem {
  id: number;
  message: string;
  tone: "success" | "error" | "info";
}

interface StoreContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  refreshUser: (directUser?: UserProfile) => Promise<void>;
  logout: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product, variant?: ProductVariant, qty?: number) => void;
  updateCartQty: (sku: string, qty: number) => void;
  removeFromCart: (sku: string) => void;
  clearCart: () => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
  orderViaWhatsapp: (product: Product, variant?: ProductVariant, qty?: number) => Promise<void>;
  toasts: ToastItem[];
  notify: (message: string, tone?: ToastItem["tone"]) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const CART_KEY = "babyzee_cart_v1";
const WISH_KEY = "babyzee_wish_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [storageReady, setStorageReady] = useState(false);

  const notify = useCallback((message: string, tone: ToastItem["tone"] = "info") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const refreshUser = useCallback(async (directUser?: UserProfile) => {
    if (directUser) {
      setUser(directUser);
      const directWish = (directUser.wishlist || []).map((w) =>
        typeof w === "string" ? w : w._id
      );
      setWishlistIds(directWish);
      setAuthLoading(false);
      return;
    }
    try {
      const res = await apiFetch<UserProfile>("/api/auth/me");
      setUser(res.data);
      const serverWish = (res.data.wishlist || []).map((w) =>
        typeof w === "string" ? w : w._id
      );
      setWishlistIds(serverWish);
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const rawCart = localStorage.getItem(CART_KEY);
        if (rawCart) setCart(JSON.parse(rawCart));
        const rawWish = localStorage.getItem(WISH_KEY);
        if (rawWish) setWishlistIds(JSON.parse(rawWish));
      } catch {
        // ignore corrupted storage
      } finally {
        setStorageReady(true);
      }
      refreshUser();
    });
  }, [refreshUser]);

  useEffect(() => {
    if (!storageReady) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota errors
    }
  }, [cart, storageReady]);

  useEffect(() => {
    if (!storageReady) return;
    try {
      localStorage.setItem(WISH_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore quota errors
    }
  }, [wishlistIds, storageReady]);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    notify("Signed out successfully", "info");
  }, [notify]);

  const addToCart = useCallback(
    (product: Product, chosenVariant?: ProductVariant, qty = 1) => {
      const variant = chosenVariant || product.variants[0];
      if (!variant) return;
      if (variant.stock <= 0) {
        notify("Sorry, this variant is currently out of stock.", "error");
        return;
      }
      const { effective, regular } = getEffectiveVariantPrice(variant);
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.sku === variant.sku);
        if (idx >= 0) {
          const next = [...prev];
          const newQty = Math.min(variant.stock, next[idx].qty + qty);
          next[idx] = { ...next[idx], qty: newQty, unitPrice: effective, regularPrice: regular };
          return next;
        }
        return [
          ...prev,
          {
            productId: product._id,
            slug: product.slug,
            title: product.title,
            imageUrl: product.images[0]?.url || "/demo/cap-towel.svg",
            sku: variant.sku,
            color: variant.color,
            size: variant.size,
            unitPrice: effective,
            regularPrice: regular,
            stock: variant.stock,
            qty: Math.min(variant.stock, qty),
          },
        ];
      });
      setCartOpen(true);
      notify(`Added "${product.title}" to cart`, "success");
    },
    [notify]
  );

  const updateCartQty = useCallback((sku: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.sku !== sku));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.sku === sku ? { ...i, qty: Math.min(i.stock || 99, qty) } : i))
    );
  }, []);

  const removeFromCart = useCallback((sku: string) => {
    setCart((prev) => prev.filter((i) => i.sku !== sku));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlistIds.includes(productId);
      setWishlistIds((prev) =>
        exists ? prev.filter((id) => id !== productId) : [...prev, productId]
      );
      if (user) {
        try {
          await apiFetch(`/api/auth/wishlist/${productId}`, { method: "POST" });
        } catch {
          // revert silently if network fails
        }
      }
      notify(exists ? "Removed from wishlist" : "Saved to wishlist", "info");
    },
    [wishlistIds, user, notify]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const orderViaWhatsapp = useCallback(
    async (product: Product, chosenVariant?: ProductVariant, qty = 1) => {
      const variant = chosenVariant || product.variants[0];
      const { effective } = getEffectiveVariantPrice(variant);
      const variantLabel = [variant?.color, variant?.size].filter(Boolean).join(" / ");
      const fallbackUrl = buildWhatsappDirectLink({
        title: product.title,
        slug: product.slug,
        price: effective * qty,
        variantLabel,
        qty,
      });

      const win = window.open("", "_blank");
      try {
        const res = await apiFetch<{ whatsappUrl: string }>("/api/orders/whatsapp-intent", {
          method: "POST",
          body: JSON.stringify({
            productId: product._id,
            sku: variant?.sku,
            qty,
            sourcePage: window.location.pathname,
          }),
        });
        if (win) win.location.href = res.data.whatsappUrl;
        else window.location.href = res.data.whatsappUrl;
      } catch {
        if (win) win.location.href = fallbackUrl;
        else window.location.href = fallbackUrl;
      }
    },
    []
  );

  const cartCount = useMemo(() => cart.reduce((acc, i) => acc + i.qty, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((acc, i) => acc + i.unitPrice * i.qty, 0),
    [cart]
  );

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        refreshUser,
        logout,
        cart,
        cartCount,
        cartSubtotal,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        wishlistIds,
        toggleWishlist,
        isWishlisted,
        orderViaWhatsapp,
        toasts,
        notify,
      }}
    >
      {children}
      {/* Floating inline Tailwind toast stack */}
      <div className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 print:hidden">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-xl border px-4 py-2.5 text-sm font-medium shadow-lg backdrop-blur-md transition-all ${
              t.tone === "success"
                ? "border-emerald-200 bg-emerald-50/95 text-emerald-900"
                : t.tone === "error"
                ? "border-rose-200 bg-rose-50/95 text-rose-900"
                : "border-zinc-200 bg-white/95 text-zinc-900"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
