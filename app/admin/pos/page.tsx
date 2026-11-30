"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Modal, Switch } from "@heroui/react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import {
  ArrowLeft,
  Camera,
  CreditCard,
  History,
  Minus,
  PauseCircle,
  PlayCircle,
  Plus,
  Printer,
  Search,
  Trash2,
  UserCheck,
  Wallet,
  X,
} from "lucide-react";
import {
  apiFetch,
  Product,
  ProductVariant,
  SaleRecord,
  ShiftRecord,
  UserProfile,
} from "../../lib/api";
import {
  formatBdtDecimals,
  getEffectiveVariantPrice,
  optimizeWebpUrl,
} from "../../lib/format";
import { useStore } from "../../lib/store";
import { PosThermalReceipt } from "../../components/BarcodePrint";

interface PosCartItem {
  productId: string;
  title: string;
  imageUrl: string;
  sku: string;
  barcode?: string;
  color?: string;
  size?: string;
  unitPrice: number;
  stock: number;
  qty: number;
  lineDiscount: number;
}

interface HeldBill {
  _id: string;
  label: string;
  items: Array<{ productId: string; sku: string; qty: number; lineDiscount?: number }>;
  customerPhone?: string;
  customerName?: string;
  discountType: "percent" | "flat";
  discountValue: number;
  createdAt: string;
}

function playBeep(success = true) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = success ? 1050 : 320;
    gain.gain.value = 0.06;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  } catch {
    // ignore audio restrictions
  }
}

