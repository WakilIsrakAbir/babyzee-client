"use client";

import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Layers, PackageCheck, TrendingUp } from "lucide-react";
import { apiFetch, getExcelExportUrl } from "../../lib/api";
import { formatBdt } from "../../lib/format";
import { useStore } from "../../lib/store";

interface ValuationPayload {
  summary: {
    totalProducts: number;
    totalSkus: number;
    totalUnits: number;
    totalCostValuation: number;
    totalRetailValuation: number;
    potentialProfit: number;
    marginPercent: number;
    lowStockCount: number;
  };
  byCategory: Array<{
    categoryId: string;
    categoryName: string;
    skuCount: number;
    totalUnits: number;
    costValuation: number;
    retailValuation: number;
    potentialProfit: number;
  }>;
}

const COLORS = ["#7A1C3D", "#0EA5E9", "#10B981", "#F59E0B", "#6366F1", "#EC4899"];

export default function AdminValuationPage() {
  const { user } = useStore();
  const [data, setData] = useState<ValuationPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role !== "admin") return;
    apiFetch<ValuationPayload>("/api/admin/valuation")
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) {
    return (
      <div className="h-64 animate-pulse rounded-2xl border border-zinc-200 bg-white" />
    );
  }
  if (!data) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
        Unable to load valuation report.
      </div>
    );
  }

  const { summary, byCategory } = data;

  return (
    <div className="space-y-6">
      {/* Header + Excel Download */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
        <div>
          <h1 className="text-lg font-extrabold text-zinc-900">
            Total &amp; Category-Wise Product Valuation
          </h1>
          <p className="text-xs text-zinc-500">
            Live stock capital value calculated across all active SKUs &amp; variants
          </p>
        </div>
        <a
          href={getExcelExportUrl("products")}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
        >
          <Download className="h-4 w-4" />
          <span>Download Full Valuation Excel</span>
        </a>
      </div>

      {/* Valuation Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-zinc-500">
            <span>Total Cost Valuation</span>
            <Layers className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-zinc-950">
            {formatBdt(summary.totalCostValuation)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {summary.totalProducts} products • {summary.totalSkus} SKUs
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-zinc-500">
            <span>Total Retail Valuation</span>
            <PackageCheck className="h-4 w-4 text-[#7A1C3D]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-[#7A1C3D]">
            {formatBdt(summary.totalRetailValuation)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">{summary.totalUnits} total units in stock</p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-zinc-500">
            <span>Expected Gross Profit</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-emerald-700">
            {formatBdt(summary.potentialProfit)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Avg Margin: {summary.marginPercent}%</p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-zinc-500">
            <span>Low Stock SKUs</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-amber-600">
            {summary.lowStockCount}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Variants with ≤ 5 units remaining</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 lg:col-span-7">
          <h3 className="mb-4 text-sm font-extrabold text-zinc-900">
            Cost vs Retail Valuation by Category
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
                <XAxis dataKey="categoryName" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Legend />
                <Bar dataKey="costValuation" name="Cost (৳)" fill="#64748B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="retailValuation" name="Retail (৳)" fill="#7A1C3D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="potentialProfit" name="Profit (৳)" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 lg:col-span-5">
          <h3 className="mb-4 text-sm font-extrabold text-zinc-900">
            Category Share of Retail Stock Value
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={byCategory}
                  dataKey="retailValuation"
                  nameKey="categoryName"
                  innerRadius={55}
                  outerRadius={95}
                  paddingAngle={3}
                >
                  {byCategory.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Breakdown Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-bold uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">SKUs</th>
                <th className="px-4 py-3 text-right">Units</th>
                <th className="px-4 py-3 text-right">Cost Valuation</th>
                <th className="px-4 py-3 text-right">Retail Valuation</th>
                <th className="px-4 py-3 text-right">Potential Profit</th>
                <th className="px-4 py-3 text-right">Share %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {byCategory.map((row) => {
                const share =
                  summary.totalRetailValuation > 0
                    ? Math.round((row.retailValuation / summary.totalRetailValuation) * 1000) / 10
                    : 0;
                return (
                  <tr key={row.categoryId} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-zinc-900">{row.categoryName}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{row.skuCount}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{row.totalUnits}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatBdt(row.costValuation)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-bold text-[#7A1C3D]">
                      {formatBdt(row.retailValuation)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-bold text-emerald-700">
                      {formatBdt(row.potentialProfit)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-zinc-600">{share}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
