"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Calculator,
  Image as ImageIcon,
  LogOut,
  Menu,
  Package,
  PieChart,
  Receipt,
  ScanBarcode,
  ShoppingBag,
  Store,
  Users,
  X,
} from "lucide-react";
import { useStore } from "../lib/store";
import { SlideDrawer } from "./MotionBits";

const NAV_ITEMS = [
  { href: "/admin", label: "Overview & Graphs", icon: BarChart3 },
  { href: "/admin/pos", label: "POS Terminal", icon: ScanBarcode, badge: "LIVE" },
  { href: "/admin/orders", label: "Online Orders", icon: ShoppingBag },
  { href: "/admin/customers", label: "Customers & Users", icon: Users },
  { href: "/admin/products", label: "Products & Barcodes", icon: Package },
  { href: "/admin/hero", label: "Banners, Media & Categories", icon: ImageIcon },
  { href: "/admin/valuation", label: "Stock Valuation", icon: PieChart },
  { href: "/admin/sales", label: "Sales History", icon: Receipt },
  { href: "/admin/accounting", label: "Accounting & Dues", icon: Calculator },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, authLoading, logout } = useStore();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isAuthorized = !authLoading && user?.role === "admin";
  const isPos = pathname === "/admin/pos";

  const SidebarNav = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-6 flex items-center justify-between px-2">
          <Link href="/admin" className="flex items-center gap-2">
            <img src="/logo-babyzee.svg" alt="Babyzee Admin" className="h-8 w-auto" />
          </Link>
          <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
            ADMIN
          </span>
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold transition-colors ${
                  active
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                      active ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-zinc-200 pt-4">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100"
        >
          <Store className="h-4 w-4" />
          <span>View Storefront</span>
        </Link>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out ({user?.name || "Admin"})</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50/80">
      {!isAuthorized && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-50 px-4">
          {authLoading ? (
            <span className="text-sm font-medium text-zinc-500">Verifying admin session...</span>
          ) : (
            <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
              <h1 className="text-xl font-extrabold text-zinc-900">
                Admin &amp; POS Access Required
              </h1>
              <p className="mt-2 text-sm text-zinc-600">
                Please sign in with an authorized Babyzee administrator account to open the
                dashboard or POS terminal.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <Link
                  href={`/account?redirect=${encodeURIComponent(pathname || "/admin")}`}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  Sign In as Admin
                </Link>
                <Link
                  href="/"
                  className="rounded-xl border border-zinc-300 px-5 py-2.5 text-xs font-bold text-zinc-700"
                >
                  Storefront
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {isPos ? (
        <div className={isAuthorized ? "min-h-screen bg-slate-50" : "hidden"}>{children}</div>
      ) : (
        <div className={isAuthorized ? "flex min-h-screen" : "hidden"}>
          <aside className="hidden w-64 shrink-0 border-r border-zinc-200 bg-white lg:block print:hidden">
            <div className="sticky top-0 h-screen overflow-y-auto">{SidebarNav}</div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:px-6 print:hidden">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="rounded-lg border border-zinc-200 p-2 text-zinc-700 lg:hidden"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <h2 className="text-sm font-extrabold text-zinc-900">
                  {NAV_ITEMS.find((n) => n.href === pathname)?.label || "Babyzee Admin"}
                </h2>
              </div>

              <div className="flex items-center gap-2.5">
                <Link
                  href="/admin/pos"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
                >
                  <ScanBarcode className="h-4 w-4" />
                  <span>Open POS</span>
                </Link>
              </div>
            </header>

            <main className="flex-1 p-4 sm:p-6">{children}</main>
          </div>

          <SlideDrawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            side="left"
            widthClass="max-w-xs"
          >
            <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Menu</span>
              <button type="button" onClick={() => setDrawerOpen(false)}>
                <X className="h-5 w-5 text-zinc-500" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{SidebarNav}</div>
          </SlideDrawer>
        </div>
      )}
    </div>
  );
}
