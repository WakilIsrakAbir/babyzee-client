"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  CreditCard,
  Download,
  Package,
  ScanBarcode,
  ShoppingBag,
  Smartphone,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { apiFetch, getExcelExportUrl } from "../lib/api";
import { formatBdt } from "../lib/format";
import { useStore } from "../lib/store";
import { FadeInUp } from "../components/MotionBits";

interface AnalyticsData {
  rangeReport?: {
    range: string;
    from: string;
    to: string;
    isHourly: boolean;
    salesRevenue: number;
    purchaseCost: number;
    grossProfit: number;
    series: Array<{ label: string; revenue: number; cost: number; profit: number }>;
    payments: {
      cash: number;
      bkash: number;
      nagad: number;
      card: number;
      totalCollected: number;
    };
  };
  kpis: {
    todaySales: number;
    todayProfit: number;
    todayOrders: number;
    todayPos?: number;
    todayOnline?: number;
    todayWhatsapp?: number;
    revenue30d: number;
    cogs30d: number;
    grossProfit30d: number;
    expenses30d: number;
    netProfit30d: number;
    pendingOnline: number;
    pendingWhatsapp: number;
    outstandingCustomerDue: number;
    activeShiftCash: number;
    activeShiftOpen: boolean;
    valuation: {
      totalProducts: number;
      totalSkus: number;
      totalUnits: number;
      totalCostValuation: number;
      totalRetailValuation: number;
      potentialProfit: number;
      marginPercent: number;
      lowStockCount: number;
    };
  };
  graphs: {
    dailyTrend: Array<{
      date: string;
      revenue: number;
      profit: number;
      pos: number;
      online: number;
      whatsapp: number;
    }>;
    paymentSplit: Array<{ name: string; value: number }>;
    categoryValuation: Array<{
      categoryName: string;
      costValuation: number;
      retailValuation: number;
      totalUnits: number;
    }>;
    hourlyTraffic: Array<{ hour: string; sales: number; orders: number }>;
    topProducts: Array<{ title: string; qty: number; revenue: number }>;
  };
  lowStockItems: Array<{
    productId: string;
    title: string;
    sku: string;
    color?: string;
    size?: string;
    stock: number;
  }>;
}

const CHART_COLORS = ["#059669", "#0EA5E9", "#F59E0B", "#6366F1", "#10B981", "#64748B"];

