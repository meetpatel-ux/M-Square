"use client";

import React, { useState } from "react";
import { ImagePlus, Minus, Plus, X } from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { CATEGORIES } from "@/lib/seed-data";
import { CategorySlug, DiscountType, Product } from "@/lib/types";
import { formatINR } from "@/lib/pricing-engine";
import { compressAndUploadImage } from "@/lib/upload-client";

export function AdminCatalogTab() {
  const { products, addNewProduct, adjustVariantStock } = useMSquare();

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState<CategorySlug>("baggy-pants");
  const [fabric, setFabric] = useState("100% Cotton");
  const [gsm, setGsm] = useState("360 GSM");
  const [fitType, setFitType] = useState<Product["fitType"]>("Baggy");
  const [colorName, setColorName] = useState("Black");
  const [sizeLabel, setSizeLabel] = useState("32");
  const [mrpRupees, setMrpRupees] = useState("1599");
  const [priceRupees, setPriceRupees] = useState("1299");
  const [discountType, setDiscountType] = useState<DiscountType>("PERCENT");
  const [discountValue, setDiscountValue] = useState("15");
  const [isPremiumDiscount, setIsPremiumDiscount] = useState(false);
  const [stock, setStock] = useState("15");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [createdMsg, setCreatedMsg] = useState(false);

  const handleImageFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);
    setUploading(true);
    const remainingSlots = Math.max(0, 4 - images.length);
    const filesToProcess = Array.from(fileList).slice(0, remainingSlots);
    try {
      const uploadedUrls = await Promise.all(
        filesToProcess.map((f) => compressAndUploadImage(f, "products", 960))
      );
      setImages((prev) => [...prev, ...uploadedUrls].slice(0, 4));
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : "Could not upload image file. Try JPG or PNG."
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleRemoveImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addNewProduct({
      title: title.trim(),
      subtitle: subtitle.trim() || "M Square Chikhli Studio",
      category,
      fabric,
      gsmOrWeight: gsm,
      fitType,
      colorName,
      colorHex: "#121316",
      sizeLabel,
      mrpPaise: Math.round(Number(mrpRupees || 0) * 100),
      baseSellingPricePaise: Math.round(Number(priceRupees || 0) * 100),
      discountType,
      discountValue:
        discountType === "FLAT"
          ? Math.round(Number(discountValue || 0) * 100)
          : Math.round(Number(discountValue || 0)),
      isPremiumDiscount,
      stockOnHand: Math.max(0, Math.round(Number(stock || 0))),
      images: images.length > 0 ? images.slice(0, 4) : undefined,
    });
    setTitle("");
    setSubtitle("");
    setImages([]);
    setCreatedMsg(true);
    setTimeout(() => setCreatedMsg(false), 2200);
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAddProduct}
        className="glass-surface rounded-[28px] p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-ink">Add Product</h2>
          {createdMsg && (
            <span className="px-3.5 py-1 rounded-full bg-crimson text-white text-xs font-semibold">
              Published
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="rounded-2xl bg-field border border-line px-3.5 py-2 text-ink"
          />
          <input
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Short subtitle"
            className="rounded-2xl bg-field border border-line px-3.5 py-2 text-ink"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as CategorySlug)}
            className="rounded-2xl bg-field-solid border border-line px-3 py-2 text-ink"
          >
            {CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.shortLabel}
              </option>
            ))}
          </select>
          <input
            value={fabric}
            onChange={(e) => setFabric(e.target.value)}
            placeholder="Fabric"
            className="rounded-2xl bg-field border border-line px-3.5 py-2 text-ink"
          />

          <div className="flex gap-2">
            <select
              value={fitType}
              onChange={(e) =>
                setFitType(e.target.value as Product["fitType"])
              }
              className="flex-1 rounded-2xl bg-field-solid border border-line px-2.5 py-2 text-ink"
            >
              <option value="Baggy">Baggy</option>
              <option value="Oversized">Oversized</option>
              <option value="Relaxed">Relaxed</option>
              <option value="Tailored">Tailored</option>
              <option value="Cushioned">Cushioned</option>
            </select>
            <input
              value={gsm}
              onChange={(e) => setGsm(e.target.value)}
              className="w-20 rounded-2xl bg-field border border-line px-2.5 py-2 text-ink"
            />
          </div>

          <div className="flex gap-2">
            <input
              value={sizeLabel}
              onChange={(e) => setSizeLabel(e.target.value)}
              placeholder="Size"
              className="w-20 rounded-2xl bg-field border border-line px-2.5 py-2 text-ink font-mono"
            />
            <input
              value={colorName}
              onChange={(e) => setColorName(e.target.value)}
              placeholder="Color"
              className="flex-1 rounded-2xl bg-field border border-line px-2.5 py-2 text-ink"
            />
          </div>

          <div className="flex gap-2">
            <input
              type="number"
              value={mrpRupees}
              onChange={(e) => setMrpRupees(e.target.value)}
              placeholder="MRP"
              className="w-1/2 rounded-2xl bg-field border border-line px-2.5 py-2 text-ink font-mono"
            />
            <input
              type="number"
              value={priceRupees}
              onChange={(e) => setPriceRupees(e.target.value)}
              placeholder="Price"
              className="w-1/2 rounded-2xl bg-field border border-line px-2.5 py-2 text-ink font-mono"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as DiscountType)}
              className="w-1/2 rounded-2xl bg-field-solid border border-line px-2 py-2 text-ink"
            >
              <option value="NONE">None</option>
              <option value="PERCENT">% Off</option>
              <option value="FLAT">₹ Off</option>
            </select>
            <input
              type="number"
              disabled={discountType === "NONE"}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-1/2 rounded-2xl bg-field border border-line px-2.5 py-2 text-ink font-mono disabled:opacity-40"
            />
          </div>
        </div>

        {/* Product Images Upload (Up to 4 Photos) */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Product Images ({images.length}/4)
              {uploading ? " · Uploading to Cloud..." : ""}
            </span>
            {uploadError && (
              <span className="text-xs text-crimson font-medium">
                {uploadError}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((slotIdx) => {
              const imgSrc = images[slotIdx];
              if (imgSrc) {
                return (
                  <div
                    key={slotIdx}
                    className="relative aspect-[4/5] rounded-2xl overflow-hidden border border-line bg-field group"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgSrc}
                      alt={`Product upload ${slotIdx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-dark-card/85 text-white text-[10px] font-mono">
                      {slotIdx === 0 ? "Cover" : `Photo ${slotIdx + 1}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(slotIdx)}
                      aria-label={`Remove photo ${slotIdx + 1}`}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-dark-card/90 text-white hover:bg-crimson cursor-pointer transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              }

              return (
                <label
                  key={slotIdx}
                  className="aspect-[4/5] rounded-2xl border border-dashed border-line-strong bg-field hover:bg-field-solid flex flex-col items-center justify-center gap-1.5 text-ink-muted hover:text-ink cursor-pointer transition-colors p-3 text-center"
                >
                  <ImagePlus className="w-5 h-5" />
                  <span className="text-xs font-medium">
                    {slotIdx === 0 ? "Cover Photo" : `Photo ${slotIdx + 1}`}
                  </span>
                  <span className="text-[10px] opacity-75">Max 4 images</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageFiles}
                    className="sr-only"
                  />
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="number"
            min={0}
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            placeholder="Stock"
            className="w-24 rounded-full bg-field border border-line px-4 py-2 text-sm font-mono text-ink"
          />
          <button
            type="button"
            onClick={() => setIsPremiumDiscount((v) => !v)}
            className={`px-4 py-2 rounded-full text-sm font-semibold cursor-pointer ${
              isPremiumDiscount
                ? "bg-crimson text-white"
                : "bg-field text-ink-soft"
            }`}
          >
            {isPremiumDiscount ? "Premium (No Coupon)" : "Regular (Coupon OK)"}
          </button>
          <button
            type="submit"
            disabled={uploading}
            className="btn-monochrome px-5 py-2 rounded-full text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {uploading ? "Uploading..." : "Publish"}
          </button>
        </div>
      </form>

      <div className="glass-surface rounded-[28px] p-5 space-y-3">
        <h3 className="text-lg font-semibold text-ink">Chikhli Stock</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {products.flatMap((p) =>
            p.variants.map((v) => (
              <div
                key={v.id}
                className="rounded-2xl bg-field px-4 py-3 flex items-center justify-between gap-2 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-ink truncate">
                    {p.title}
                  </div>
                  <div className="text-xs font-mono text-ink-muted">
                    {v.sizeLabel} · {formatINR(v.baseSellingPricePaise)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      adjustVariantStock(
                        p.id,
                        v.id,
                        Math.max(0, v.stockOnHand - 1)
                      )
                    }
                    className="glass-pill p-1.5 rounded-full text-ink cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-8 text-center font-mono font-bold text-ink">
                    {v.stockOnHand}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      adjustVariantStock(p.id, v.id, v.stockOnHand + 1)
                    }
                    className="glass-pill p-1.5 rounded-full text-ink cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
