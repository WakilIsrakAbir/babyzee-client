"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Modal, Switch } from "@heroui/react";
import {
  Barcode,
  Download,
  ImagePlus,
  Percent,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  apiFetch,
  Category,
  getExcelExportUrl,
  Product,
  ProductImage,
  ProductVariant,
  uploadProductImages,
} from "../../lib/api";
import { formatBdt, optimizeWebpUrl } from "../../lib/format";
import { useStore } from "../../lib/store";
import { BarcodeStickerPrintSheet, BarcodeSvg, StickerItem } from "../../components/BarcodePrint";

const EMPTY_VARIANT: ProductVariant = {
  sku: "",
  barcode: "",
  color: "",
  colorHex: "#F472B6",
  size: "",
  costPrice: 0,
  regularPrice: 0,
  salePrice: undefined,
  stock: 10,
};

export default function AdminProductsPage() {
  const { user, notify } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  // Add/Edit Product Modal State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [titleBn, setTitleBn] = useState("");
  const [brand, setBrand] = useState("Babyzee");
  const [categoryId, setCategoryId] = useState("");
  const [subCategoryId, setSubCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [isDeal, setIsDeal] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([{ ...EMPTY_VARIANT }]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Bulk Discount Modal
  const [discountOpen, setDiscountOpen] = useState(false);
  const [bulkCatId, setBulkCatId] = useState("");
  const [bulkPct, setBulkPct] = useState("15");

  // Barcode Sticker Print State
  const [stickers, setStickers] = useState<StickerItem[]>([]);
  const [barcodeModalOpen, setBarcodeModalOpen] = useState(false);

  // Quick Category Modal State
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catName, setCatName] = useState("");
  const [catNameBn, setCatNameBn] = useState("");
  const [catParentId, setCatParentId] = useState("");
  const [imageUrlInput, setImageUrlInput] = useState("");

  const loadData = useCallback(async () => {
    if (user?.role !== "admin") return;
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        apiFetch<Product[]>(`/api/admin/products${q ? `?q=${encodeURIComponent(q)}` : ""}`),
        apiFetch<Category[]>("/api/admin/categories"),
      ]);
      setProducts(prodRes.data);
      setCategories(catRes.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load products", "error");
    } finally {
      setLoading(false);
    }
  }, [q, user, notify]);

  useEffect(() => {
    queueMicrotask(() => {
      loadData();
    });
  }, [loadData]);

  const topCategories = categories.filter((c) => !c.parentId);
  const subCategories = categories.filter((c) => c.parentId === categoryId);

  function openNewProduct() {
    setEditingId(null);
    setTitle("");
    setTitleBn("");
    setBrand("Babyzee");
    setCategoryId(topCategories[0]?._id || "");
    setSubCategoryId("");
    setDescription("");
    setIsDeal(false);
    setIsFeatured(false);
    setImages([]);
    setVariants([{ ...EMPTY_VARIANT, sku: `BZ-${Date.now().toString().slice(-5)}` }]);
    setEditorOpen(true);
  }

  function openEditProduct(p: Product) {
    setEditingId(p._id);
    setTitle(p.title);
    setTitleBn(p.titleBn || "");
    setBrand(p.brand || "Babyzee");
    setCategoryId(typeof p.categoryId === "object" ? p.categoryId._id : p.categoryId);
    setSubCategoryId(
      p.subCategoryId
        ? typeof p.subCategoryId === "object"
          ? p.subCategoryId._id
          : p.subCategoryId
        : ""
    );
    setDescription(p.description || "");
    setIsDeal(p.isDeal);
    setIsFeatured(p.isFeatured);
    setImages(p.images || []);
    setVariants(p.variants.length ? p.variants : [{ ...EMPTY_VARIANT }]);
    setEditorOpen(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploaded = await uploadProductImages(files);
      setImages((prev) => [...prev, ...uploaded.map((u) => ({ ...u, alt: title }))]);
      notify(`${uploaded.length} WebP image(s) uploaded to Cloudinary`, "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function generateBarcodeForRow(idx: number) {
    try {
      const res = await apiFetch<{ barcode: string }>("/api/admin/products/generate-barcode", {
        method: "POST",
      });
      setVariants((prev) =>
        prev.map((v, i) => (i === idx ? { ...v, barcode: res.data.barcode } : v))
      );
    } catch {
      notify("Failed to generate barcode", "error");
    }
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title,
        titleBn,
        brand,
        categoryId,
        subCategoryId: subCategoryId || null,
        description,
        isDeal,
        isFeatured,
        images,
        variants: variants.map((v) => ({
          ...v,
          costPrice: Number(v.costPrice),
          regularPrice: Number(v.regularPrice),
          salePrice:
            v.salePrice !== undefined && v.salePrice !== null && String(v.salePrice) !== ""
              ? Number(v.salePrice)
              : null,
          stock: Number(v.stock),
        })),
      };

      if (editingId) {
        await apiFetch(`/api/admin/products/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify("Product updated", "success");
      } else {
        await apiFetch("/api/admin/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("Product created", "success");
      }
      setEditorOpen(false);
      loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProduct(p: Product) {
    if (!confirm(`Delete "${p.title}" and remove its Cloudinary images?`)) return;
    try {
      await apiFetch(`/api/admin/products/${p._id}`, { method: "DELETE" });
      notify("Product deleted", "info");
      loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Delete failed", "error");
    }
  }

  async function handleBulkDiscount(clearDiscount: boolean) {
    try {
      const res = await apiFetch<{ updatedProducts: number }>("/api/admin/products/bulk-discount", {
        method: "POST",
        body: JSON.stringify({
          categoryId: bulkCatId || undefined,
          discountPercent: clearDiscount ? 0 : Number(bulkPct || 0),
          clearDiscount,
        }),
      });
      setDiscountOpen(false);
      notify(`Updated ${res.data.updatedProducts} product(s)`, "success");
      loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Discount failed", "error");
    }
  }

  function openPrintBarcodes(p: Product) {
    setStickers(
      p.variants.map((v) => ({
        title: p.title,
        sku: v.sku,
        barcode: v.barcode || v.sku,
        color: v.color,
        size: v.size,
        price: v.salePrice ?? v.regularPrice,
        copies: Math.min(20, Math.max(1, v.stock || 1)),
      }))
    );
    setBarcodeModalOpen(true);
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 print:hidden">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search products, SKU, or barcode..."
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-xs focus:border-[#7A1C3D] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCatModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
          >
            <Plus className="h-3.5 w-3.5 text-sky-600" />
            <span>Category</span>
          </button>

          <button
            type="button"
            onClick={() => setDiscountOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
          >
            <Percent className="h-3.5 w-3.5 text-amber-600" />
            <span>Bulk Discount</span>
          </button>

          <a
            href={getExcelExportUrl("products")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Excel (.xlsx)</span>
          </a>

          <button
            type="button"
            onClick={openNewProduct}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#7A1C3D] px-4 py-2 text-xs font-bold text-white hover:bg-[#61142F]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Product Inventory Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white print:hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-bold uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Variants (SKU / Barcode)</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-right">Price Range</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-zinc-400">
                    Loading inventory...
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const totalStock = p.variants.reduce((acc, v) => acc + v.stock, 0);
                  const prices = p.variants.map((v) => v.salePrice ?? v.regularPrice);
                  const minP = Math.min(...prices);
                  const catName =
                    typeof p.categoryId === "object" ? p.categoryId?.name : "Category";
                  return (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={optimizeWebpUrl(p.images[0]?.url, 100)}
                            alt={p.title}
                            className="h-11 w-11 rounded-lg border border-zinc-200 bg-zinc-50 object-contain"
                          />
                          <div>
                            <div className="font-bold text-zinc-900">{p.title}</div>
                            {p.titleBn && <div className="text-zinc-500">{p.titleBn}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-zinc-600">{catName}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {p.variants.slice(0, 3).map((v) => (
                            <span
                              key={v.sku}
                              className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-700"
                            >
                              {v.sku} • {v.barcode || "No BC"}
                            </span>
                          ))}
                          {p.variants.length > 3 && (
                            <span className="text-[10px] text-zinc-400">
                              +{p.variants.length - 3} more
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">{totalStock}</td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums text-[#7A1C3D]">
                        {formatBdt(minP)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openPrintBarcodes(p)}
                            title="Print Barcode Stickers"
                            className="rounded-lg border border-zinc-200 p-1.5 text-zinc-600 hover:bg-sky-50 hover:text-sky-700"
                          >
                            <Barcode className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditProduct(p)}
                            className="rounded-lg border border-zinc-200 px-2.5 py-1 font-bold text-zinc-700 hover:bg-zinc-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      <Modal.Backdrop isOpen={editorOpen} onOpenChange={setEditorOpen}>
        <Modal.Container size="lg" scroll="inside">
          <Modal.Dialog className="max-w-4xl rounded-2xl bg-white p-6">
            <Modal.Header>
              <Modal.Heading className="text-lg font-extrabold text-zinc-900">
                {editingId ? "Edit Product & Variants" : "Add New Babyzee Product"}
              </Modal.Heading>
              <Modal.CloseTrigger />
            </Modal.Header>
            <Modal.Body>
              <form onSubmit={handleSaveProduct} className="mt-2 space-y-5 text-xs">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-bold text-zinc-700">Product Title *</label>
                    <input
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-zinc-700">Bangla Title</label>
                    <input
                      value={titleBn}
                      onChange={(e) => setTitleBn(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-bold text-zinc-700">Category *</label>
                    <select
                      required
                      value={categoryId}
                      onChange={(e) => {
                        setCategoryId(e.target.value);
                        setSubCategoryId("");
                      }}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                    >
                      {topCategories.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-zinc-700">Subcategory</label>
                    <select
                      value={subCategoryId}
                      onChange={(e) => setSubCategoryId(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                    >
                      <option value="">None</option>
                      {subCategories.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-zinc-700">Brand</label>
                    <input
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-6">
                  <Switch isSelected={isDeal} onChange={setIsDeal} size="sm">
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                    <Switch.Content className="font-bold text-zinc-700">
                      Show in Deals Carousel
                    </Switch.Content>
                  </Switch>
                  <Switch isSelected={isFeatured} onChange={setIsFeatured} size="sm">
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                    <Switch.Content className="font-bold text-zinc-700">
                      Featured Product
                    </Switch.Content>
                  </Switch>
                </div>

                {/* Cloudinary WebP Images */}
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-zinc-800">
                      Product Images (Converted &amp; Stored as Cloudinary .webp)
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 font-bold text-white hover:bg-zinc-800">
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>{uploading ? "Uploading..." : "Upload Images"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Or paste .webp image URL directly..."
                      className="flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!imageUrlInput.trim()) return;
                        setImages((prev) => [
                          ...prev,
                          {
                            publicId: `ext/${Date.now()}`,
                            url: imageUrlInput.trim(),
                            alt: title,
                          },
                        ]);
                        setImageUrlInput("");
                      }}
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-bold text-zinc-700 hover:bg-zinc-100"
                    >
                      Add URL
                    </button>
                  </div>
                  {images.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2.5">
                      {images.map((img, i) => (
                        <div
                          key={`${img.publicId}-${i}`}
                          className="relative h-16 w-16 rounded-lg border border-zinc-200 bg-white p-1"
                        >
                          <img
                            src={optimizeWebpUrl(img.url, 120)}
                            alt="Thumb"
                            className="h-full w-full object-contain"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setImages((prev) => prev.filter((_, idx) => idx !== i))
                            }
                            className="absolute -right-1.5 -top-1.5 rounded-full bg-rose-600 px-1.5 text-[10px] font-bold text-white"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Variant Matrix */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-zinc-800">
                      Variants (Color, Size, SKU, Barcode, Cost/Regular/Sale Price, Stock)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setVariants((prev) => [
                          ...prev,
                          {
                            ...EMPTY_VARIANT,
                            sku: `BZ-${Date.now().toString().slice(-4)}-${prev.length + 1}`,
                          },
                        ])
                      }
                      className="rounded-lg bg-sky-50 px-2.5 py-1 font-bold text-sky-700 hover:bg-sky-100"
                    >
                      + Add Variant
                    </button>
                  </div>

                  <div className="space-y-2">
                    {variants.map((v, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-2 gap-2 rounded-xl border border-zinc-200 p-2.5 sm:grid-cols-8"
                      >
                        <input
                          required
                          placeholder="SKU *"
                          value={v.sku}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, sku: e.target.value.toUpperCase() } : row
                              )
                            )
                          }
                          className="rounded-lg border border-zinc-200 px-2 py-1.5 font-mono"
                        />
                        <div className="flex gap-1 col-span-2 sm:col-span-2">
                          <input
                            placeholder="Barcode (auto if blank)"
                            value={v.barcode || ""}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, barcode: e.target.value } : row
                                )
                              )
                            }
                            className="w-full rounded-lg border border-zinc-200 px-2 py-1.5 font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => generateBarcodeForRow(idx)}
                            title="Generate EAN-13 Barcode"
                            className="rounded-lg border border-zinc-200 px-2 hover:bg-sky-50"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                          </button>
                        </div>
                        <input
                          placeholder="Color"
                          value={v.color || ""}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, color: e.target.value } : row
                              )
                            )
                          }
                          className="rounded-lg border border-zinc-200 px-2 py-1.5"
                        />
                        <input
                          placeholder="Size"
                          value={v.size || ""}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, size: e.target.value } : row
                              )
                            )
                          }
                          className="rounded-lg border border-zinc-200 px-2 py-1.5"
                        />
                        <input
                          required
                          type="number"
                          min="0"
                          placeholder="Cost ৳"
                          value={v.costPrice}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, costPrice: Number(e.target.value) } : row
                              )
                            )
                          }
                          className="rounded-lg border border-zinc-200 px-2 py-1.5"
                        />
                        <input
                          required
                          type="number"
                          min="0"
                          placeholder="Regular ৳"
                          value={v.regularPrice}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, regularPrice: Number(e.target.value) } : row
                              )
                            )
                          }
                          className="rounded-lg border border-zinc-200 px-2 py-1.5"
                        />
                        <div className="flex gap-1">
                          <input
                            type="number"
                            min="0"
                            placeholder="Sale ৳"
                            value={v.salePrice ?? ""}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx
                                    ? {
                                        ...row,
                                        salePrice: e.target.value ? Number(e.target.value) : undefined,
                                      }
                                    : row
                                )
                              )
                            }
                            className="w-full rounded-lg border border-zinc-200 px-2 py-1.5"
                          />
                          <input
                            required
                            type="number"
                            min="0"
                            placeholder="Qty"
                            value={v.stock}
                            onChange={(e) =>
                              setVariants((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, stock: Number(e.target.value) } : row
                                )
                              )
                            }
                            className="w-14 rounded-lg border border-zinc-200 px-2 py-1.5"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-zinc-700">Description</label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-[#7A1C3D] py-3 text-sm font-bold text-white hover:bg-[#61142F]"
                >
                  {saving ? "Saving..." : "Save Product"}
                </button>
              </form>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* Bulk Discount Modal */}
      <Modal.Backdrop isOpen={discountOpen} onOpenChange={setDiscountOpen}>
        <Modal.Container>
          <Modal.Dialog className="max-w-md rounded-2xl bg-white p-6">
            <Modal.Header>
              <Modal.Heading className="text-base font-extrabold text-zinc-900">
                Apply Bulk Category Discount
              </Modal.Heading>
              <Modal.CloseTrigger />
            </Modal.Header>
            <Modal.Body>
              <div className="mt-2 space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-bold text-zinc-700">Target Category</label>
                  <select
                    value={bulkCatId}
                    onChange={(e) => setBulkCatId(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                  >
                    <option value="">All Categories</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-zinc-700">Discount Percentage (%)</label>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={bulkPct}
                    onChange={(e) => setBulkPct(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 font-bold"
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleBulkDiscount(true)}
                    className="flex-1 rounded-xl border border-zinc-300 py-2.5 font-bold text-zinc-700"
                  >
                    Clear Discounts
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkDiscount(false)}
                    className="flex-1 rounded-xl bg-[#7A1C3D] py-2.5 font-bold text-white"
                  >
                    Apply {bulkPct}% Off
                  </button>
                </div>
              </div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* Barcode Sticker Preview & Print Modal */}
      <Modal.Backdrop isOpen={barcodeModalOpen} onOpenChange={setBarcodeModalOpen}>
        <Modal.Container>
          <Modal.Dialog className="max-w-lg rounded-2xl bg-white p-6">
            <Modal.Header>
              <Modal.Heading className="text-base font-extrabold text-zinc-900">
                Print Barcode Stickers
              </Modal.Heading>
              <Modal.CloseTrigger />
            </Modal.Header>
            <Modal.Body>
              <div className="mt-2 space-y-3 text-xs">
                {stickers.map((s, idx) => (
                  <div
                    key={s.sku}
                    className="flex items-center justify-between rounded-xl border border-zinc-200 p-3"
                  >
                    <div>
                      <p className="font-bold text-zinc-900">
                        {s.title} ({s.color} {s.size})
                      </p>
                      <BarcodeSvg value={s.barcode} height={30} width={1.2} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-500">Copies</label>
                      <input
                        type="number"
                        min="1"
                        max="200"
                        value={s.copies}
                        onChange={(e) =>
                          setStickers((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, copies: Number(e.target.value || 1) } : row
                            )
                          )
                        }
                        className="w-16 rounded-lg border border-zinc-300 px-2 py-1 text-center font-bold"
                      />
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-3 font-bold text-white"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print Sticker Sheet</span>
                </button>
              </div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* Quick Create Category Modal */}
      <Modal.Backdrop isOpen={catModalOpen} onOpenChange={setCatModalOpen}>
        <Modal.Container>
          <Modal.Dialog className="max-w-md rounded-2xl bg-white p-6">
            <Modal.Header>
              <Modal.Heading className="text-base font-extrabold text-zinc-900">
                Add Category / Subcategory
              </Modal.Heading>
              <Modal.CloseTrigger />
            </Modal.Header>
            <Modal.Body>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await apiFetch("/api/admin/categories", {
                      method: "POST",
                      body: JSON.stringify({
                        name: catName,
                        nameBn: catNameBn,
                        parentId: catParentId || null,
                      }),
                    });
                    setCatName("");
                    setCatNameBn("");
                    setCatParentId("");
                    setCatModalOpen(false);
                    notify("Category created", "success");
                    loadData();
                  } catch (err) {
                    notify(err instanceof Error ? err.message : "Failed", "error");
                  }
                }}
                className="mt-2 space-y-3 text-xs"
              >
                <div>
                  <label className="mb-1 block font-bold text-zinc-700">Category Name *</label>
                  <input
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="e.g. Feeding Bottles"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-zinc-700">Bangla Name</label>
                  <input
                    value={catNameBn}
                    onChange={(e) => setCatNameBn(e.target.value)}
                    placeholder="e.g. ফিডিং বোতল"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-zinc-700">
                    Parent Category (optional)
                  </label>
                  <select
                    value={catParentId}
                    onChange={(e) => setCatParentId(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                  >
                    <option value="">Top-Level Category</option>
                    {topCategories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#7A1C3D] py-2.5 font-bold text-white"
                >
                  Save Category
                </button>
              </form>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      <BarcodeStickerPrintSheet items={stickers} />
    </div>
  );
}
