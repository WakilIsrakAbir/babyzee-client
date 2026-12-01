"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Printer, Search, ShoppingBag } from "lucide-react";
import { apiFetch, SaleRecord } from "../../lib/api";
import { formatBdtDecimals } from "../../lib/format";
import { useStore } from "../../lib/store";
import { PosThermalReceipt } from "../../components/BarcodePrint";

const STATUS_OPTIONS = [
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "completed",
  "cancelled",
  "returned",
];

export default function AdminOnlineOrdersPage() {
  const { user, notify } = useStore();
  const [orders, setOrders] = useState<SaleRecord[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [printSale, setPrintSale] = useState<SaleRecord | null>(null);

  const loadOrders = useCallback(async () => {
    if (user?.role !== "admin") return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ channel: "online" });
      if (q) params.set("q", q);
      const res = await apiFetch<SaleRecord[]>(`/api/admin/sales?${params.toString()}`);
      setOrders(res.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load online orders", "error");
    } finally {
      setLoading(false);
    }
  }, [q, user, notify]);

  useEffect(() => {
    queueMicrotask(() => {
      loadOrders();
    });
  }, [loadOrders]);

  async function updateStatus(id: string, status: string) {
    try {
      await apiFetch(`/api/admin/sales/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      notify(`Order updated to ${status}`, "success");
      loadOrders();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Status update failed", "error");
    }
  }

  function triggerPrint(sale: SaleRecord) {
    setPrintSale(sale);
    setTimeout(() => window.print(), 120);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 print:hidden">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white">
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Online Customer Orders ({orders.length})</span>
          </span>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Invoice # or customer phone..."
            className="rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-xs focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Online Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white print:hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-bold uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3">Order &amp; Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Order Step (Live to Customer)</th>
                <th className="px-4 py-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="px-4 py-3">
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-28 rounded bg-zinc-200" />
                        <div className="h-2.5 w-24 rounded bg-zinc-100" />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-28 rounded bg-zinc-200" />
                        <div className="h-2.5 w-20 rounded bg-zinc-100" />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="h-3.5 w-40 rounded bg-zinc-100" />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="ml-auto h-4 w-16 rounded bg-zinc-200" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="h-7 w-24 rounded-lg bg-zinc-100" />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="ml-auto h-7 w-8 rounded-lg bg-zinc-100" />
                    </td>
                  </tr>
                ))
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-zinc-400">
                    No online orders yet.
                  </td>
                </tr>
              ) : (
                orders.map((ord) => (
                  <tr key={ord._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-zinc-900">{ord.invoiceNo}</p>
                      <p className="text-[11px] text-zinc-400">
                        {new Date(ord.createdAt).toLocaleString("en-BD")}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-zinc-800">
                        {ord.customerSnapshot?.name || "Online Customer"}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {ord.customerSnapshot?.phone || ""}
                      </p>
                      {ord.customerSnapshot?.address && (
                        <p className="max-w-[200px] truncate text-[10px] text-zinc-400">
                          {ord.customerSnapshot.address}
                        </p>
                      )}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-[11px] text-zinc-600">
                      {ord.items.map((it, idx) => (
                        <p key={`${it.sku}-${idx}`} className="truncate">
                          {it.title} {it.size ? `(${it.size})` : ""} × {it.qty}
                        </p>
                      ))}
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold tabular-nums text-zinc-900">
                      {formatBdtDecimals(ord.grandTotal)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={ord.status}
                        onChange={(e) => updateStatus(ord._id, e.target.value)}
                        className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-bold capitalize focus:border-emerald-600 focus:outline-none"
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => triggerPrint(ord)}
                        className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-100"
                        title="Print Receipt"
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {printSale && <PosThermalReceipt sale={printSale} />}
    </div>
  );
}