export default function AdminOverviewPage() {
  const { user } = useStore();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<"today" | "yesterday" | "week" | "month" | "custom">("today");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    if (user?.role !== "admin") return;
    const params = new URLSearchParams({ range });
    if (range === "custom" && fromDate) {
      params.set("from", fromDate);
      if (toDate) params.set("to", toDate);
    }
    apiFetch<AnalyticsData>(`/api/admin/analytics?${params.toString()}`)
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [user, range, fromDate, toDate]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-2xl bg-white border border-zinc-200" />
        ))}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
        Unable to load dashboard analytics. Ensure the backend API is running.
      </div>
    );
  }

  const { kpis, graphs, lowStockItems } = data;

  return (
    <div className="space-y-6">
      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4">
        <div>
          <h1 className="text-lg font-extrabold text-zinc-900">Babyzee Business Command Center</h1>
          <p className="text-xs text-zinc-500">
            Live POS, Online &amp; WhatsApp sales, inventory valuation, and accounting insights
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/pos"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <ScanBarcode className="h-4 w-4" />
            <span>Launch POS Terminal</span>
          </Link>
          <a
            href={getExcelExportUrl("products")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-bold text-zinc-800 hover:bg-zinc-50"
          >
            <Download className="h-4 w-4 text-emerald-600" />
            <span>Export Catalog Excel</span>
          </a>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <FadeInUp className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-zinc-500">Today&apos;s Sales</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-zinc-950">
            {formatBdt(kpis.todaySales)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {kpis.todayOrders} orders • Gross Profit{" "}
            <strong className="text-emerald-700">{formatBdt(kpis.todayProfit)}</strong>
          </p>
          <p className="mt-1 text-[11px] font-medium text-zinc-400">
            POS {formatBdt(kpis.todayPos || 0)} • Web {formatBdt(kpis.todayOnline || 0)} • WA{" "}
            {formatBdt(kpis.todayWhatsapp || 0)}
          </p>
        </FadeInUp>

        <FadeInUp delay={0.05} className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-zinc-500">30-Day Net Profit</span>
            <Wallet className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-zinc-950">
            {formatBdt(kpis.netProfit30d)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Revenue {formatBdt(kpis.revenue30d)} • Expenses {formatBdt(kpis.expenses30d)}
          </p>
        </FadeInUp>

        <FadeInUp delay={0.1} className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-zinc-500">Inventory Valuation</span>
            <Package className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-emerald-700">
            {formatBdt(kpis.valuation.totalRetailValuation)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Cost {formatBdt(kpis.valuation.totalCostValuation)} • {kpis.valuation.totalUnits} units
          </p>
        </FadeInUp>

        <FadeInUp delay={0.15} className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-zinc-500">Pending Queue</span>
            <ShoppingBag className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-3">
            <span className="text-2xl font-extrabold text-zinc-950">
              {kpis.pendingOnline + kpis.pendingWhatsapp}
            </span>
            <span className="text-xs font-semibold text-zinc-500">
              ({kpis.pendingOnline} Online • {kpis.pendingWhatsapp} WhatsApp)
            </span>
          </div>
          <Link
            href="/admin/sales"
            className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
          >
            <span>Manage orders &amp; dues ({formatBdt(kpis.outstandingCustomerDue)})</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        </FadeInUp>
      </div>

      {/* Day-Wise & Custom-Range Sales Overview + Payment Collections */}
      {data.rangeReport && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Sales & Revenue Overview */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-zinc-900">Sales &amp; Revenue Overview</h3>
              <div className="flex flex-wrap items-center rounded-xl border border-zinc-200 bg-zinc-50 p-0.5 text-[11px] font-bold">
                {(
                  [
                    { id: "today", label: "Today" },
                    { id: "yesterday", label: "Yesterday" },
                    { id: "week", label: "This Week" },
                    { id: "month", label: "This Month" },
                    { id: "custom", label: "Custom Range" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRange(opt.id)}
                    className={`rounded-lg px-2.5 py-1 transition-colors ${
                      range === opt.id
                        ? "bg-emerald-700 text-white shadow-2xs"
                        : "text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {range === "custom" && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs"
                />
                <span className="text-zinc-400">to</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs"
                />
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2">
                <span className="h-7 w-1.5 rounded-full bg-emerald-700" />
                <div>
                  <p className="text-[11px] text-zinc-500">Sales Revenue</p>
                  <p className="text-sm font-extrabold tabular-nums text-zinc-950">
                    {formatBdt(data.rangeReport.salesRevenue)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-7 w-1.5 rounded-full bg-teal-500" />
                <div>
                  <p className="text-[11px] text-zinc-500">Purchase Cost</p>
                  <p className="text-sm font-extrabold tabular-nums text-zinc-950">
                    {formatBdt(data.rangeReport.purchaseCost)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-7 w-1.5 rounded-full bg-emerald-500" />
                <div>
                  <p className="text-[11px] text-zinc-500">Gross Profit</p>
                  <p className="text-sm font-extrabold tabular-nums text-zinc-950">
                    {formatBdt(data.rangeReport.grossProfit)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.rangeReport.series}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F4F5" />
                  <XAxis
                    dataKey="label"
                    fontSize={10}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#71717A" }}
                  />
                  <YAxis
                    fontSize={10}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#71717A" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E4E4E7",
                      boxShadow: "0 10px 25px -5px rgb(0 0 0 / 0.08)",
                      fontSize: "12px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    name="Sales Revenue (৳)"
                    stroke="#047857"
                    strokeWidth={2}
                    dot={{ r: 2.5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="cost"
                    name="Purchase Cost (৳)"
                    stroke="#14B8A6"
                    strokeWidth={2}
                    dot={{ r: 2.5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="profit"
                    name="Gross Profit (৳)"
                    stroke="#10B981"
                    strokeWidth={2}
                    dot={{ r: 2.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Payment Collections */}
          <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-zinc-900">Payment Collections</h3>
                <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-bold text-zinc-600">
                  {data.rangeReport.from} → {data.rangeReport.to}
                </span>
              </div>

              <div className="mt-5 space-y-4">
                {[
                  {
                    label: "Cash",
                    amount: data.rangeReport.payments.cash,
                    bar: "bg-emerald-500",
                    icon: <Banknote className="h-4 w-4 text-emerald-600" />,
                  },
                  {
                    label: "bKash",
                    amount: data.rangeReport.payments.bkash,
                    bar: "bg-rose-500",
                    icon: <Smartphone className="h-4 w-4 text-rose-500" />,
                  },
                  {
                    label: "Nagad",
                    amount: data.rangeReport.payments.nagad,
                    bar: "bg-amber-500",
                    icon: <Smartphone className="h-4 w-4 text-amber-500" />,
                  },
                  {
                    label: "Card",
                    amount: data.rangeReport.payments.card,
                    bar: "bg-emerald-800",
                    icon: <CreditCard className="h-4 w-4 text-emerald-800" />,
                  },
                ].map((pm) => {
                  const total = data.rangeReport?.payments.totalCollected || 0;
                  const pct = total > 0 ? Math.round((pm.amount / total) * 100) : 0;
                  return (
                    <div key={pm.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-semibold text-zinc-700">
                          {pm.icon}
                          <span>{pm.label}</span>
                        </span>
                        <span className="font-bold tabular-nums text-zinc-900">
                          {formatBdt(pm.amount)}{" "}
                          <span className="ml-1.5 font-medium text-zinc-500">{pct}%</span>
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                        <div
                          className={`h-full rounded-full ${pm.bar} transition-all duration-300`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-zinc-100 pt-4">
              <span className="text-xs font-semibold text-zinc-600">Total Collected</span>
              <span className="text-base font-extrabold tabular-nums text-emerald-800">
                {formatBdt(data.rangeReport.payments.totalCollected)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Graphs (2-in-1 Row for Complementary Charts, Full-Width for Wide Categories) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-zinc-900">
              30-Day Revenue vs Gross Profit (৳)
            </h3>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
              Last 30 Days
            </span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={graphs.dailyTrend}>
                <defs>
                  <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F4F5" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => String(d).slice(5)}
                  fontSize={11}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#71717A" }}
                />
                <YAxis
                  fontSize={11}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#71717A" }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E4E4E7",
                    boxShadow: "0 10px 25px -5px rgb(0 0 0 / 0.08)",
                    fontSize: "12px",
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: "12px" }} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue (৳)"
                  stroke="#059669"
                  fill="url(#revenueGrad)"
                  strokeWidth={2.5}
                />
                <Area
                  type="monotone"
                  dataKey="profit"
                  name="Gross Profit (৳)"
                  stroke="#0EA5E9"
                  fill="url(#profitGrad)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-zinc-900">
              Sales by Channel (POS vs Online)
            </h3>
            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700">
              14-Day Split
            </span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={graphs.dailyTrend.slice(-14)}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F4F5" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => String(d).slice(5)}
                  fontSize={11}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#71717A" }}
                />
                <YAxis
                  fontSize={11}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#71717A" }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E4E4E7",
                    boxShadow: "0 10px 25px -5px rgb(0 0 0 / 0.08)",
                    fontSize: "12px",
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="pos" stackId="a" name="POS" fill="#0EA5E9" radius={[0, 0, 0, 0]} />
                <Bar dataKey="online" stackId="a" name="Online" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs">
          <h3 className="mb-4 text-sm font-extrabold text-zinc-900">
            Payment Method Breakdown (30D)
          </h3>
          <div className="h-72 w-full">
            {graphs.paymentSplit.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-zinc-400">
                No payment data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={graphs.paymentSplit}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={58}
                    outerRadius={96}
                    paddingAngle={4}
                  >
                    {graphs.paymentSplit.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E4E4E7",
                      boxShadow: "0 10px 25px -5px rgb(0 0 0 / 0.08)",
                      fontSize: "12px",
                    }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs">
          <h3 className="mb-4 text-sm font-extrabold text-zinc-900">Hourly Sales Traffic</h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={graphs.hourlyTraffic}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F4F5" />
                <XAxis
                  dataKey="hour"
                  fontSize={11}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#71717A" }}
                />
                <YAxis
                  fontSize={11}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#71717A" }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E4E4E7",
                    boxShadow: "0 10px 25px -5px rgb(0 0 0 / 0.08)",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="sales" name="Sales (৳)" fill="#0EA5E9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs">
          <h3 className="mb-4 text-sm font-extrabold text-zinc-900">
            Category-Wise Stock Valuation (Cost vs Retail)
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={graphs.categoryValuation} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F4F5" />
                <XAxis
                  dataKey="categoryName"
                  fontSize={11}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#71717A" }}
                />
                <YAxis
                  fontSize={11}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#71717A" }}
                />
                <Tooltip
                  cursor={{ fill: "rgba(5, 150, 105, 0.06)" }}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E4E4E7",
                    boxShadow: "0 10px 25px -5px rgb(0 0 0 / 0.08)",
                    fontSize: "12px",
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="costValuation" name="Cost Value (৳)" fill="#94A3B8" barSize={26} radius={[6, 6, 0, 0]} />
                <Bar dataKey="retailValuation" name="Retail Value (৳)" fill="#059669" barSize={26} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs">
          <h3 className="mb-4 text-sm font-extrabold text-zinc-900">Top Selling Products</h3>
          <div className="h-72 w-full">
            {graphs.topProducts.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-zinc-400">
                Complete a POS or Online sale to view top performers.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={graphs.topProducts} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F4F4F5" />
                  <XAxis
                    type="number"
                    fontSize={11}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#71717A" }}
                  />
                  <YAxis
                    type="category"
                    dataKey="title"
                    width={140}
                    fontSize={11}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#3F3F46" }}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(5, 150, 105, 0.06)" }}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E4E4E7",
                      boxShadow: "0 10px 25px -5px rgb(0 0 0 / 0.08)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="revenue" name="Revenue (৳)" fill="#059669" barSize={24} radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Low Stock Alerts */}
      {lowStockItems.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-extrabold text-amber-900">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span>Low Stock Alert (5 or fewer remaining)</span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {lowStockItems.slice(0, 8).map((item) => (
              <div
                key={item.sku}
                className="flex items-center justify-between rounded-xl border border-amber-200/80 bg-white px-3 py-2 text-xs"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate font-bold text-zinc-900">{item.title}</p>
                  <p className="text-[11px] text-zinc-500">
                    {item.sku} {item.color ? `• ${item.color}` : ""}
                  </p>
                </div>
                <span className="rounded-md bg-rose-100 px-2 py-0.5 font-extrabold text-rose-700">
                  {item.stock}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
