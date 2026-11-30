"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, Package, ShieldCheck, User } from "lucide-react";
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
      apiFetch<SaleRecord[]>("/api/orders/my")
        .then((res) => setOrders(res.data))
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
              Track your orders, manage wishlist, or access Admin / POS if authorized.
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-zinc-50/60 p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-[#7A1C3D]">
            <User className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-zinc-900">{user.name}</h1>
              <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                {user.role}
              </span>
            </div>
            <p className="text-xs text-zinc-500">
              {[user.phone, user.email].filter(Boolean).join(" • ")}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user.dueBalance > 0 && (
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">
              Store Due Balance: {formatBdt(user.dueBalance)}
            </span>
          )}
          {user.role === "admin" && (
            <Link
              href="/admin/pos"
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700"
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Open Admin &amp; POS</span>
            </Link>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-100"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 border-b border-zinc-200 pb-3">
        {(
          [
            { id: "orders", label: `Orders (${orders.length})` },
            { id: "wishlist", label: `Wishlist (${wishlistProducts.length})` },
            { id: "profile", label: "Profile & Role" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-4 py-2 text-xs font-bold ${
              tab === t.id ? "bg-[#7A1C3D] text-white" : "text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "orders" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 py-14 text-center">
              <Package className="mx-auto h-10 w-10 text-zinc-300" />
              <p className="mt-2 text-sm font-medium text-zinc-600">No orders placed yet.</p>
            </div>
          ) : (
            orders.map((ord) => {
              const stepIdx = ORDER_STEPS.indexOf(ord.status);
              return (
                <div key={ord._id} className="rounded-2xl border border-zinc-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                    <div>
                      <span className="font-mono text-sm font-bold text-zinc-900">
                        {ord.invoiceNo}
                      </span>
                      <span className="ml-2 rounded bg-zinc-100 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-600">
                        {ord.channel}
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

                  {/* DaisyUI Steps Timeline */}
                  {ord.status !== "cancelled" && ord.status !== "returned" ? (
                    <ul className="dui-steps dui-steps-horizontal my-4 w-full text-[11px]">
                      {ORDER_STEPS.map((st, idx) => (
                        <li
                          key={st}
                          className={`dui-step capitalize ${
                            ord.status === "completed" || idx <= stepIdx ? "dui-step-primary" : ""
                          }`}
                        >
                          {st}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="my-3 text-xs font-bold uppercase text-rose-600">
                      Status: {ord.status}
                    </p>
                  )}

                  <div className="space-y-1 text-xs text-zinc-600">
                    {ord.items.map((item, i) => (
                      <div key={`${item.sku}-${i}`} className="flex justify-between">
                        <span>
                          {item.title} × {item.qty}
                        </span>
                        <span className="font-semibold text-zinc-900">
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

      {tab === "wishlist" && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {wishlistProducts.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}

      {tab === "profile" && (
        <div className="rounded-2xl border border-zinc-200 p-6 text-sm text-zinc-700 space-y-2">
          <div className="flex items-center gap-2 font-bold text-zinc-900">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Account Security &amp; Role: {user.role.toUpperCase()}</span>
          </div>
          <p>Name: {user.name}</p>
          <p>Phone: {user.phone || "Not linked"}</p>
          <p>Email: {user.email || "Not linked"}</p>
        </div>
      )}
    </div>
  );
}
