"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Modal, Switch } from "@heroui/react";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { apiFetch, HeroBanner, uploadProductImages } from "../../lib/api";
import { optimizeWebpUrl } from "../../lib/format";
import { useStore } from "../../lib/store";

export default function AdminHeroPage() {
  const { user, notify } = useStore();
  const [banners, setBanners] = useState<HeroBanner[]>([]);
  const [loading, setLoading] = useState(true);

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

  const loadBanners = useCallback(async () => {
    if (user?.role !== "admin") return;
    setLoading(true);
    try {
      const res = await apiFetch<HeroBanner[]>("/api/admin/hero");
      setBanners(res.data);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to load hero banners", "error");
    } finally {
      setLoading(false);
    }
  }, [user, notify]);

  useEffect(() => {
    queueMicrotask(() => {
      loadBanners();
    });
  }, [loadBanners]);

  function openNew() {
    setEditingId(null);
    setTitle("");
    setImageUrl("");
    setPublicId("");
    setLinkUrl("/shop");
    setSortOrder(String(banners.length + 1));
    setIsActive(true);
    setModalOpen(true);
  }

  function openEdit(b: HeroBanner) {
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

  async function handleSave(e: React.FormEvent) {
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
      loadBanners();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(b: HeroBanner) {
    try {
      await apiFetch(`/api/admin/hero/${b._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !b.isActive }),
      });
      loadBanners();
    } catch {
      notify("Failed to update status", "error");
    }
  }

  async function handleDelete(b: HeroBanner) {
    if (!confirm(`Delete hero banner "${b.title}"?`)) return;
    try {
      await apiFetch(`/api/admin/hero/${b._id}`, { method: "DELETE" });
      notify("Hero banner deleted", "info");
      loadBanners();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Delete failed", "error");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5">
        <div>
          <h1 className="text-lg font-extrabold text-zinc-900">Homepage Hero Banners</h1>
          <p className="text-xs text-zinc-500">
            Upload, reorder, or replace rotating hero images shown on the Babyzee storefront.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#7A1C3D] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#61142F]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Hero Banner</span>
        </button>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-zinc-200 bg-white" />
      ) : banners.length === 0 ? (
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
                  <Switch isSelected={b.isActive} onChange={() => toggleActive(b)} size="sm">
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                    <Switch.Content className="text-[11px] font-bold text-zinc-600">
                      {b.isActive ? "Active" : "Hidden"}
                    </Switch.Content>
                  </Switch>

                  <button
                    type="button"
                    onClick={() => openEdit(b)}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(b)}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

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
              <form onSubmit={handleSave} className="mt-2 space-y-4 text-xs">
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
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 font-bold text-white">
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
                  className="w-full rounded-xl bg-[#7A1C3D] py-3 font-bold text-white hover:bg-[#61142F]"
                >
                  {saving ? "Saving..." : "Save Hero Banner"}
                </button>
              </form>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </div>
  );
}
