"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Heart,
  LayoutDashboard,
  LogOut,
  Package,
  ScanBarcode,
  ShieldCheck,
  ShoppingBag,
  User,
} from "lucide-react";
import { apiFetch, Product, SaleRecord } from "../../lib/api";
import { formatBdt } from "../../lib/format";
import { useStore } from "../../lib/store";
import { ProductCard } from "../../components/ProductCard";

const ORDER_STEPS = ["pending", "confirmed", "packed", "shipped", "delivered"];

export default function AccountPage() {
  const router = useRouter();
  const { user, authLoading, refreshUser, logout, notify } = useStore();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [orders, setOrders] = useState<SaleRecord[]>([]);
  const [tab, setTab] = useState<"orders" | "wishlist" | "profile">("orders");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      if (user.role === "admin") {
        setTab("profile");
      }
      apiFetch<SaleRecord[]>("/api/orders/my")
        .then((res) => setOrders(res.data.filter((o) => o.channel === "online")))
        .catch(() => {});
    }
  }, [user]);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "login") {
        await apiFetch("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ identifier, password }),
        });
      } else {
        await apiFetch("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({
            name,
            email: identifier.includes("@") ? identifier : undefined,
            phone: phone || (!identifier.includes("@") ? identifier : undefined),
            password,
          }),
        });
      }
      await refreshUser();
      notify("Welcome to Babyzee BD!", "success");
      const redirect = new URLSearchParams(window.location.search).get("redirect");
      if (redirect) router.push(redirect);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Authentication failed", "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-zinc-500">
        Loading account...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-extrabold text-zinc-900">
              {mode === "login" ? "Sign In to Babyzee" : "Create Customer Account"}
            </h1>
            <p className="mt-1 text-xs text-zinc-500">
              Track your online orders, manage wishlist, or access Admin / POS if authorized.
            </p>
          </div>

          <div className="mb-5 grid grid-cols-2 rounded-xl bg-zinc-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`rounded-lg py-2 ${mode === "login" ? "bg-white text-[#7A1C3D] shadow-xs" : "text-zinc-600"}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`rounded-lg py-2 ${mode === "register" ? "bg-white text-[#7A1C3D] shadow-xs" : "text-zinc-600"}`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-700">Full Name</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm focus:border-[#7A1C3D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-700">Phone (+880)</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm focus:border-[#7A1C3D] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                {mode === "login" ? "Email or Phone" : "Email (optional if phone set)"}
              </label>
              <input
                required={mode === "login"}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="email@example.com or 017XXXXXXXX"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm focus:border-[#7A1C3D] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">Password</label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm focus:border-[#7A1C3D] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#7A1C3D] py-3 text-sm font-bold text-white hover:bg-[#61142F] disabled:opacity-50"
            >
              {submitting ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const wishlistProducts = (user.wishlist || []).filter(
    (w): w is Product => typeof w === "object" && "_id" in w
  );
  const isAdmin = user.role === "admin";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Role-Based Account Menu Sidebar */}
        <aside className="lg:col-span-3">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5">
            <div className="flex items-center gap-3 border-b border-zinc-100 pb-4">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                  isAdmin ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-[#7A1C3D]"
                }`}
              >
                <User className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-zinc-900">{user.name}</p>
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    isAdmin ? "bg-emerald-600 text-white" : "bg-zinc-900 text-white"
                  }`}
                >
                  {user.role}
                </span>
              </div>
            </div>

            <nav className="mt-4 space-y-1 text-xs font-bold">
              {isAdmin ? (
                <>
                  <Link
                    href="/admin"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-zinc-700 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    <span>Admin Dashboard</span>
                  </Link>
                  <Link
                    href="/admin/orders"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-zinc-700 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>Manage Online Orders</span>
                  </Link>
                  <Link
                    href="/admin/pos"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-zinc-700 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    <ScanBarcode className="h-4 w-4" />
                    <span>POS Terminal</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setTab("profile")}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left ${
                      tab === "profile"
                        ? "bg-emerald-600 text-white"
                        : "text-zinc-700 hover:bg-zinc-100"
                    }`}
                  >
                    <User className="h-4 w-4" />
                    <span>Admin Profile</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setTab("orders")}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left ${
                      tab === "orders"
                        ? "bg-[#7A1C3D] text-white"
                        : "text-zinc-700 hover:bg-zinc-100"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Package className="h-4 w-4" />
                      <span>My Online Orders</span>
                    </span>
                    <span className="rounded-full bg-black/10 px-2 py-0.5 text-[10px]">
                      {orders.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("wishlist")}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left ${
                      tab === "wishlist"
                        ? "bg-[#7A1C3D] text-white"
                        : "text-zinc-700 hover:bg-zinc-100"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Heart className="h-4 w-4" />
                      <span>Wishlist</span>
                    </span>
                    <span className="rounded-full bg-black/10 px-2 py-0.5 text-[10px]">
                      {wishlistProducts.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("profile")}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left ${
                      tab === "profile"
                        ? "bg-[#7A1C3D] text-white"
                        : "text-zinc-700 hover:bg-zinc-100"
                    }`}
                  >
                    <User className="h-4 w-4" />
                    <span>Profile</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9">
          {!isAdmin && tab === "orders" && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-zinc-900">My Online Orders</h2>
              {orders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-14 text-center">
                  <Package className="mx-auto h-10 w-10 text-zinc-300" />
                  <p className="mt-2 text-sm font-medium text-zinc-600">
                    No online orders placed yet.
                  </p>
                  <Link
                    href="/shop"
                    className="mt-4 inline-block rounded-lg bg-[#7A1C3D] px-5 py-2 text-xs font-bold text-white"
                  >
                    Start Shopping
                  </Link>
                </div>
              ) : (
                orders.map((ord) => {
                  const stepIdx = ORDER_STEPS.indexOf(ord.status);
                  const isDoneAll = ord.status === "completed";
                  return (
                    <div key={ord._id} className="rounded-2xl border border-zinc-200 bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                        <div>
                          <span className="font-mono text-sm font-bold text-zinc-900">
                            {ord.invoiceNo}
                          </span>
                          <span className="ml-2 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                            {ord.status}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-base font-extrabold text-[#7A1C3D]">
                            {formatBdt(ord.grandTotal)}
                          </span>
                          <p className="text-[11px] text-zinc-500">
                            {new Date(ord.createdAt).toLocaleString("en-BD")}
                          </p>
                        </div>
                      </div>

                      {/* Responsive 5-Step Order Progress Tracker */}
                      {ord.status !== "cancelled" && ord.status !== "returned" ? (
                        <div className="my-5 grid grid-cols-5 gap-1">
                          {ORDER_STEPS.map((st, idx) => {
                            const active = isDoneAll || idx <= stepIdx;
                            return (
                              <div key={st} className="flex flex-col items-center text-center">
                                <div
                                  className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${
                                    active
                                      ? "bg-[#7A1C3D] text-white"
                                      : "bg-zinc-100 text-zinc-400"
                                  }`}
                                >
                                  {active ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                                </div>
                                <span
                                  className={`mt-1.5 text-[10px] font-semibold capitalize ${
                                    active ? "text-zinc-900" : "text-zinc-400"
                                  }`}
                                >
                                  {st}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="my-3 text-xs font-bold uppercase text-rose-600">
                          Order {ord.status}
                        </p>
                      )}

                      <div className="space-y-1.5 border-t border-zinc-100 pt-3 text-xs text-zinc-600">
                        {ord.items.map((item, i) => (
                          <div key={`${item.sku}-${i}`} className="flex items-center justify-between gap-3">
                            <span className="truncate">
                              {item.title} × {item.qty}
                            </span>
                            <span className="shrink-0 font-bold text-zinc-900">
                              {formatBdt(item.lineTotal)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {!isAdmin && tab === "wishlist" && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-zinc-900">My Wishlist</h2>
              {wishlistProducts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-14 text-center text-sm text-zinc-500">
                  Your wishlist is empty.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {wishlistProducts.map((p) => (
                    <ProductCard key={p._id} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {(isAdmin || tab === "profile") && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-sm text-zinc-700 space-y-2">
              <div className="flex items-center gap-2 font-bold text-zinc-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>Account Profile &amp; Security</span>
              </div>
              <p>
                Name: <strong className="text-zinc-900">{user.name}</strong>
              </p>
              <p>Phone: {user.phone || "Not set"}</p>
              <p>Email: {user.email || "Not set"}</p>
              <p>
                Role: <strong className="uppercase text-zinc-900">{user.role}</strong>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
