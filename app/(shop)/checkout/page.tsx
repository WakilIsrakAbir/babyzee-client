"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ShoppingBag, Tag } from "lucide-react";
import { apiFetch, SaleRecord } from "../../lib/api";
import { formatBdt, optimizeWebpUrl } from "../../lib/format";
import { useStore } from "../../lib/store";

export default function CheckoutPage() {
  const { user, cart, cartSubtotal, clearCart, notify } = useStore();
  const [customerNameInput, setCustomerNameInput] = useState<string | null>(null);
  const [customerPhoneInput, setCustomerPhoneInput] = useState<string | null>(null);
  const [cityInput, setCityInput] = useState<string | null>(null);
  const [addressInput, setAddressInput] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "bkash" | "nagad" | "card">("cod");
  const [couponCode, setCouponCode] = useState("");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<SaleRecord | null>(null);

  const customerName = customerNameInput ?? user?.name ?? "";
  const customerPhone = customerPhoneInput ?? user?.phone ?? "";
  const city = cityInput ?? user?.addresses?.[0]?.city ?? "Dhaka";
  const address = addressInput ?? user?.addresses?.[0]?.fullAddress ?? "";
  const setCustomerName = setCustomerNameInput;
  const setCustomerPhone = setCustomerPhoneInput;
  const setCity = setCityInput;
  const setAddress = setAddressInput;

  const deliveryFee = city.trim().toLowerCase().includes("dhaka") ? 70 : 130;
  const grandTotal = Math.max(0, Math.round(cartSubtotal - discountAmount + deliveryFee));

  async function applyCoupon() {
    if (!couponCode.trim()) return;
    try {
      const res = await apiFetch<{ code: string; discountAmount: number }>(
        "/api/catalog/coupons/validate",
        {
          method: "POST",
          body: JSON.stringify({ code: couponCode.trim(), subtotal: cartSubtotal }),
        }
      );
      setDiscountAmount(res.data.discountAmount);
      setAppliedCoupon(res.data.code);
      notify(`Coupon ${res.data.code} applied (-${formatBdt(res.data.discountAmount)})`, "success");
    } catch (err) {
      setDiscountAmount(0);
      setAppliedCoupon("");
      notify(err instanceof Error ? err.message : "Invalid coupon", "error");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<SaleRecord>("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          customerName,
          customerPhone,
          city,
          address,
          paymentMethod,
          couponCode: appliedCoupon || undefined,
          notes,
          items: cart.map((c) => ({ productId: c.productId, sku: c.sku, qty: c.qty })),
        }),
      });
      setConfirmedOrder(res.data);
      clearCart();
      notify(`Order ${res.data.invoiceNo} placed successfully!`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not place order", "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h1 className="mt-3 text-2xl font-extrabold text-zinc-900">
            Thank You! Order Confirmed
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Invoice No: <strong className="font-mono text-zinc-900">{confirmedOrder.invoiceNo}</strong>
          </p>
          <p className="mt-2 text-lg font-extrabold text-[#7A1C3D]">
            Total Payable: {formatBdt(confirmedOrder.grandTotal)}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/account"
              className="rounded-xl bg-[#7A1C3D] px-5 py-2.5 text-xs font-bold text-white"
            >
              Track Order in Account
            </Link>
            <Link
              href="/shop"
              className="rounded-xl border border-zinc-300 bg-white px-5 py-2.5 text-xs font-bold text-zinc-800"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-zinc-300" />
        <h1 className="mt-3 text-xl font-bold text-zinc-900">Your cart is empty</h1>
        <Link
          href="/shop"
          className="mt-4 inline-block rounded-xl bg-[#7A1C3D] px-6 py-2.5 text-xs font-bold text-white"
        >
          Shop Baby Essentials
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-extrabold text-zinc-900">Checkout</h1>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-5 rounded-2xl border border-zinc-200 p-6">
          <h2 className="text-base font-bold text-zinc-900">Delivery Information</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">Full Name *</label>
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Nusrat Jahan"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm focus:border-[#7A1C3D] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                Mobile Number (+880) *
              </label>
              <input
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm focus:border-[#7A1C3D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">Delivery Zone *</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm focus:border-[#7A1C3D] focus:outline-none"
              >
                <option value="Dhaka">Inside Dhaka (৳70)</option>
                <option value="Outside Dhaka">Outside Dhaka (৳130)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                Payment Method *
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm focus:border-[#7A1C3D] focus:outline-none"
              >
                <option value="cod">Cash on Delivery (COD)</option>
                <option value="bkash">bKash</option>
                <option value="nagad">Nagad</option>
                <option value="card">Debit / Credit Card</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              Full Delivery Address *
            </label>
            <textarea
              required
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House, Road, Area / Thana, District"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm focus:border-[#7A1C3D] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">Order Note</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional delivery instructions or gift note"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm focus:border-[#7A1C3D] focus:outline-none"
            />
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-zinc-200 bg-zinc-50/60 p-6">
          <h2 className="text-base font-bold text-zinc-900">Order Summary</h2>
          <div className="divide-y divide-zinc-200">
            {cart.map((item) => (
              <div key={item.sku} className="flex items-center gap-3 py-3">
                <img
                  src={optimizeWebpUrl(item.imageUrl, 120)}
                  alt={item.title}
                  className="h-12 w-12 rounded-lg border border-zinc-200 bg-white object-contain"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-zinc-900">{item.title}</p>
                  <p className="text-xs text-zinc-500">
                    Qty {item.qty} × {formatBdt(item.unitPrice)}
                  </p>
                </div>
                <span className="text-sm font-bold tabular-nums text-zinc-900">
                  {formatBdt(item.unitPrice * item.qty)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Coupon code (e.g. WELCOME10)"
                className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-xs uppercase focus:border-[#7A1C3D] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={applyCoupon}
              className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-bold text-zinc-800 hover:bg-zinc-100"
            >
              Apply
            </button>
          </div>

          <div className="space-y-2 border-t border-zinc-200 pt-4 text-sm">
            <div className="flex justify-between text-zinc-600">
              <span>Subtotal</span>
              <span className="tabular-nums font-semibold">{formatBdt(cartSubtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Coupon ({appliedCoupon})</span>
                <span className="tabular-nums font-semibold">-{formatBdt(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-zinc-600">
              <span>Delivery ({city})</span>
              <span className="tabular-nums font-semibold">{formatBdt(deliveryFee)}</span>
            </div>
            <div className="flex justify-between border-t border-zinc-200 pt-2.5 text-lg font-extrabold text-zinc-950">
              <span>Grand Total</span>
              <span className="tabular-nums text-[#7A1C3D]">{formatBdt(grandTotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#7A1C3D] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#61142F] disabled:opacity-50"
          >
            {submitting ? "Placing Order..." : `Confirm Order • ${formatBdt(grandTotal)}`}
          </button>
        </div>
      </form>
    </div>
  );
}
