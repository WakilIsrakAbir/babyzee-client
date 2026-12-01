"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Modal } from "@heroui/react";
import { History, Plus, Search, Trash2, Users } from "lucide-react";
import { apiFetch, SaleRecord } from "../../lib/api";
import { formatBdt } from "../../lib/format";
import { useStore } from "../../lib/store";

interface AdminUserRow {
  _id: string;
  name: string;
  phone?: string;
  email?: string;
  role: "customer" | "admin";
  dueBalance?: number;
  orderCount: number;
  totalSpent: number;
  createdAt: string;
}

export default function AdminCustomersPage() {
  const { user, notify } = useStore();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  // Add User Modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"customer" | "admin">("customer");
  const [creating, setCreating] = useState(false);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Purchase History Modal
  const [historyUser, setHistoryUser] = useState<AdminUserRow | null>(null);
  const [historySales, setHistorySales] = useState<SaleRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadUsers = useCallback(async () => {
    if (user?.role !== "admin") return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      const res = await apiFetch<AdminUserRow[]>(`/api/admin/users?${params.toString()}`);
      setUsers(res.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load users", "error");
    } finally {
      setLoading(false);
    }
  }, [q, user, notify]);

  useEffect(() => {
    queueMicrotask(() => {
      loadUsers();
    });
  }, [loadUsers]);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      await apiFetch("/api/admin/users", {
        method: "POST",
        body: JSON.stringify({
          name: newName.trim(),
          phone: newPhone.trim(),
          email: newEmail.trim(),
          password: newPassword,
          role: newRole,
        }),
      });
      notify("User created successfully", "success");
      setAddOpen(false);
      setNewName("");
      setNewPhone("");
      setNewEmail("");
      setNewPassword("");
      setNewRole("customer");
      loadUsers();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to create user", "error");
    } finally {
      setCreating(false);
    }
  }

  async function confirmDeleteUser() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/admin/users/${deleteTarget._id}`, { method: "DELETE" });
      notify(`Deleted ${deleteTarget.name}`, "success");
      setDeleteTarget(null);
      loadUsers();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete user", "error");
    } finally {
      setDeleting(false);
    }
  }

  async function openHistory(target: AdminUserRow) {
    setHistoryUser(target);
    setLoadingHistory(true);
    try {
      const res = await apiFetch<{ user: AdminUserRow; sales: SaleRecord[] }>(
        `/api/admin/users/${target._id}/history`
      );
      setHistorySales(res.data.sales);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load purchase history", "error");
      setHistorySales([]);
    } finally {
      setLoadingHistory(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white">
            <Users className="h-3.5 w-3.5" />
            <span>Registered Customers &amp; Users ({users.length})</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, phone, email..."
              className="rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-xs focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add User</span>
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-bold uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3">Name &amp; Role</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">Total Spent</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="px-4 py-3">
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-32 rounded bg-zinc-200" />
                        <div className="h-4 w-16 rounded bg-zinc-100" />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="h-3.5 w-24 rounded bg-zinc-100" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="h-3.5 w-36 rounded bg-zinc-100" />
                    </td>
                    <td className="px-4 py-3">
                      <div className="h-3.5 w-20 rounded bg-zinc-100" />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="ml-auto h-4 w-8 rounded bg-zinc-200" />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="ml-auto h-4 w-16 rounded bg-zinc-200" />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="ml-auto h-7 w-24 rounded-lg bg-zinc-100" />
                    </td>
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-zinc-400">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-zinc-900">{u.name}</p>
                      <span
                        className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          u.role === "admin"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-700">{u.phone || "—"}</td>
                    <td className="px-4 py-3 text-zinc-700">{u.email || "—"}</td>
                    <td className="px-4 py-3 text-zinc-500">
                      {new Date(u.createdAt).toLocaleDateString("en-BD")}
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-zinc-900">
                      {u.orderCount}
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold tabular-nums text-emerald-700">
                      {formatBdt(u.totalSpent)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openHistory(u)}
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 font-bold text-zinc-700 hover:bg-emerald-50 hover:text-emerald-700"
                        >
                          <History className="h-3.5 w-3.5" />
                          <span>History</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(u)}
                          disabled={user?._id === u._id}
                          title={
                            user?._id === u._id
                              ? "Cannot delete your own account"
                              : "Delete User"
                          }
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add User Modal */}
      <Modal.Backdrop isOpen={addOpen} onOpenChange={setAddOpen}>
        <Modal.Container size="md">
          <Modal.Dialog className="mx-auto w-full max-w-md rounded-2xl bg-white p-6">
            <Modal.Header>
              <Modal.Heading className="text-base font-extrabold text-zinc-900">
                Add New User
              </Modal.Heading>
              <Modal.CloseTrigger />
            </Modal.Header>
            <Modal.Body>
              <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-bold text-zinc-700">Full Name *</label>
                  <input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-zinc-700">Phone (+880)</label>
                  <input
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-zinc-700">Email</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="user@example.com"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-zinc-700">Password *</label>
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-zinc-700">Role</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as "customer" | "admin")}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="customer">Customer</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddOpen(false)}
                    className="rounded-lg border border-zinc-200 px-4 py-2 font-bold text-zinc-600 hover:bg-zinc-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="rounded-lg bg-emerald-600 px-5 py-2 font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {creating ? "Creating..." : "Create User"}
                  </button>
                </div>
              </form>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* Delete Confirmation Modal */}
      <Modal.Backdrop
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <Modal.Container size="sm">
          <Modal.Dialog className="mx-auto w-full max-w-sm rounded-2xl bg-white p-6">
            <Modal.Header>
              <Modal.Heading className="text-base font-extrabold text-zinc-900">
                Confirm Delete User
              </Modal.Heading>
              <Modal.CloseTrigger />
            </Modal.Header>
            <Modal.Body>
              <p className="text-xs leading-relaxed text-zinc-600">
                Are you sure you want to permanently delete{" "}
                <strong className="text-zinc-900">{deleteTarget?.name}</strong> (
                {deleteTarget?.phone || deleteTarget?.email})? This action cannot be undone.
              </p>
              <div className="mt-5 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="rounded-lg border border-zinc-200 px-4 py-2 font-bold text-zinc-600 hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDeleteUser}
                  disabled={deleting}
                  className="rounded-lg bg-rose-600 px-4 py-2 font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Delete User"}
                </button>
              </div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* Customer Purchase History Modal */}
      <Modal.Backdrop
        isOpen={Boolean(historyUser)}
        onOpenChange={(open) => {
          if (!open) setHistoryUser(null);
        }}
      >
        <Modal.Container size="lg" scroll="inside">
          <Modal.Dialog className="mx-auto w-full max-w-3xl rounded-2xl bg-white p-6">
            <Modal.Header>
              <Modal.Heading className="text-base font-extrabold text-zinc-900">
                Purchase History — {historyUser?.name}
              </Modal.Heading>
              <Modal.CloseTrigger />
            </Modal.Header>
            <Modal.Body>
              {loadingHistory ? (
                <div className="py-10 text-center text-xs text-zinc-400">
                  Loading purchase history...
                </div>
              ) : historySales.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-200 py-10 text-center text-xs text-zinc-500">
                  No purchases or orders recorded for this user yet.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-zinc-200">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-bold uppercase text-zinc-500">
                      <tr>
                        <th className="px-3.5 py-2.5">Invoice &amp; Date</th>
                        <th className="px-3.5 py-2.5">Channel</th>
                        <th className="px-3.5 py-2.5">Items</th>
                        <th className="px-3.5 py-2.5">Status</th>
                        <th className="px-3.5 py-2.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {historySales.map((s) => (
                        <tr key={s._id}>
                          <td className="px-3.5 py-2.5">
                            <p className="font-mono font-bold text-zinc-900">{s.invoiceNo}</p>
                            <p className="text-[11px] text-zinc-400">
                              {new Date(s.createdAt).toLocaleString("en-BD")}
                            </p>
                          </td>
                          <td className="px-3.5 py-2.5 uppercase font-bold text-zinc-600">
                            {s.channel}
                          </td>
                          <td className="px-3.5 py-2.5 text-zinc-700">
                            {s.items.map((it) => `${it.title} × ${it.qty}`).join(", ")}
                          </td>
                          <td className="px-3.5 py-2.5 capitalize font-semibold text-emerald-700">
                            {s.status}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-extrabold text-zinc-900">
                            {formatBdt(s.grandTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </div>
  );
}
