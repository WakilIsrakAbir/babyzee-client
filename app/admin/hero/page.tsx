"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Modal, Switch } from "@heroui/react";
import { ImagePlus, Layers, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import {
  apiFetch,
  Category,
  HeroBanner,
  SiteConfig,
  SiteMedia,
  uploadProductImages,
} from "../../lib/api";
import { optimizeWebpUrl } from "../../lib/format";
import { useStore } from "../../lib/store";

const DEFAULT_MEDIA: SiteMedia = {
  headerLogoUrl: "/logo-babyzee.svg",
  winterDealsUrl: "/demo/baby-blanket.svg",
  babyBoySetUrl: "/demo/baby-dress.svg",
  newbornComboUrl: "/demo/bedding-set.svg",
  retailStoreUrl: "/demo/baby-dress.svg",
  newArrivalsUrl: "/demo/baby-diaper.svg",
  letsPlayUrl: "/demo/toy-car.svg",
  seasonalLookbookUrl: "/demo/cap-towel.svg",
};

const MEDIA_SLOTS: Array<{ key: keyof SiteMedia; label: string; location: string }> = [
  { key: "headerLogoUrl", label: "Storefront Brand Logo", location: "Header & Mobile Menu" },
  { key: "winterDealsUrl", label: "-20% Winter Deals Image", location: "Homepage Left Promo Card" },
  { key: "babyBoySetUrl", label: "Complete Set For Baby Boy Image", location: "Homepage Right Promo Card" },
  { key: "newbornComboUrl", label: "-30% Newborn Combo Image", location: "Homepage Split Combo Feature" },
  { key: "retailStoreUrl", label: "Retail Stores Banner Image", location: "Homepage Outlet Split Banner" },
  { key: "newArrivalsUrl", label: "New Arrivals Card Image", location: "Homepage 3-Card Showcase" },
  { key: "letsPlayUrl", label: "Let's Play Card Image", location: "Homepage 3-Card Showcase" },
  { key: "seasonalLookbookUrl", label: "Seasonal Look Book Image", location: "Homepage 3-Card Showcase" },
];

export default function AdminHeroAndMediaPage() {
  const { user, notify } = useStore();
  const [activeTab, setActiveTab] = useState<"hero" | "static" | "categories">("hero");
  const [banners, setBanners] = useState<HeroBanner[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [siteMedia, setSiteMedia] = useState<SiteMedia>(DEFAULT_MEDIA);
  const [showOutOfStock, setShowOutOfStock] = useState(true);
  const [loading, setLoading] = useState(true);

  // Hero Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [publicId, setPublicId] = useState("");
  const [linkUrl, setLinkUrl] = useState("/shop");
  const [sortOrder, setSortOrder] = useState("1");
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Category Edit/Create Modal State
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catParentId, setCatParentId] = useState("");
  const [catImageUrl, setCatImageUrl] = useState("");
  const [catImagePublicId, setCatImagePublicId] = useState("");
  const [catSortOrder, setCatSortOrder] = useState("1");
  const [catActive, setCatActive] = useState(true);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (user?.role !== "admin") return;
    setLoading(true);
    try {
      const [heroRes, catRes, cfgRes] = await Promise.all([
        apiFetch<HeroBanner[]>("/api/admin/hero"),
        apiFetch<Category[]>("/api/admin/categories"),
        apiFetch<SiteConfig>("/api/admin/settings"),
      ]);
      setBanners(heroRes.data);
      setCategories(catRes.data);
      if (cfgRes.data) {
        setShowOutOfStock(cfgRes.data.showOutOfStockProducts);
        setSiteMedia({ ...DEFAULT_MEDIA, ...(cfgRes.data.media || {}) });
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load media settings", "error");
    } finally {
      setLoading(false);
    }
  }, [user, notify]);

  useEffect(() => {
    queueMicrotask(() => {
      loadAll();
    });
  }, [loadAll]);

  function openNewHero() {
    setEditingId(null);
    setTitle("");
    setImageUrl("");
    setPublicId("");
    setLinkUrl("/shop");
    setSortOrder(String(banners.length + 1));
    setIsActive(true);
    setModalOpen(true);
  }

  function openEditHero(b: HeroBanner) {
    setEditingId(b._id);
    setTitle(b.title);
    setImageUrl(b.imageUrl);
    setPublicId(b.publicId || "");
    setLinkUrl(b.linkUrl || "/shop");
    setSortOrder(String(b.sortOrder));
    setIsActive(b.isActive);
    setModalOpen(true);
  }

  async function handleBannerUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const uploaded = await uploadProductImages(files);
      if (uploaded[0]) {
        setImageUrl(uploaded[0].url);
        setPublicId(uploaded[0].publicId);
        notify("Hero banner converted & uploaded to Cloudinary WebP", "success");
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSaveHero(e: React.FormEvent) {
    e.preventDefault();
    if (!imageUrl.trim()) {
      notify("Upload or provide a hero banner image URL", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        imageUrl: imageUrl.trim(),
        publicId: publicId.trim(),
        linkUrl: linkUrl.trim() || "/shop",
        sortOrder: Number(sortOrder || 0),
        isActive,
      };
      if (editingId) {
        await apiFetch(`/api/admin/hero/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify("Hero banner updated", "success");
      } else {
        await apiFetch("/api/admin/hero", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("Hero banner added", "success");
      }
      setModalOpen(false);
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleHeroActive(b: HeroBanner) {
    try {
      await apiFetch(`/api/admin/hero/${b._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !b.isActive }),
      });
      loadAll();
    } catch {
      notify("Failed to update status", "error");
    }
  }

  async function handleDeleteHero(b: HeroBanner) {
    if (!confirm(`Delete hero banner "${b.title}"?`)) return;
    try {
      await apiFetch(`/api/admin/hero/${b._id}`, { method: "DELETE" });
      notify("Hero banner deleted", "info");
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Delete failed", "error");
    }
  }

  async function saveStaticMedia(nextMedia: SiteMedia, nextOutOfStock = showOutOfStock) {
    try {
      await apiFetch("/api/admin/settings", {
        method: "PATCH",
        body: JSON.stringify({
          showOutOfStockProducts: nextOutOfStock,
          media: nextMedia,
        }),
      });
      setSiteMedia(nextMedia);
      setShowOutOfStock(nextOutOfStock);
      notify("Storefront media settings saved", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save settings", "error");
    }
  }

  async function handleStaticSlotUpload(
    key: keyof SiteMedia,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingSlot(key);
    try {
      const uploaded = await uploadProductImages([files[0]]);
      if (uploaded[0]) {
        const nextMedia = { ...siteMedia, [key]: uploaded[0].url };
        await saveStaticMedia(nextMedia);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploadingSlot(null);
      e.target.value = "";
    }
  }

  function openNewCategory() {
    setEditingCatId(null);
    setCatName("");
    setCatParentId("");
    setCatImageUrl("");
    setCatImagePublicId("");
    setCatSortOrder(String(categories.length + 1));
    setCatActive(true);
    setCatModalOpen(true);
  }

  function openEditCategory(cat: Category) {
    setEditingCatId(cat._id);
    setCatName(cat.name);
    setCatParentId(cat.parentId || "");
    setCatImageUrl(cat.imageUrl || "");
    setCatImagePublicId(cat.imagePublicId || "");
    setCatSortOrder(String(cat.sortOrder || 0));
    setCatActive(cat.isActive);
    setCatModalOpen(true);
  }

  async function handleQuickCategoryImageUpload(
    cat: Category,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingSlot(cat._id);
    try {
      const uploaded = await uploadProductImages([files[0]]);
      if (uploaded[0]) {
        await apiFetch(`/api/admin/categories/${cat._id}`, {
          method: "PATCH",
          body: JSON.stringify({
            imageUrl: uploaded[0].url,
            imagePublicId: uploaded[0].publicId,
          }),
        });
        notify(`Updated image for "${cat.name}"`, "success");
        loadAll();
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploadingSlot(null);
      e.target.value = "";
    }
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: catName.trim(),
        parentId: catParentId || null,
        imageUrl: catImageUrl.trim(),
        imagePublicId: catImagePublicId.trim(),
        sortOrder: Number(catSortOrder || 0),
        isActive: catActive,
      };
      if (editingCatId) {
        await apiFetch(`/api/admin/categories/${editingCatId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify("Category updated", "success");
      } else {
        await apiFetch("/api/admin/categories", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify("Category created", "success");
      }
      setCatModalOpen(false);
      loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save category", "error");
    } finally {
      setSaving(false);
    }
  }

  const topCategories = categories.filter((c) => !c.parentId);

  return (
    <div className="space-y-5">
      {/* Header + Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
        <div>
          <h1 className="text-lg font-extrabold text-zinc-900">
            Banners, Storefront Media &amp; Category Images
          </h1>
          <p className="text-xs text-zinc-500">
            Manage hero slides, every static homepage/logo image, and category-wise thumbnails.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {activeTab === "hero" && (
            <button
              type="button"
              onClick={openNewHero}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              <span>Add Hero Banner</span>
            </button>
          )}
          {activeTab === "static" && (
            <button
              type="button"
              onClick={() => saveStaticMedia(siteMedia, showOutOfStock)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Save className="h-4 w-4" />
              <span>Save All Static Media</span>
            </button>
          )}
          {activeTab === "categories" && (
            <button
              type="button"
              onClick={openNewCategory}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              <span>Add Category</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "hero", label: `Hero Carousel (${banners.length})` },
            { id: "static", label: `Storefront Static Images (${MEDIA_SLOTS.length})` },
            {
              id: "categories",
              label: `Category Images (${
                categories.filter((cat) =>
                  [
                    "newborn-essentials",
                    "shop-boys",
                    "shop-girls",
                    "toys-gifts",
                    "footwear",
                    "moms",
                  ].includes(cat.slug)
                ).length
              })`,
            },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              activeTab === t.id
                ? "bg-emerald-600 text-white"
                : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-zinc-200 bg-white" />
      ) : activeTab === "hero" ? (
        banners.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center text-sm text-zinc-500">
            No custom hero banners in database yet (storefront falls back to default `/hero/*.webp`
            banners). Click &ldquo;Add Hero Banner&rdquo; to manage slides dynamically.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {banners.map((b) => (
              <div
                key={b._id}
                className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xs"
              >
                <div className="bg-zinc-50 p-2">
                  <img
                    src={optimizeWebpUrl(b.imageUrl, 1000)}
                    alt={b.title}
                    className="aspect-[16/6] w-full rounded-lg object-cover"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-bold text-zinc-700">
                        Order #{b.sortOrder}
                      </span>
                      <span className="truncate text-sm font-bold text-zinc-900">{b.title}</span>
                    </div>
                    <p className="mt-1 truncate text-xs text-zinc-500">Link: {b.linkUrl}</p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Switch isSelected={b.isActive} onChange={() => toggleHeroActive(b)} size="sm">
                      <Switch.Control>
                        <Switch.Thumb />
                      </Switch.Control>
                      <Switch.Content className="text-[11px] font-bold text-zinc-600">
                        {b.isActive ? "Active" : "Hidden"}
                      </Switch.Content>
                    </Switch>

                    <button
                      type="button"
                      onClick={() => openEditHero(b)}
                      className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteHero(b)}
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : activeTab === "static" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4">
            <div>
              <p className="text-sm font-bold text-zinc-900">
                Storefront Out-of-Stock Product Visibility
              </p>
              <p className="text-xs text-zinc-500">
                Choose whether sold-out products remain visible on the customer storefront with an
                &ldquo;Out of Stock&rdquo; badge.
              </p>
            </div>
            <Switch
              isSelected={showOutOfStock}
              onChange={(val) => saveStaticMedia(siteMedia, val)}
              size="sm"
            >
              <Switch.Control>
                <Switch.Thumb />
              </Switch.Control>
              <Switch.Content className="text-xs font-bold text-zinc-700">
                {showOutOfStock ? "Shown to Customers" : "Hidden When Stock = 0"}
              </Switch.Content>
            </Switch>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {MEDIA_SLOTS.map((slot) => (
              <div
                key={slot.key}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-zinc-900">{slot.label}</h3>
                    <p className="text-[11px] text-zinc-500">{slot.location}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      saveStaticMedia({ ...siteMedia, [slot.key]: DEFAULT_MEDIA[slot.key] })
                    }
                    title="Reset to default image"
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2 py-1 text-[11px] font-bold text-zinc-600 hover:bg-zinc-50"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset</span>
                  </button>
                </div>

                <div className="flex h-36 items-center justify-center rounded-xl border border-zinc-100 bg-zinc-50 p-3">
                  <img
                    src={optimizeWebpUrl(siteMedia[slot.key], 500)}
                    alt={slot.label}
                    className="h-full w-auto object-contain"
                  />
                </div>

                <div className="flex gap-2">
                  <input
                    value={siteMedia[slot.key]}
                    onChange={(e) =>
                      setSiteMedia((prev) => ({ ...prev, [slot.key]: e.target.value }))
                    }
                    placeholder="Image URL..."
                    className="flex-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 font-mono text-[11px]"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700">
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>{uploadingSlot === slot.key ? "Uploading..." : "Upload .webp"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleStaticSlotUpload(slot.key, e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories
            .filter((cat) =>
              ["newborn-essentials", "shop-boys", "shop-girls", "toys-gifts", "footwear", "moms"].includes(
                cat.slug
              )
            )
            .map((cat) => (
            <div
              key={cat._id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 p-1.5">
                  {cat.imageUrl ? (
                    <img
                      src={optimizeWebpUrl(cat.imageUrl, 200)}
                      alt={cat.name}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Layers className="h-6 w-6 text-zinc-300" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-zinc-900">{cat.name}</p>
                  <p className="text-[11px] text-zinc-500">
                    {cat.parentId ? "Subcategory" : "Top Category"} • #{cat.sortOrder}
                  </p>
                  <span
                    className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      cat.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-zinc-100 text-zinc-500"
                    }`}
                  >
                    {cat.isActive ? "Active" : "Hidden"}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 flex-col gap-1.5">
                <label className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700">
                  <ImagePlus className="h-3 w-3" />
                  <span>{uploadingSlot === cat._id ? "..." : "Change Image"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleQuickCategoryImageUpload(cat, e)}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => openEditCategory(cat)}
                  className="rounded-lg border border-zinc-200 px-2.5 py-1 text-[11px] font-bold text-zinc-700 hover:bg-zinc-50"
                >
                  Edit Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Hero Modal */}
      <Modal.Backdrop isOpen={modalOpen} onOpenChange={setModalOpen}>
        <Modal.Container>
          <Modal.Dialog className="max-w-lg rounded-2xl bg-white p-6">
            <Modal.Header>
              <Modal.Heading className="text-base font-extrabold text-zinc-900">
                {editingId ? "Edit Hero Banner" : "Add New Hero Banner"}
              </Modal.Heading>
              <Modal.CloseTrigger />
            </Modal.Header>
            <Modal.Body>
              <form onSubmit={handleSaveHero} className="mt-2 space-y-4 text-xs">
                <div>
                  <label className="mb-1 block font-bold text-zinc-700">Banner Title / Alt *</label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Winter Warmth Combo Offer"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                  />
                </div>

                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-zinc-800">Banner Image (1400×520 WebP)</span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700">
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>{uploading ? "Uploading..." : "Upload to Cloudinary"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleBannerUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <input
                    required
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="/hero/hero-banner.jpg.webp or https://res.cloudinary.com/..."
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono"
                  />
                  {imageUrl && (
                    <img
                      src={optimizeWebpUrl(imageUrl, 800)}
                      alt="Preview"
                      className="aspect-[16/6] w-full rounded-lg border border-zinc-200 object-cover"
                    />
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="mb-1 block font-bold text-zinc-700">Click Link URL</label>
                    <input
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      placeholder="/shop or /category/newborn-essentials"
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-zinc-700">Sort Order</label>
                    <input
                      type="number"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 font-bold"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-700"
                >
                  {saving ? "Saving..." : "Save Hero Banner"}
                </button>
              </form>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* Edit / Create Category Modal */}
      <Modal.Backdrop isOpen={catModalOpen} onOpenChange={setCatModalOpen}>
        <Modal.Container>
          <Modal.Dialog className="max-w-md rounded-2xl bg-white p-6">
            <Modal.Header>
              <Modal.Heading className="text-base font-extrabold text-zinc-900">
                {editingCatId ? "Edit Category & Image" : "Add Category"}
              </Modal.Heading>
              <Modal.CloseTrigger />
            </Modal.Header>
            <Modal.Body>
              <form onSubmit={handleSaveCategory} className="mt-2 space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-bold text-zinc-700">Category Name *</label>
                  <input
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-bold text-zinc-700">Parent Category</label>
                    <select
                      value={catParentId}
                      onChange={(e) => setCatParentId(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                    >
                      <option value="">Top-Level Category</option>
                      {topCategories
                        .filter((c) => c._id !== editingCatId)
                        .map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.name}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-zinc-700">Sort Order</label>
                    <input
                      type="number"
                      value={catSortOrder}
                      onChange={(e) => setCatSortOrder(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2"
                    />
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-zinc-800">Category Image (.webp)</span>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-700">
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const files = Array.from(e.target.files || []);
                          if (!files.length) return;
                          try {
                            const uploaded = await uploadProductImages([files[0]]);
                            if (uploaded[0]) {
                              setCatImageUrl(uploaded[0].url);
                              setCatImagePublicId(uploaded[0].publicId);
                              notify("Uploaded category image to Cloudinary", "success");
                            }
                          } catch (err) {
                            notify(err instanceof Error ? err.message : "Upload failed", "error");
                          }
                          e.target.value = "";
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <input
                    value={catImageUrl}
                    onChange={(e) => setCatImageUrl(e.target.value)}
                    placeholder="Image URL (.webp or /demo/...)"
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 font-mono"
                  />
                  {catImageUrl && (
                    <img
                      src={optimizeWebpUrl(catImageUrl, 300)}
                      alt={catName || "Preview"}
                      className="mx-auto h-24 w-24 rounded-lg border border-zinc-200 bg-white object-contain p-1"
                    />
                  )}
                </div>
                <Switch isSelected={catActive} onChange={setCatActive} size="sm">
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                  <Switch.Content className="font-bold text-zinc-700">
                    Visible on Storefront
                  </Switch.Content>
                </Switch>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-emerald-600 py-2.5 font-bold text-white hover:bg-emerald-700"
                >
                  {saving ? "Saving..." : "Save Category"}
                </button>
              </form>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </div>
  );
}
