"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Printer, Search } from "lucide-react";
import { apiFetch, getExcelExportUrl, SaleRecord } from "../../lib/api";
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

export default function AdminSalesPage() {
  const { user, notify } = useStore();
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [printSale, setPrintSale] = useState<SaleRecord | null>(null);

  const loadSales = useCallback(async () => {
    if (user?.role !== "admin") return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("channel", "pos");
      if (q) params.set("q", q);
      const res = await apiFetch<SaleRecord[]>(`/api/admin/sales?${params.toString()}`);
      setSales(res.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load sales history", "error");
    } finally {
      setLoading(false);
    }
  }, [q, user, notify]);

  useEffect(() => {
    queueMicrotask(() => {
      loadSales();
    });
  }, [loadSales]);

  async function updateStatus(id: string, status: string) {
    try {
      await apiFetch(`/api/admin/sales/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      notify(`Order updated to ${status}`, "success");
      loadSales();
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
      {/* Filter Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 print:hidden">
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white">
            POS Sales History
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Invoice # or customer phone..."
              className="rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-xs focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <a
            href={getExcelExportUrl("sales")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Sales Excel</span>
          </a>
        </div>
      </div>

      {/* Sales Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white print:hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-bold uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3">Invoice &amp; Date</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Profit</th>
                <th className="px-4 py-3">Status</th>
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
                      <div className="h-5 w-12 rounded bg-zinc-200" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="h-3.5 w-24 rounded bg-zinc-100" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="h-3.5 w-40 rounded bg-zinc-100" />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="ml-auto h-4 w-14 rounded bg-zinc-200" />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="ml-auto h-4 w-12 rounded bg-zinc-100" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="h-6 w-20 rounded-lg bg-zinc-100" />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="ml-auto h-7 w-8 rounded-lg bg-zinc-100" />
                    </td>
                  </tr>
                ))
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-zinc-400">
                    No sales records match your filter.
                  </td>
                </tr>
              ) : (
                sales.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-mono font-bold text-zinc-900">{s.invoiceNo}</div>
                      <div className="text-[11px] text-zinc-500">
                        {new Date(s.createdAt).toLocaleString("en-BD")}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          s.channel === "pos"
                            ? "bg-sky-100 text-sky-800"
                            : s.channel === "whatsapp"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-teal-100 text-teal-800"
                        }`}
                      >
                        {s.channel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-zinc-900">
                        {s.customerSnapshot?.name || "Walk-in"}
                      </div>
                      <div className="text-[11px] text-zinc-500">{s.customerSnapshot?.phone}</div>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {s.items.map((i) => `${i.title} ×${i.qty}`).join(", ")}
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-zinc-950">
                      {formatBdtDecimals(s.grandTotal)}
                      {s.payments.dueAmount > 0 && (
                        <div className="text-[10px] text-amber-700">
                          Due {formatBdtDecimals(s.payments.dueAmount)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-emerald-700">
                      {formatBdtDecimals(s.profitSnapshot?.grossProfit || 0)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={s.status}
                        onChange={(e) => updateStatus(s._id, e.target.value)}
                        className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs font-semibold capitalize text-zinc-800"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => triggerPrint(s)}
                        className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-100"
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

      <PosThermalReceipt sale={printSale} />
    </div>
  );
}
