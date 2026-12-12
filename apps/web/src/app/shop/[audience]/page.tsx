"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { CATEGORIES } from "@/lib/catalog-constants";
import { AudienceSlug, CategorySlug, Product } from "@/lib/types";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductQuickView } from "@/components/catalog/product-quick-view";

export default function AudienceShopPage() {
  const params = useParams<{ audience: string }>();
  const audienceSlug = (params?.audience ?? "men") as AudienceSlug;
  const { audiences, products, searchQuery, setSearchQuery } = useMSquare();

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
      const matchesSearch =
        !searchQuery.trim() ||
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.subtitle.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesAudience && matchesCategory && matchesFit && matchesSearch;
    });
  }, [audienceSlug, products, searchQuery, selectedCategory, selectedFit]);

  if (!audience || !audience.isActive) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 w-full">
        <div className="glass-surface p-8 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-md mx-auto bg-dark-card text-dark-card-ink flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink capitalize">
            {audience?.name ?? audienceSlug} — Coming Soon
          </h1>
          <p className="text-sm text-ink-muted">
            Currently live for Men. Women &amp; Kids collections launching soon.
          </p>
          <div className="pt-2 flex justify-center gap-2">
            <Link
              href="/shop/men"
              className="btn-monochrome px-6 py-2.5 text-sm font-semibold"
            >
              Shop Men
            </Link>
            <Link
              href="/"
              className="btn-glass px-5 py-2.5 text-sm inline-flex items-center gap-1.5"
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
    <div className="max-w-7xl mx-auto px-2.5 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6 w-full">
      <div className="glass-surface p-4 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl sm:text-4xl font-semibold text-ink">
            {audience.name}
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-0.5 sm:mt-1">
            {audience.tagline}
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {["all", "Baggy", "Oversized", "Relaxed", "Cushioned"].map((fit) => (
            <button
              key={fit}
              type="button"
              onClick={() => setSelectedFit(fit)}
              className={`shrink-0 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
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

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className={`shrink-0 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-md text-xs sm:text-sm font-medium cursor-pointer ${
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
            className={`shrink-0 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-md text-xs sm:text-sm font-medium cursor-pointer ${
              selectedCategory === cat.slug
                ? "bg-crimson text-crimson-ink font-semibold"
                : "glass-pill text-ink-soft"
            }`}
          >
            {cat.shortLabel}
          </button>
        ))}
      </div>

      {audienceProducts.length === 0 ? (
        <div className="glass-surface p-10 text-center space-y-3">
          <p className="text-sm text-ink-soft">No matching products found.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setSelectedFit("all");
              setSearchQuery("");
            }}
            className="btn-glass px-4 py-2 text-xs cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
          {audienceProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onQuickView={setQuickViewProduct}
            />
          ))}
        </div>
      )}

      <ProductQuickView
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}
