"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Heart,
  History,
  LogOut,
  Package,
  ShieldCheck,
  Store,
  User,
} from "lucide-react";
import { apiFetch, Product, SaleRecord, setAuthToken, UserProfile } from "../../lib/api";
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
  const [tab, setTab] = useState<"orders" | "history" | "wishlist" | "profile">("orders");
  const [submitting, setSubmitting] = useState(false);

  // Editable Profile State
  const [profName, setProfName] = useState("");
  const [profPhone, setProfPhone] = useState("");
  const [profEmail, setProfEmail] = useState("");
  const [profPassword, setProfPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (user?.role === "admin") {
      router.replace("/admin");
      return;
    }
    if (user) {
      setProfName(user.name || "");
      setProfPhone(user.phone || "");
      setProfEmail(user.email || "");
      apiFetch<SaleRecord[]>("/api/orders/my")
        .then((res) => setOrders(res.data.filter((o) => o.channel === "online")))
        .catch(() => {});
    }
  }, [user, router]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const payload: Record<string, string> = {
        name: profName.trim(),
      };
      if (profPhone.trim()) payload.phone = profPhone.trim();
      if (profEmail.trim()) payload.email = profEmail.trim();
      if (profPassword.trim()) payload.password = profPassword.trim();
      await apiFetch("/api/auth/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      await refreshUser();
      setProfPassword("");
      notify("Profile updated successfully!", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to update profile", "error");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res =
        mode === "login"
          ? await apiFetch<{ token: string; user: UserProfile }>("/api/auth/login", {
              method: "POST",
              body: JSON.stringify({ identifier, password }),
            })
          : await apiFetch<{ token: string; user: UserProfile }>("/api/auth/register", {
              method: "POST",
              body: JSON.stringify({
                name,
                email: identifier.includes("@") ? identifier : undefined,
                phone: phone || (!identifier.includes("@") ? identifier : undefined),
                password,
              }),
            });
      if (res.data?.token) {
        setAuthToken(res.data.token);
      }
      await refreshUser(res.data?.user);
      notify("Welcome to Babyzee BD!", "success");
      const redirect = new URLSearchParams(window.location.search).get("redirect");
      if (redirect) {
        router.replace(redirect);
      } else if (res.data?.user?.role === "admin") {
        router.replace("/admin");
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Authentication failed", "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen animate-pulse flex-col bg-zinc-50 lg:flex-row">
        <div className="w-full border-b border-zinc-200 bg-white p-5 lg:w-64 lg:border-b-0 lg:border-r">
          <div className="mb-6 h-8 w-28 rounded-lg bg-zinc-200" />
          <div className="mb-5 h-16 w-full rounded-xl bg-zinc-100" />
          <div className="space-y-2">
            <div className="h-9 w-full rounded-xl bg-zinc-200" />
            <div className="h-9 w-full rounded-xl bg-zinc-100" />
            <div className="h-9 w-full rounded-xl bg-zinc-100" />
          </div>
        </div>
        <div className="flex-1 p-6 sm:p-8 space-y-4">
          <div className="h-8 w-48 rounded-lg bg-zinc-200" />
          <div className="h-40 w-full rounded-2xl bg-white border border-zinc-200" />
          <div className="h-40 w-full rounded-2xl bg-white border border-zinc-200" />
        </div>
      </div>
    );
  }

  if (user?.role === "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 text-sm font-semibold text-zinc-600">
        Redirecting to Admin Dashboard...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 text-center">
            <Link href="/" className="mb-4 inline-block">
              <img src="/logo-babyzee.svg" alt="Babyzee BD" className="mx-auto h-10 w-auto" />
            </Link>
            <h1 className="text-2xl font-extrabold text-zinc-900">
              {mode === "login" ? "Sign In to Babyzee" : "Create Customer Account"}
            </h1>
            <p className="mt-1 text-xs text-zinc-500">
              Track your online orders, manage wishlist, or sign in as Admin.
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
  const completedPurchases = orders.filter(
    (o) => o.status === "delivered" || o.status === "completed"
  );
  const totalSpent = completedPurchases.reduce((acc, o) => acc + (o.grandTotal || 0), 0);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 lg:flex-row">
      {/* Full-Height Customer Portal Sidebar */}
      <aside className="w-full shrink-0 border-b border-zinc-200 bg-white lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex h-full flex-col justify-between p-5">
          <div>
            <div className="mb-6 flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2">
                <img src="/logo-babyzee.svg" alt="Babyzee BD" className="h-8 w-auto" />
              </Link>
              <span className="rounded bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-[#7A1C3D]">
                CUSTOMER
              </span>
            </div>

            <div className="mb-5 flex items-center gap-3 rounded-xl border border-zinc-100 bg-zinc-50 p-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[#7A1C3D]">
                <User className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-zinc-900">{user.name}</p>
                <p className="truncate text-[11px] text-zinc-500">
                  {user.phone || user.email || "Verified Customer"}
                </p>
              </div>
            </div>

            <nav className="space-y-1 text-xs font-bold">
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
                onClick={() => setTab("history")}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left ${
                  tab === "history"
                    ? "bg-[#7A1C3D] text-white"
                    : "text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <History className="h-4 w-4" />
                  <span>Purchase History</span>
                </span>
                <span className="rounded-full bg-black/10 px-2 py-0.5 text-[10px]">
                  {completedPurchases.length}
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
            </nav>
          </div>

          <div className="mt-6 space-y-1.5 border-t border-zinc-200 pt-4 text-xs font-bold">
            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-zinc-600 hover:bg-zinc-100"
            >
              <Store className="h-4 w-4" />
              <span>Back to Store</span>
            </Link>
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Full-Page Customer Workspace */}
      <main className="flex-1 p-5 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
          <h1 className="text-xl font-extrabold text-zinc-900">
            {tab === "orders"
              ? "My Online Orders"
              : tab === "history"
              ? "Purchase History"
              : tab === "wishlist"
              ? "My Wishlist"
              : "Customer Profile"}
          </h1>
          <Link
            href="/shop"
            className="rounded-xl bg-[#7A1C3D] px-4 py-2 text-xs font-bold text-white hover:bg-[#5E142E]"
          >
            Continue Shopping
          </Link>
        </div>

        {tab === "orders" && (
          <div className="space-y-4">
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

          {tab === "history" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-zinc-200 bg-white p-5">
                  <p className="text-xs font-bold uppercase text-zinc-500">Completed Purchases</p>
                  <p className="mt-1 text-2xl font-extrabold text-zinc-900">
                    {completedPurchases.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-5">
                  <p className="text-xs font-bold uppercase text-zinc-500">Total Spent</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#7A1C3D]">
                    {formatBdt(totalSpent)}
                  </p>
                </div>
              </div>

              {completedPurchases.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-14 text-center text-sm text-zinc-500">
                  No completed purchases yet. Delivered orders appear here automatically.
                </div>
              ) : (
                <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-bold uppercase text-zinc-500">
                      <tr>
                        <th className="px-4 py-3">Invoice</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Items</th>
                        <th className="px-4 py-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {completedPurchases.map((ord) => (
                        <tr key={ord._id} className="hover:bg-zinc-50/70">
                          <td className="px-4 py-3 font-mono font-bold text-zinc-900">
                            {ord.invoiceNo}
                          </td>
                          <td className="px-4 py-3 text-zinc-500">
                            {new Date(ord.createdAt).toLocaleDateString("en-BD")}
                          </td>
                          <td className="px-4 py-3 text-zinc-700">
                            {ord.items.map((it) => `${it.title} × ${it.qty}`).join(", ")}
                          </td>
                          <td className="px-4 py-3 text-right font-extrabold text-[#7A1C3D]">
                            {formatBdt(ord.grandTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === "wishlist" && (
            <div className="space-y-4">
              {wishlistProducts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-300 bg-white py-14 text-center text-sm text-zinc-500">
                  Your wishlist is empty.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {wishlistProducts.map((p) => (
                    <ProductCard key={p._id} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "profile" && (
            <form
              onSubmit={handleSaveProfile}
              className="max-w-xl space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 text-sm text-zinc-700"
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <div className="flex items-center gap-2 font-bold text-zinc-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Account Profile &amp; Security</span>
                </div>
                <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                  {user.role}
                </span>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">Full Name</label>
                <input
                  required
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-[#7A1C3D] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">Phone (+880)</label>
                <input
                  value={profPhone}
                  onChange={(e) => setProfPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-[#7A1C3D] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">Email</label>
                <input
                  type="email"
                  value={profEmail}
                  onChange={(e) => setProfEmail(e.target.value)}
                  placeholder="email@example.com"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-[#7A1C3D] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  New Password (leave blank to keep current)
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={profPassword}
                  onChange={(e) => setProfPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-[#7A1C3D] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-xl bg-[#7A1C3D] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#5E142E] disabled:opacity-50"
              >
                {savingProfile ? "Saving..." : "Save Profile Changes"}
              </button>
            </form>
          )}
      </main>
    </div>
  );
}