export default function PosTerminalPage() {
  const { user, notify } = useStore();
  const searchRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Shift & Held Bills
  const [shift, setShift] = useState<ShiftRecord | null>(null);
  const [shiftLoading, setShiftLoading] = useState(true);
  const [openFloatInput, setOpenFloatInput] = useState("3000");
  const [closeShiftOpen, setCloseShiftOpen] = useState(false);
  const [countedCashInput, setCountedCashInput] = useState("");
  const [heldBills, setHeldBills] = useState<HeldBill[]>([]);
  const [recallOpen, setRecallOpen] = useState(false);

  // Mobile responsive view toggle (Cart vs Payment)
  const [mobilePane, setMobilePane] = useState<"cart" | "pay">("cart");

  // Search & Scanner
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);

  // Active Cart & Discount
  const [items, setItems] = useState<PosCartItem[]>([]);
  const [discountType, setDiscountType] = useState<"percent" | "flat">("percent");
  const [discountValue, setDiscountValue] = useState<string>("0");

  // Split Payments & Due
  const [cash, setCash] = useState<string>("0");
  const [bkash, setBkash] = useState<string>("0");
  const [nagad, setNagad] = useState<string>("0");
  const [card, setCard] = useState<string>("0");
  const [allowDue, setAllowDue] = useState(false);
  const [collectDue, setCollectDue] = useState(false);

  // Customer Attachment
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<UserProfile | null>(null);
  const [customerMatches, setCustomerMatches] = useState<UserProfile[]>([]);

  // Receipt & Submitting
  const [submitting, setSubmitting] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<SaleRecord | null>(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);

  const loadShiftAndHeld = useCallback(async () => {
    if (user?.role !== "admin") return;
    setShiftLoading(true);
    try {
      const [shiftRes, heldRes] = await Promise.all([
        apiFetch<ShiftRecord | null>("/api/pos/shift/active"),
        apiFetch<HeldBill[]>("/api/pos/held"),
      ]);
      setShift(shiftRes.data);
      setHeldBills(heldRes.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load POS status", "error");
    } finally {
      setShiftLoading(false);
    }
  }, [user, notify]);

  useEffect(() => {
    queueMicrotask(() => {
      loadShiftAndHeld();
    });
  }, [loadShiftAndHeld]);

  const addVariantToCart = useCallback(
    (product: { _id: string; title: string; images?: Array<{ url: string }> }, variant: ProductVariant) => {
      if (variant.stock <= 0) {
        playBeep(false);
        notify(`Out of stock: ${product.title} (${variant.sku})`, "error");
        return;
      }
      const { effective } = getEffectiveVariantPrice(variant);
      setItems((prev) => {
        const idx = prev.findIndex((i) => i.sku === variant.sku);
        if (idx >= 0) {
          if (prev[idx].qty >= variant.stock) {
            playBeep(false);
            notify(`Max available stock (${variant.stock}) reached for ${variant.sku}`, "error");
            return prev;
          }
          const next = [...prev];
          next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
          playBeep(true);
          return next;
        }
        playBeep(true);
        return [
          ...prev,
          {
            productId: product._id,
            title: product.title,
            imageUrl: product.images?.[0]?.url || "/demo/cap-towel.svg",
            sku: variant.sku,
            barcode: variant.barcode,
            color: variant.color,
            size: variant.size,
            unitPrice: effective,
            stock: variant.stock,
            qty: 1,
            lineDiscount: 0,
          },
        ];
      });
    },
    [notify]
  );

  const handleBarcodeLookup = useCallback(
    async (code: string) => {
      const q = code.trim();
      if (!q) return;
      try {
        const res = await apiFetch<{
          exactMatch: {
            productId: string;
            title: string;
            imageUrl: string;
            variant: ProductVariant;
          } | null;
          matches: Product[];
        }>(`/api/pos/lookup?q=${encodeURIComponent(q)}`);

        if (res.data.exactMatch) {
          addVariantToCart(
            {
              _id: res.data.exactMatch.productId,
              title: res.data.exactMatch.title,
              images: [{ url: res.data.exactMatch.imageUrl }],
            },
            res.data.exactMatch.variant
          );
          setSearchQuery("");
          setSearchResults([]);
        } else {
          setSearchResults(res.data.matches);
          if (res.data.matches.length === 0) {
            playBeep(false);
            notify(`No product found for "${q}"`, "error");
          }
        }
      } catch {
        // ignore lookup noise
      }
    },
    [addVariantToCart, notify]
  );

  // Live debounced search when typing manually
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) return;
    const t = setTimeout(async () => {
      try {
        const res = await apiFetch<{ matches: Product[] }>(
          `/api/pos/lookup?q=${encodeURIComponent(q)}`
        );
        setSearchResults(res.data.matches);
      } catch {
        setSearchResults([]);
      }
    }, 180);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Global USB / Bluetooth Keyboard-Wedge Barcode Scanner listener
  useEffect(() => {
    let buffer = "";
    let lastTime = 0;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "F2") {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }
      const target = e.target as HTMLElement | null;
      const isOtherInput =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA") &&
        target !== searchRef.current;

      const now = Date.now();
      if (now - lastTime > 80) buffer = "";
      lastTime = now;

      if (e.key === "Enter" && buffer.length >= 4 && !isOtherInput) {
        e.preventDefault();
        const scanned = buffer;
        buffer = "";
        handleBarcodeLookup(scanned);
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        buffer += e.key;
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleBarcodeLookup]);

  // Camera Scanner Lifecycle (@zxing/browser)
  useEffect(() => {
    if (!cameraOpen) return;
    let controls: { stop: () => void } | null = null;
    const reader = new BrowserMultiFormatReader();

    reader
      .decodeFromVideoDevice(undefined, videoRef.current || undefined, (res) => {
        if (res) {
          const text = res.getText();
          setCameraOpen(false);
          handleBarcodeLookup(text);
        }
      })
      .then((c) => {
        controls = c;
      })
      .catch(() => {
        notify("Camera access denied or unavailable", "error");
        setCameraOpen(false);
      });

    return () => {
      controls?.stop();
    };
  }, [cameraOpen, handleBarcodeLookup, notify]);

  // Customer search lookup
  useEffect(() => {
    const q = customerName.trim() || customerPhone.trim();
    if (q.length < 3 || selectedCustomer) return;
    const t = setTimeout(async () => {
      try {
        const res = await apiFetch<UserProfile[]>(
          `/api/pos/customers?q=${encodeURIComponent(q)}`
        );
        setCustomerMatches(res.data);
      } catch {
        setCustomerMatches([]);
      }
    }, 220);
    return () => clearTimeout(t);
  }, [customerName, customerPhone, selectedCustomer]);

  // Totals & Payment Calculations
  const subtotal = useMemo(
    () =>
      items.reduce(
        (acc, i) => acc + Math.max(0, i.unitPrice * i.qty - (i.lineDiscount || 0)),
        0
      ),
    [items]
  );

  const discountValNum = Math.max(0, Number(discountValue || 0));
  const discountAmount = useMemo(() => {
    const raw =
      discountType === "percent"
        ? (subtotal * Math.min(100, discountValNum)) / 100
        : discountValNum;
    return Math.min(subtotal, Math.round(raw * 100) / 100);
  }, [subtotal, discountType, discountValNum]);

  const netTotal = subtotal - discountAmount;
  const grandTotal = Math.max(0, Math.round(netTotal));
  const rounding = Math.round((grandTotal - netTotal) * 100) / 100;
  const dueToCollect = collectDue && selectedCustomer ? selectedCustomer.dueBalance || 0 : 0;
  const totalPayable = grandTotal + dueToCollect;

  const cashNum = Math.max(0, Number(cash || 0));
  const bkashNum = Math.max(0, Number(bkash || 0));
  const nagadNum = Math.max(0, Number(nagad || 0));
  const cardNum = Math.max(0, Number(card || 0));
  const paidSum = cashNum + bkashNum + nagadNum + cardNum;
  const remaining = Math.round((totalPayable - paidSum) * 100) / 100;

  function fillTotalToCash() {
    const nonCash = bkashNum + nagadNum + cardNum;
    setCash(String(Math.max(0, totalPayable - nonCash)));
  }

  function clearBill() {
    setItems([]);
    setDiscountValue("0");
    setCash("0");
    setBkash("0");
    setNagad("0");
    setCard("0");
    setAllowDue(false);
    setCollectDue(false);
    setSelectedCustomer(null);
    setCustomerPhone("");
    setCustomerName("");
    searchRef.current?.focus();
  }

  async function handleOpenShift(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiFetch<ShiftRecord>("/api/pos/shift/open", {
        method: "POST",
        body: JSON.stringify({ openingFloat: Number(openFloatInput || 0) }),
      });
      setShift(res.data);
      notify("Shift opened! Register ready.", "success");
      setTimeout(() => searchRef.current?.focus(), 100);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to open shift", "error");
    }
  }

  async function handleCloseShift(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiFetch<ShiftRecord>("/api/pos/shift/close", {
        method: "POST",
        body: JSON.stringify({ countedCash: Number(countedCashInput || 0) }),
      });
      setCloseShiftOpen(false);
      setShift(null);
      notify(
        `Shift closed. Variance: ${formatBdtDecimals(res.data.variance || 0)}`,
        "info"
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to close shift", "error");
    }
  }

  async function handleHoldBill() {
    if (items.length === 0) return;
    const label = customerName.trim() || customerPhone.trim() || `Bill #${heldBills.length + 1}`;
    try {
      await apiFetch("/api/pos/held", {
        method: "POST",
        body: JSON.stringify({
          label,
          items: items.map((i) => ({
            productId: i.productId,
            sku: i.sku,
            qty: i.qty,
            lineDiscount: i.lineDiscount,
          })),
          customerPhone,
          customerName,
          discountType,
          discountValue: discountValNum,
        }),
      });
      clearBill();
      const heldRes = await apiFetch<HeldBill[]>("/api/pos/held");
      setHeldBills(heldRes.data);
      notify(`Held bill "${label}"`, "info");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to hold bill", "error");
    }
  }

  async function handleRecallBill(bill: HeldBill) {
    try {
      const loadedItems: PosCartItem[] = [];
      for (const h of bill.items) {
        const res = await apiFetch<{
          exactMatch: { productId: string; title: string; imageUrl: string; variant: ProductVariant } | null;
        }>(`/api/pos/lookup?q=${encodeURIComponent(h.sku)}`);
        if (res.data.exactMatch) {
          const { variant, title, imageUrl, productId } = res.data.exactMatch;
          const { effective } = getEffectiveVariantPrice(variant);
          loadedItems.push({
            productId,
            title,
            imageUrl,
            sku: variant.sku,
            barcode: variant.barcode,
            color: variant.color,
            size: variant.size,
            unitPrice: effective,
            stock: variant.stock,
            qty: h.qty,
            lineDiscount: h.lineDiscount || 0,
          });
        }
      }
      setItems(loadedItems);
      setDiscountType(bill.discountType);
      setDiscountValue(String(bill.discountValue || 0));
      setCustomerName(bill.customerName || "");
      setCustomerPhone(bill.customerPhone || "");
      await apiFetch(`/api/pos/held/${bill._id}`, { method: "DELETE" });
      setHeldBills((prev) => prev.filter((b) => b._id !== bill._id));
      setRecallOpen(false);
      notify(`Recalled "${bill.label}"`, "success");
    } catch {
      notify("Failed to recall held bill", "error");
    }
  }

  async function handleConfirmPayment() {
    if (items.length === 0 && !collectDue) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<SaleRecord>("/api/pos/checkout", {
        method: "POST",
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.productId,
            sku: i.sku,
            qty: i.qty,
            lineDiscount: i.lineDiscount,
          })),
          discountType,
          discountValue: discountValNum,
          payments: {
            cash: cashNum,
            bkash: bkashNum,
            nagad: nagadNum,
            card: cardNum,
          },
          allowDue,
          collectDue,
          customerId: selectedCustomer?._id,
          customerPhone: customerPhone.trim() || undefined,
          customerName: customerName.trim() || undefined,
        }),
      });
      setLastReceipt(res.data);
      setReceiptModalOpen(true);
      clearBill();
      await loadShiftAndHeld();
      notify(`Sale ${res.data.invoiceNo} completed!`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Checkout failed", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-zinc-900">
      {/* Top Shift & Action Header (hidden when printing thermal receipt) */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 py-2.5 shadow-2xs print:hidden">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 font-bold text-zinc-700 hover:bg-zinc-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Dashboard</span>
          </Link>

          {shift ? (
            <>
              <span className="inline-flex items-center gap-1.5 font-bold text-zinc-900">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Shift Active
              </span>
              <span className="text-zinc-500">
                Opening Float:{" "}
                <strong className="tabular-nums text-zinc-900">
                  {formatBdtDecimals(shift.openingFloat)}
                </strong>
              </span>
              <span className="hidden sm:inline text-zinc-500">
                Started{" "}
                {new Date(shift.openedAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-bold text-amber-600">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Shift Closed
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/sales"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
          >
            <History className="h-3.5 w-3.5" />
            <span>Sales History</span>
          </Link>

          {shift && (
            <button
              type="button"
              onClick={() => {
                setCountedCashInput(
                  String(Math.round((shift.openingFloat + shift.totals.cash) * 100) / 100)
                );
                setCloseShiftOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
            >
              <span>Close Shift</span>
            </button>
          )}
        </div>
      </header>

      {/* Mobile View Switcher */}
      <div className="grid grid-cols-2 border-b border-zinc-200 bg-white p-1.5 lg:hidden print:hidden">
        <button
          type="button"
          onClick={() => setMobilePane("cart")}
          className={`rounded-lg py-2 text-xs font-bold ${
            mobilePane === "cart" ? "bg-emerald-600 text-white" : "text-zinc-600"
          }`}
        >
          Cart ({items.reduce((a, b) => a + b.qty, 0)})
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("pay")}
          className={`rounded-lg py-2 text-xs font-bold ${
            mobilePane === "pay" ? "bg-emerald-600 text-white" : "text-zinc-600"
          }`}
        >
          Payment ({formatBdtDecimals(totalPayable)})
        </button>
      </div>

      {/* Main 65 / 35 Dual-Pane POS Grid */}
      <div className="grid flex-1 grid-cols-1 gap-4 p-3 sm:p-4 lg:grid-cols-12 print:hidden">
        {/* LEFT PANE: Search, Barcode Scanner & Cart Table */}
        <div
          className={`flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs lg:col-span-8 ${
            mobilePane === "pay" ? "hidden lg:flex" : "flex"
          }`}
        >
          <div>
            {/* Search & Scanner Bar */}
            <div className="relative flex gap-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleBarcodeLookup(searchQuery);
                }}
                className="relative flex-1"
              >
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  ref={searchRef}
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    if (!val.trim()) setSearchResults([]);
                  }}
                  placeholder="Search by product name, SKU, or scan barcode..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 py-3 pl-10 pr-4 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-sky-500 focus:bg-white focus:outline-none"
                />
              </form>
              <button
                type="button"
                onClick={() => setCameraOpen(true)}
                title="Scan Barcode with Camera"
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-xs font-bold text-zinc-700 hover:bg-zinc-100"
              >
                <Camera className="h-4 w-4 text-sky-600" />
                <span className="hidden sm:inline">Scan</span>
              </button>

              {/* Search Dropdown Results */}
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-80 overflow-y-auto rounded-xl border border-zinc-200 bg-white shadow-2xl">
                  {searchResults.map((p) => (
                    <div
                      key={p._id}
                      className="border-b border-zinc-100 p-3 last:border-0 hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={optimizeWebpUrl(p.images[0]?.url, 100)}
                          alt={p.title}
                          className="h-10 w-10 rounded-lg bg-zinc-50 object-contain"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-zinc-900">{p.title}</p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {p.variants.map((v) => {
                              const { effective } = getEffectiveVariantPrice(v);
                              return (
                                <button
                                  key={v.sku}
                                  type="button"
                                  disabled={v.stock <= 0}
                                  onClick={() => {
                                    addVariantToCart(p, v);
                                    setSearchQuery("");
                                    setSearchResults([]);
                                    searchRef.current?.focus();
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-800 hover:border-sky-400 hover:bg-sky-50 disabled:opacity-40"
                                >
                                  <span>
                                    {[v.color, v.size].filter(Boolean).join(" / ") || v.sku}
                                  </span>
                                  <span className="font-bold text-emerald-700">
                                    ৳{effective}
                                  </span>
                                  <span className="text-[10px] text-zinc-400">
                                    (Stock {v.stock})
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Cart Items List */}
            <div className="mt-4 overflow-x-auto">
              {items.length === 0 ? (
                <div className="flex h-64 items-center justify-center text-sm text-zinc-400 lg:h-96">
                  No items yet. Search a product or scan its barcode to add it.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-zinc-200 text-xs font-bold uppercase text-zinc-500">
                      <th className="py-2.5">Product</th>
                      <th className="py-2.5 text-right">Price</th>
                      <th className="py-2.5 text-center">Qty</th>
                      <th className="py-2.5 text-right">Total</th>
                      <th className="py-2.5 w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {items.map((item) => {
                      const lineTotal = item.unitPrice * item.qty - item.lineDiscount;
                      return (
                        <tr key={item.sku}>
                          <td className="py-3 pr-2">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={optimizeWebpUrl(item.imageUrl, 80)}
                                alt={item.title}
                                className="h-10 w-10 rounded-lg bg-zinc-50 object-contain"
                              />
                              <div>
                                <div className="font-semibold text-zinc-900">{item.title}</div>
                                <div className="text-[11px] text-zinc-500">
                                  {[item.color, item.size, item.sku].filter(Boolean).join(" • ")}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 text-right tabular-nums font-medium">
                            {formatBdtDecimals(item.unitPrice)}
                          </td>
                          <td className="py-3 text-center">
                            <div className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50">
                              <button
                                type="button"
                                onClick={() =>
                                  setItems((prev) =>
                                    prev
                                      .map((x) =>
                                        x.sku === item.sku ? { ...x, qty: x.qty - 1 } : x
                                      )
                                      .filter((x) => x.qty > 0)
                                  )
                                }
                                className="p-1.5 hover:text-rose-600"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-8 text-center text-xs font-bold tabular-nums">
                                {item.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setItems((prev) =>
                                    prev.map((x) =>
                                      x.sku === item.sku
                                        ? { ...x, qty: Math.min(x.stock, x.qty + 1) }
                                        : x
                                    )
                                  )
                                }
                                className="p-1.5 hover:text-emerald-600"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                          <td className="py-3 text-right tabular-nums font-bold text-zinc-950">
                            {formatBdtDecimals(lineTotal)}
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setItems((prev) => prev.filter((x) => x.sku !== item.sku))
                              }
                              className="text-zinc-400 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Bottom Total & Hold / Recall / Clear Controls */}
          <div className="mt-4 space-y-3 border-t border-zinc-200 pt-3">
            <div className="flex items-center justify-between rounded-xl bg-zinc-100 px-4 py-3">
              <span className="text-base font-bold text-zinc-800">Total</span>
              <span className="text-2xl font-extrabold tabular-nums text-zinc-950">
                {formatBdtDecimals(grandTotal)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={items.length === 0}
                onClick={handleHoldBill}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white py-2.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
              >
                <PauseCircle className="h-4 w-4" />
                <span>Hold</span>
              </button>
              <button
                type="button"
                onClick={() => setRecallOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white py-2.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
              >
                <PlayCircle className="h-4 w-4" />
                <span>Recall ({heldBills.length})</span>
              </button>
              <button
                type="button"
                onClick={clearBill}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
              >
                <X className="h-4 w-4" />
                <span>Clear</span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PANE: Split Payments, Discount, Due, Customer & Confirm */}
        <div
          className={`flex flex-col justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs lg:col-span-4 ${
            mobilePane === "cart" ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="space-y-3">
            {/* Cash + Fill Total */}
            <div className="flex items-center gap-2">
              <div className="flex flex-1 items-center gap-2 rounded-xl border border-zinc-200 bg-slate-50 px-3 py-2.5">
                <span className="rounded bg-emerald-600 p-1 text-white">
                  <Wallet className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs font-bold text-zinc-700">Cash :</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={cash}
                  onChange={(e) => setCash(e.target.value)}
                  className="w-full bg-transparent text-right text-sm font-bold tabular-nums text-zinc-900 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={fillTotalToCash}
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
              >
                Fill total
              </button>
            </div>

            {/* bKash & Nagad */}
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-slate-50 px-3 py-2.5">
                <span className="rounded bg-pink-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  b
                </span>
                <span className="text-xs font-bold text-zinc-700">bKash :</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={bkash}
                  onChange={(e) => setBkash(e.target.value)}
                  className="w-full bg-transparent text-right text-sm font-bold tabular-nums text-zinc-900 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-slate-50 px-3 py-2.5">
                <span className="rounded bg-orange-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  N
                </span>
                <span className="text-xs font-bold text-zinc-700">Nagad :</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={nagad}
                  onChange={(e) => setNagad(e.target.value)}
                  className="w-full bg-transparent text-right text-sm font-bold tabular-nums text-zinc-900 focus:outline-none"
                />
              </div>
            </div>

            {/* Card */}
            <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-slate-50 px-3 py-2.5">
              <span className="rounded bg-blue-900 p-1 text-white">
                <CreditCard className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-bold text-zinc-700">Card :</span>
              <input
                type="number"
                min="0"
                step="any"
                value={card}
                onChange={(e) => setCard(e.target.value)}
                className="w-full bg-transparent text-right text-sm font-bold tabular-nums text-zinc-900 focus:outline-none"
              />
            </div>

            {/* Discount Row */}
            <div className="flex items-center gap-2 pt-1">
              <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                D
              </span>
              <span className="text-xs font-bold text-zinc-700">Discount</span>
              <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setDiscountType("percent")}
                  className={`rounded-md px-2 py-1 ${
                    discountType === "percent" ? "bg-white text-zinc-900 shadow-2xs" : "text-zinc-500"
                  }`}
                >
                  %
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountType("flat")}
                  className={`rounded-md px-2 py-1 ${
                    discountType === "flat" ? "bg-white text-zinc-900 shadow-2xs" : "text-zinc-500"
                  }`}
                >
                  ৳
                </button>
              </div>
              <input
                type="number"
                min="0"
                step="any"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-right text-sm font-bold tabular-nums focus:border-sky-500 focus:outline-none"
              />
            </div>

            {/* Due & Collect Due Card */}
            <div className="rounded-xl border border-zinc-200 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    D
                  </span>
                  <span className="text-xs font-bold text-zinc-800">Due / Credit</span>
                </div>
                <div className="flex items-center gap-3">
                  <Switch
                    isSelected={allowDue}
                    onChange={setAllowDue}
                    size="sm"
                  >
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                    <Switch.Content className="text-[11px] font-semibold text-zinc-700">
                      Allow due
                    </Switch.Content>
                  </Switch>
                  {selectedCustomer && selectedCustomer.dueBalance > 0 && (
                    <Switch
                      isSelected={collectDue}
                      onChange={setCollectDue}
                      size="sm"
                    >
                      <Switch.Control>
                        <Switch.Thumb />
                      </Switch.Control>
                      <Switch.Content className="text-[11px] font-bold text-emerald-700">
                        Collect ৳{selectedCustomer.dueBalance}
                      </Switch.Content>
                    </Switch>
                  )}
                </div>
              </div>
              <p className="mt-1.5 text-[11px] text-zinc-500">
                {selectedCustomer
                  ? `${selectedCustomer.name} • Previous Due: ${formatBdtDecimals(
                      selectedCustomer.dueBalance || 0
                    )}`
                  : "Identify a customer below to record or collect earlier dues."}
              </p>
            </div>

            {/* Summary Breakdown */}
            <div className="space-y-1.5 rounded-xl bg-slate-100/80 p-3.5 text-xs">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="font-bold tabular-nums">{formatBdtDecimals(subtotal)}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Discount</span>
                <span className="font-bold tabular-nums">{formatBdtDecimals(discountAmount)}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Round</span>
                <span className="font-bold tabular-nums">{formatBdtDecimals(rounding)}</span>
              </div>
              {dueToCollect > 0 && (
                <div className="flex justify-between text-sky-700">
                  <span>Collect Earlier Due</span>
                  <span className="font-bold tabular-nums">+{formatBdtDecimals(dueToCollect)}</span>
                </div>
              )}
            </div>

            {/* Remaining / Change Highlight */}
            <div
              className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-extrabold ${
                remaining > 0
                  ? "bg-amber-50 text-amber-800"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              <span>{remaining < 0 ? "Change Return" : "Remaining"}</span>
              <span className="tabular-nums text-sm">
                {formatBdtDecimals(Math.abs(remaining))}
              </span>
            </div>

            {/* Customer Phone & Name Lookup */}
            <div className="relative grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-700">
                  Customer&apos;s Number
                </label>
                <div className="flex items-center rounded-xl border border-zinc-200 px-2.5 py-2 text-xs">
                  <span className="mr-1.5 border-r border-zinc-200 pr-1.5 font-bold text-zinc-500">
                    +880
                  </span>
                  <input
                    value={customerPhone}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedCustomer(null);
                      setCustomerPhone(val);
                      if (val.trim().length < 3 && customerName.trim().length < 3) {
                        setCustomerMatches([]);
                      }
                    }}
                    placeholder="1XXX-XXXXXX"
                    className="w-full bg-transparent focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-zinc-700">
                  Customer&apos;s Name
                </label>
                <input
                  value={customerName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedCustomer(null);
                    setCustomerName(val);
                    if (val.trim().length < 3 && customerPhone.trim().length < 3) {
                      setCustomerMatches([]);
                    }
                  }}
                  placeholder="Search by name or phone"
                  className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs focus:border-sky-500 focus:outline-none"
                />
              </div>

              {customerMatches.length > 0 && (
                <div className="absolute bottom-full left-0 right-0 z-30 mb-1 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl">
                  {customerMatches.map((c) => (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => {
                        setSelectedCustomer(c);
                        setCustomerName(c.name);
                        setCustomerPhone((c.phone || "").replace("+880", ""));
                        setCustomerMatches([]);
                      }}
                      className="flex w-full items-center justify-between border-b border-zinc-100 px-3 py-2 text-left text-xs hover:bg-sky-50"
                    >
                      <span className="flex items-center gap-1.5 font-bold text-zinc-900">
                        <UserCheck className="h-3.5 w-3.5 text-sky-600" />
                        {c.name} ({c.phone})
                      </span>
                      {c.dueBalance > 0 && (
                        <span className="font-bold text-rose-600">
                          Due {formatBdtDecimals(c.dueBalance)}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={submitting || !shift || (items.length === 0 && !collectDue)}
            onClick={handleConfirmPayment}
            className="flex w-full items-center justify-between rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <span>{submitting ? "Processing..." : "Confirm payment"}</span>
            <span className="tabular-nums">{formatBdtDecimals(totalPayable)}</span>
          </button>
        </div>
      </div>

      {/* Open Shift Blocking Modal */}
      <Modal.Backdrop isOpen={!shiftLoading && !shift}>
        <Modal.Container>
          <Modal.Dialog className="max-w-md rounded-2xl bg-white p-6">
            <Modal.Header>
              <Modal.Heading className="text-lg font-extrabold text-zinc-900">
                Open POS Register Shift
              </Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <form onSubmit={handleOpenShift} className="mt-3 space-y-4">
                <p className="text-xs text-zinc-500">
                  Enter the opening cash float in your drawer before ringing up sales.
                </p>
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-700">
                    Opening Cash Float (৳)
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="any"
                    value={openFloatInput}
                    onChange={(e) => setOpenFloatInput(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-base font-bold tabular-nums focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div className="flex gap-2.5">
                  <Link
                    href="/admin"
                    className="flex-1 rounded-xl border border-zinc-300 py-2.5 text-center text-xs font-bold text-zinc-700"
                  >
                    Back to Admin
                  </Link>
                  <button
                    type="submit"
                    className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    Start Shift
                  </button>
                </div>
              </form>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* Close Shift Reconciliation Modal */}
      <Modal.Backdrop isOpen={closeShiftOpen} onOpenChange={setCloseShiftOpen}>
        <Modal.Container>
          <Modal.Dialog className="max-w-md rounded-2xl bg-white p-6">
            <Modal.Header>
              <Modal.Heading className="text-lg font-extrabold text-zinc-900">
                Close Active Shift
              </Modal.Heading>
              <Modal.CloseTrigger />
            </Modal.Header>
            <Modal.Body>
              {shift && (
                <form onSubmit={handleCloseShift} className="mt-2 space-y-4">
                  <div className="space-y-1.5 rounded-xl bg-zinc-50 p-3.5 text-xs">
                    <div className="flex justify-between">
                      <span>Opening Float</span>
                      <span className="font-bold">{formatBdtDecimals(shift.openingFloat)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Cash Sales Collected</span>
                      <span className="font-bold">{formatBdtDecimals(shift.totals.cash)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>bKash / Nagad / Card</span>
                      <span className="font-bold">
                        {formatBdtDecimals(
                          shift.totals.bkash + shift.totals.nagad + shift.totals.card
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-zinc-200 pt-1.5 text-sm font-extrabold text-zinc-900">
                      <span>Expected Cash in Drawer</span>
                      <span>
                        {formatBdtDecimals(shift.openingFloat + shift.totals.cash)}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-zinc-700">
                      Actual Counted Cash (৳)
                    </label>
                    <input
                      required
                      type="number"
                      min="0"
                      step="any"
                      value={countedCashInput}
                      onChange={(e) => setCountedCashInput(e.target.value)}
                      className="w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-base font-bold tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-rose-600 py-3 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    Confirm &amp; Close Shift
                  </button>
                </form>
              )}
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* Recall Held Bills Modal */}
      <Modal.Backdrop isOpen={recallOpen} onOpenChange={setRecallOpen}>
        <Modal.Container>
          <Modal.Dialog className="max-w-md rounded-2xl bg-white p-6">
            <Modal.Header>
              <Modal.Heading className="text-lg font-extrabold text-zinc-900">
                Recall Held Bills
              </Modal.Heading>
              <Modal.CloseTrigger />
            </Modal.Header>
            <Modal.Body>
              {heldBills.length === 0 ? (
                <p className="py-6 text-center text-sm text-zinc-500">No held bills right now.</p>
              ) : (
                <div className="mt-2 space-y-2.5">
                  {heldBills.map((b) => (
                    <div
                      key={b._id}
                      className="flex items-center justify-between rounded-xl border border-zinc-200 p-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-zinc-900">{b.label}</p>
                        <p className="text-xs text-zinc-500">
                          {b.items.reduce((a, x) => a + x.qty, 0)} items •{" "}
                          {new Date(b.createdAt).toLocaleTimeString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRecallBill(b)}
                        className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* Camera Barcode Scanner Modal */}
      <Modal.Backdrop isOpen={cameraOpen} onOpenChange={setCameraOpen}>
        <Modal.Container>
          <Modal.Dialog className="max-w-md rounded-2xl bg-white p-5">
            <Modal.Header>
              <Modal.Heading className="text-base font-extrabold text-zinc-900">
                Camera Barcode Scanner
              </Modal.Heading>
              <Modal.CloseTrigger />
            </Modal.Header>
            <Modal.Body>
              <video
                ref={videoRef}
                className="mt-2 aspect-video w-full rounded-xl bg-black object-cover"
              />
              <p className="mt-2 text-center text-xs text-zinc-500">
                Point camera at EAN-13 or Code128 product barcode.
              </p>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* Receipt Print Ready Modal */}
      <Modal.Backdrop isOpen={receiptModalOpen} onOpenChange={setReceiptModalOpen}>
        <Modal.Container>
          <Modal.Dialog className="max-w-sm rounded-2xl bg-white p-6 text-center">
            <Modal.Header>
              <Modal.Heading className="text-lg font-extrabold text-zinc-900">
                Payment Confirmed
              </Modal.Heading>
              <Modal.CloseTrigger />
            </Modal.Header>
            <Modal.Body>
              {lastReceipt && (
                <div className="space-y-4">
                  <p className="text-xs text-zinc-500">
                    Invoice <strong className="font-mono text-zinc-900">{lastReceipt.invoiceNo}</strong>
                  </p>
                  <div className="rounded-xl bg-emerald-50 p-3 text-lg font-extrabold text-emerald-700">
                    {formatBdtDecimals(lastReceipt.grandTotal)}
                  </div>
                  {lastReceipt.payments.changeGiven > 0 && (
                    <p className="text-sm font-bold text-amber-700">
                      Return Change: {formatBdtDecimals(lastReceipt.payments.changeGiven)}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 py-2.5 text-xs font-bold text-white"
                    >
                      <Printer className="h-4 w-4" />
                      <span>Print 80mm Receipt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReceiptModalOpen(false);
                        searchRef.current?.focus();
                      }}
                      className="flex-1 rounded-xl border border-zinc-300 py-2.5 text-xs font-bold text-zinc-700"
                    >
                      New Sale
                    </button>
                  </div>
                </div>
              )}
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* Printable 80mm Receipt Component */}
      <PosThermalReceipt sale={lastReceipt} />
    </div>
  );
}
