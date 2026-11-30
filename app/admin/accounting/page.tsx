"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Plus, Trash2, Wallet } from "lucide-react";
import { apiFetch, ShiftRecord } from "../../lib/api";
import { formatBdt, formatBdtDecimals } from "../../lib/format";
import { useStore } from "../../lib/store";

interface ExpenseRow {
  _id: string;
  title: string;
  category: string;
  amount: number;
  paymentMethod: "cash" | "bkash" | "nagad" | "card";
  date: string;
  note?: string;
}

interface DueCustomer {
  _id: string;
  name: string;
  phone?: string;
  dueBalance: number;
}

interface AccountingAnalytics {
  kpis: {
    revenue30d: number;
    cogs30d: number;
    grossProfit30d: number;
    expenses30d: number;
    netProfit30d: number;
    outstandingCustomerDue: number;
  };
}

export default function AdminAccountingPage() {
  const { user, notify } = useStore();
  const [tab, setTab] = useState<"expenses" | "dues" | "shifts">("expenses");
  const [analytics, setAnalytics] = useState<AccountingAnalytics | null>(null);
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [dues, setDues] = useState<DueCustomer[]>([]);
  const [shifts, setShifts] = useState<ShiftRecord[]>([]);

  // New Expense Form
  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] = useState("courier");
  const [expAmount, setExpAmount] = useState("");
  const [expMethod, setExpMethod] = useState<"cash" | "bkash" | "nagad" | "card">("cash");

  const loadAll = useCallback(async () => {
    if (user?.role !== "admin") return;
    try {
      const [anaRes, expRes, dueRes, shiftRes] = await Promise.all([
        apiFetch<AccountingAnalytics>("/api/admin/analytics"),
        apiFetch<ExpenseRow[]>("/api/admin/expenses"),
        apiFetch<DueCustomer[]>("/api/admin/customers/dues"),
        apiFetch<ShiftRecord[]>("/api/pos/shifts"),
      ]);
      setAnalytics(anaRes.data);
      setExpenses(expRes.data);
      setDues(dueRes.data);
      setShifts(shiftRes.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load accounting", "error");
    }
  }, [user, notify]);

  useEffect(() => {
    queueMicrotask(() => {
      loadAll();
    });
  }, [loadAll]);

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch("/api/admin/expenses", {
        method: "POST",
        body: JSON.stringify({
          title: expTitle,
          category: expCategory,
          amount: Number(expAmount),
          paymentMethod: expMethod,
        }),
      });
      setExpTitle("");
      setExpAmount("");
      notify("Expense logged", "success");
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to add expense", "error");
    }
  }

  async function handleDeleteExpense(id: string) {
    await apiFetch(`/api/admin/expenses/${id}`, { method: "DELETE" });
    notify("Expense deleted", "info");
    loadAll();
  }

  async function handleCollectDue(cust: DueCustomer) {
    const raw = prompt(`Collect due from ${cust.name} (Max ৳${cust.dueBalance}):`, String(cust.dueBalance));
    if (!raw) return;
    try {
      await apiFetch(`/api/admin/customers/${cust._id}/collect-due`, {
        method: "POST",
        body: JSON.stringify({ amount: Number(raw), paymentMethod: "cash" }),
      });
      notify("Due collected successfully", "success");
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Collection failed", "error");
    }
  }

  const k = analytics?.kpis;
  const plChart = k
    ? [
        {
          label: "30-Day Summary",
          Revenue: k.revenue30d,
          COGS: k.cogs30d,
          Expenses: k.expenses30d,
          NetProfit: k.netProfit30d,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* P&L KPIs */}
      {k && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border border-zinc-200 bg-white p-4">
            <span className="text-[11px] font-bold uppercase text-zinc-500">30D Revenue</span>
            <p className="mt-1.5 text-xl font-extrabold text-zinc-950">{formatBdt(k.revenue30d)}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-4">
            <span className="text-[11px] font-bold uppercase text-zinc-500">30D COGS</span>
            <p className="mt-1.5 text-xl font-extrabold text-zinc-700">{formatBdt(k.cogs30d)}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-4">
            <span className="text-[11px] font-bold uppercase text-zinc-500">Operating Expenses</span>
            <p className="mt-1.5 text-xl font-extrabold text-rose-600">{formatBdt(k.expenses30d)}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-4">
            <span className="text-[11px] font-bold uppercase text-zinc-500">Net Profit (30D)</span>
            <p className="mt-1.5 text-xl font-extrabold text-emerald-700">{formatBdt(k.netProfit30d)}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200 bg-white p-4">
            <span className="text-[11px] font-bold uppercase text-zinc-500">Customer Dues</span>
            <p className="mt-1.5 text-xl font-extrabold text-amber-600">
              {formatBdt(k.outstandingCustomerDue)}
            </p>
          </div>
        </div>
      )}

      {/* P&L Graph */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5">
        <h3 className="mb-3 text-sm font-extrabold text-zinc-900">
          30-Day Profit &amp; Loss Breakdown (৳)
        </h3>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={plChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
              <XAxis dataKey="label" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Revenue" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
              <Bar dataKey="COGS" fill="#94A3B8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Expenses" fill="#F43F5E" radius={[4, 4, 0, 0]} />
              <Bar dataKey="NetProfit" name="Net Profit" fill="#10B981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {(
          [
            { id: "expenses", label: `Expenses (${expenses.length})` },
            { id: "dues", label: `Customer Dues (${dues.length})` },
            { id: "shifts", label: `POS Shift Closing Log (${shifts.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              tab === t.id ? "bg-emerald-600 text-white" : "bg-white text-zinc-700 border border-zinc-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "expenses" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddExpense}
            className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 text-xs lg:col-span-4 h-fit"
          >
            <h3 className="text-sm font-extrabold text-zinc-900">Record Store Expense</h3>
            <input
              required
              placeholder="Expense Title (e.g. Steadfast Courier)"
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 px-3 py-2"
            />
            <select
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 px-3 py-2"
            >
              <option value="courier">Courier / Delivery</option>
              <option value="packaging">Packaging</option>
              <option value="rent">Shop Rent</option>
              <option value="salary">Staff Salary</option>
              <option value="marketing">Marketing / Ads</option>
              <option value="inventory_purchase">Inventory Purchase</option>
              <option value="utility">Electricity / Internet</option>
              <option value="other">Other</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                type="number"
                min="1"
                placeholder="Amount (৳)"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 font-bold"
              />
              <select
                value={expMethod}
                onChange={(e) => setExpMethod(e.target.value as typeof expMethod)}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2"
              >
                <option value="cash">Cash</option>
                <option value="bkash">bKash</option>
                <option value="nagad">Nagad</option>
                <option value="card">Card</option>
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 font-bold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              <span>Add Expense</span>
            </button>
          </form>

          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white lg:col-span-8">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-bold uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {expenses.map((ex) => (
                  <tr key={ex._id}>
                    <td className="px-4 py-3 text-zinc-500">
                      {new Date(ex.date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 font-bold text-zinc-900">{ex.title}</td>
                    <td className="px-4 py-3 capitalize text-zinc-600">{ex.category}</td>
                    <td className="px-4 py-3 uppercase text-zinc-600">{ex.paymentMethod}</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-rose-600">
                      {formatBdtDecimals(ex.amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(ex._id)}
                        className="text-zinc-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "dues" && (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-bold uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3 text-right">Due Balance</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {dues.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-zinc-400">
                    All customer dues are settled!
                  </td>
                </tr>
              ) : (
                dues.map((c) => (
                  <tr key={c._id}>
                    <td className="px-4 py-3 font-bold text-zinc-900">{c.name}</td>
                    <td className="px-4 py-3 text-zinc-600">{c.phone}</td>
                    <td className="px-4 py-3 text-right font-extrabold text-amber-700">
                      {formatBdtDecimals(c.dueBalance)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleCollectDue(c)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white"
                      >
                        <Wallet className="h-3.5 w-3.5" />
                        <span>Collect Due</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === "shifts" && (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-bold uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Cashier</th>
                  <th className="px-4 py-3">Opened</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Float</th>
                  <th className="px-4 py-3 text-right">Cash</th>
                  <th className="px-4 py-3 text-right">bKash/Nagad/Card</th>
                  <th className="px-4 py-3 text-right">Variance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {shifts.map((sh) => (
                  <tr key={sh._id}>
                    <td className="px-4 py-3 font-bold text-zinc-900">{sh.cashierName}</td>
                    <td className="px-4 py-3 text-zinc-500">
                      {new Date(sh.openedAt).toLocaleString("en-BD")}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                          sh.status === "open"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        {sh.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatBdtDecimals(sh.openingFloat)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatBdtDecimals(sh.totals.cash)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatBdtDecimals(sh.totals.bkash + sh.totals.nagad + sh.totals.card)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">
                      {sh.variance !== undefined ? formatBdtDecimals(sh.variance) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
