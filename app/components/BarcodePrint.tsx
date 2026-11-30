"use client";

import React, { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";
import { formatBdt, formatBdtDecimals } from "../lib/format";
import type { SaleRecord } from "../lib/api";

export function BarcodeSvg({
  value,
  height = 42,
  width = 1.6,
  displayValue = true,
  className = "",
}: {
  value: string;
  height?: number;
  width?: number;
  displayValue?: boolean;
  className?: string;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      const format = /^\d{13}$/.test(value) ? "EAN13" : "CODE128";
      JsBarcode(svgRef.current, value, {
        format,
        height,
        width,
        displayValue,
        fontSize: 11,
        margin: 4,
        background: "#ffffff",
        lineColor: "#111827",
      });
    } catch {
      try {
        JsBarcode(svgRef.current, value, {
          format: "CODE128",
          height,
          width,
          displayValue,
          fontSize: 11,
          margin: 4,
        });
      } catch {
        // invalid barcode string ignored
      }
    }
  }, [value, height, width, displayValue]);

  if (!value) return null;
  return <svg ref={svgRef} className={className} />;
}

export interface StickerItem {
  title: string;
  sku: string;
  barcode: string;
  color?: string;
  size?: string;
  price: number;
  copies: number;
}

export function BarcodeStickerPrintSheet({ items }: { items: StickerItem[] }) {
  const expanded = items.flatMap((item) =>
    Array.from({ length: Math.max(1, item.copies) }, (_, idx) => ({
      ...item,
      key: `${item.sku}-${idx}`,
    }))
  );

  return (
    <div className="hidden print:block bg-white p-2 text-zinc-950">
      <div className="grid grid-cols-3 gap-2">
        {expanded.map((label) => (
          <div
            key={label.key}
            className="flex flex-col items-center justify-between rounded border border-dashed border-zinc-400 p-2 text-center break-inside-avoid"
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-800">
              Babyzee BD
            </span>
            <p className="line-clamp-1 text-[11px] font-semibold text-zinc-900">{label.title}</p>
            <p className="text-[10px] text-zinc-600">
              {[label.color, label.size, label.sku].filter(Boolean).join(" • ")}
            </p>
            <BarcodeSvg value={label.barcode || label.sku} height={34} width={1.3} />
            <span className="text-xs font-extrabold text-zinc-950">{formatBdt(label.price)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PosThermalReceipt({ sale }: { sale: SaleRecord | null }) {
  if (!sale) return null;
  return (
    <div className="hidden print:block mx-auto w-[80mm] bg-white p-3 font-mono text-[11px] leading-tight text-black">
      <div className="border-b border-dashed border-black pb-2 text-center">
        <div className="text-base font-extrabold tracking-wide">BABYZEE BD</div>
        <div className="text-[10px]">100% Authentic Baby Care &amp; Essentials</div>
        <div className="text-[10px]">babyzeebd.com</div>
      </div>

      <div className="my-2 space-y-0.5 border-b border-dashed border-black pb-2 text-[10px]">
        <div className="flex justify-between">
          <span>Invoice:</span>
          <span className="font-bold">{sale.invoiceNo}</span>
        </div>
        <div className="flex justify-between">
          <span>Date:</span>
          <span>{new Date(sale.createdAt).toLocaleString("en-BD")}</span>
        </div>
        <div className="flex justify-between">
          <span>Channel:</span>
          <span className="uppercase">{sale.channel}</span>
        </div>
        {sale.customerSnapshot?.name && (
          <div className="flex justify-between">
            <span>Customer:</span>
            <span>
              {sale.customerSnapshot.name} {sale.customerSnapshot.phone || ""}
            </span>
          </div>
        )}
      </div>

      <table className="w-full border-b border-dashed border-black pb-2 text-[10px]">
        <thead>
          <tr className="border-b border-black text-left">
            <th className="py-1">Item</th>
            <th className="py-1 text-right">Qty</th>
            <th className="py-1 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {sale.items.map((item, idx) => (
            <tr key={`${item.sku}-${idx}`}>
              <td className="py-1 pr-1">
                <div className="font-semibold">{item.title}</div>
                <div className="text-[9px]">
                  {[item.color, item.size].filter(Boolean).join("/")} @{item.unitPrice}
                </div>
              </td>
              <td className="py-1 text-right align-top">{item.qty}</td>
              <td className="py-1 text-right align-top">{item.lineTotal.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="my-2 space-y-0.5 border-b border-dashed border-black pb-2 text-[10px]">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatBdtDecimals(sale.subtotal)}</span>
        </div>
        {sale.discountAmount > 0 && (
          <div className="flex justify-between">
            <span>Discount</span>
            <span>-{formatBdtDecimals(sale.discountAmount)}</span>
          </div>
        )}
        {sale.rounding !== 0 && (
          <div className="flex justify-between">
            <span>Rounding</span>
            <span>{sale.rounding.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between text-xs font-extrabold">
          <span>GRAND TOTAL</span>
          <span>{formatBdtDecimals(sale.grandTotal)}</span>
        </div>
        <div className="flex justify-between pt-1">
          <span>Paid ({[
            sale.payments.cash > 0 ? `Cash ${sale.payments.cash}` : "",
            sale.payments.bkash > 0 ? `bKash ${sale.payments.bkash}` : "",
            sale.payments.nagad > 0 ? `Nagad ${sale.payments.nagad}` : "",
            sale.payments.card > 0 ? `Card ${sale.payments.card}` : "",
          ].filter(Boolean).join(", ")})</span>
          <span>{formatBdtDecimals(sale.payments.paidTotal)}</span>
        </div>
        {sale.payments.changeGiven > 0 && (
          <div className="flex justify-between">
            <span>Change</span>
            <span>{formatBdtDecimals(sale.payments.changeGiven)}</span>
          </div>
        )}
        {sale.payments.dueAmount > 0 && (
          <div className="flex justify-between font-bold">
            <span>Due Recorded</span>
            <span>{formatBdtDecimals(sale.payments.dueAmount)}</span>
          </div>
        )}
      </div>

      <div className="flex flex-col items-center pt-1 text-center">
        <BarcodeSvg value={sale.invoiceNo} height={28} width={1.1} />
        <p className="mt-1 text-[9px]">Thank you for shopping with Babyzee BD!</p>
      </div>
    </div>
  );
}
