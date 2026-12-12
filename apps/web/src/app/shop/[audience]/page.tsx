"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { CATEGORIES } from "@/lib/seed-data";
import { AudienceSlug, CategorySlug, Product } from "@/lib/types";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductQuickView } from "@/components/catalog/product-quick-view";

export default function AudienceShopPage() {
  const params = useParams<{ audience: string }>();
  const audienceSlug = (params?.audience ?? "men") as AudienceSlug;
  const { audiences, products } = useMSquare();

  const audience = audiences.find((a) => a.slug === audienceSlug);
  const [selectedCategory, setSelectedCategory] = useState<
    CategorySlug | "all"
  >("all");
  const [selectedFit, setSelectedFit] = useState<string>("all");
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(
    null
  );

  const audienceProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesAudience = p.audiences.includes(audienceSlug);
      const matchesCategory =
        selectedCategory === "all" || p.category === selectedCategory;
      const matchesFit = selectedFit === "all" || p.fitType === selectedFit;
      return matchesAudience && matchesCategory && matchesFit;
    });
  }, [audienceSlug, products, selectedCategory, selectedFit]);

  if (!audience || !audience.isActive) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 w-full">
        <div className="glass-surface rounded-[32px] p-10 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-full bg-dark-card text-dark-card-ink flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-3xl font-semibold text-ink capitalize">
            {audience?.name ?? audienceSlug} — Coming Soon
          </h1>
          <p className="text-sm text-ink-muted">
            Currently live for Men. Toggle Women or Kids anytime in Admin.
          </p>
          <div className="pt-2 flex justify-center gap-2">
            <Link
              href="/shop/men"
              className="btn-monochrome px-6 py-2.5 rounded-full text-sm font-semibold"
            >
              Shop Men
            </Link>
            <Link
              href="/"
              className="btn-glass px-5 py-2.5 rounded-full text-sm inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Home</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-6 w-full">
      <div className="glass-surface rounded-[28px] p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold text-ink">
            {audience.name}
          </h1>
          <p className="text-sm text-ink-muted mt-1">{audience.tagline}</p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["all", "Baggy", "Oversized", "Relaxed", "Cushioned"].map((fit) => (
            <button
              key={fit}
              type="button"
              onClick={() => setSelectedFit(fit)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all cursor-pointer ${
                selectedFit === fit
                  ? "bg-accent text-accent-ink font-semibold"
                  : "bg-field text-ink-soft"
              }`}
            >
              {fit === "all" ? "All Fits" : fit}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className={`px-4 py-2 rounded-full text-sm font-medium cursor-pointer ${
            selectedCategory === "all"
              ? "bg-crimson text-crimson-ink font-semibold"
              : "glass-pill text-ink-soft"
          }`}
        >
          All
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            onClick={() => setSelectedCategory(cat.slug)}
            className={`px-4 py-2 rounded-full text-sm font-medium cursor-pointer ${
              selectedCategory === cat.slug
                ? "bg-crimson text-crimson-ink font-semibold"
                : "glass-pill text-ink-soft"
            }`}
          >
            {cat.shortLabel}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {audienceProducts.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            index={index}
            onQuickView={setQuickViewProduct}
          />
        ))}
      </div>

      <ProductQuickView
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}
