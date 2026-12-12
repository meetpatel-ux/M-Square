"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { RefreshCw, Search, Store, Truck } from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { CATEGORIES } from "@/lib/seed-data";
import { CategorySlug, Product } from "@/lib/types";
import { formatINR, resolveVariantPrice } from "@/lib/pricing-engine";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductQuickView } from "@/components/catalog/product-quick-view";
import { HeroPosterSlider } from "@/components/home/hero-poster-slider";

export default function HomePage() {
  const { products, priceSchedules, deliverySlabs, freeAbovePaise } =
    useMSquare();

  const [selectedCategory, setSelectedCategory] = useState<
    CategorySlug | "all"
  >("all");
  const [offerFilter, setOfferFilter] = useState<"all" | "premium">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(
    null
  );

  const filteredProducts = useMemo(() => {
    const menOnly = products.filter((p) => p.audiences.includes("men"));
    const byCat =
      selectedCategory === "all"
        ? menOnly
        : menOnly.filter((p) => p.category === selectedCategory);

    const bySearch = searchQuery.trim()
      ? byCat.filter((p) =>
          p.title.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : byCat;

    const byOffer = bySearch.filter((p) => {
      if (offerFilter === "all") return true;
      const pricing = resolveVariantPrice(p.variants[0], p.id, priceSchedules);
      return pricing.isPremiumDiscount;
    });

    return [...byOffer].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [offerFilter, priceSchedules, products, searchQuery, selectedCategory]);

  return (
    <div className="space-y-14 pb-10">
      {/* Dynamic Offer Poster Slider */}
      <HeroPosterSlider />

      {/* Minimal Category Squircle Strip */}
      <section className="px-3 sm:px-6">
        <div className="max-w-7xl mx-auto space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
              Shop Men
            </h2>
            <Link
              href="/shop/men"
              className="text-sm font-medium text-crimson hover:underline"
            >
              See all
            </Link>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(active ? "all" : cat.slug);
                    document
                      .getElementById("catalog")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className={`glass-card rounded-[22px] p-1.5 text-center group cursor-pointer ${
                    active ? "ring-2 ring-crimson border-crimson" : ""
                  }`}
                >
                  <div className="aspect-square relative rounded-[16px] overflow-hidden bg-field">
                    <Image
                      src={cat.image}
                      alt={cat.shortLabel}
                      fill
                      sizes="(max-width: 640px) 33vw, 16vw"
                      className="object-cover msq-photo-soft group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="py-2.5 text-sm font-medium text-ink">
                    {cat.shortLabel}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Simple Filter Bar + Clean Product Grid */}
      <section id="catalog" className="px-3 sm:px-6 scroll-mt-24">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="glass-surface rounded-3xl p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all cursor-pointer ${
                  selectedCategory === "all"
                    ? "bg-accent text-accent-ink font-semibold"
                    : "bg-field text-ink-soft hover:text-ink"
                }`}
              >
                All
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all cursor-pointer ${
                    selectedCategory === cat.slug
                      ? "bg-accent text-accent-ink font-semibold"
                      : "bg-field text-ink-soft hover:text-ink"
                  }`}
                >
                  {cat.shortLabel}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search"
                  className="w-full sm:w-48 rounded-full bg-field border border-line pl-9 pr-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  setOfferFilter((f) => (f === "all" ? "premium" : "all"))
                }
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer ${
                  offerFilter === "premium"
                    ? "bg-crimson text-crimson-ink"
                    : "bg-field text-ink-soft hover:text-ink"
                }`}
              >
                Offers
              </button>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="glass-surface rounded-3xl p-10 text-center space-y-3">
              <p className="text-sm text-ink-soft">No matching items.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("all");
                  setOfferFilter("all");
                  setSearchQuery("");
                }}
                className="btn-glass px-4 py-2 rounded-full text-xs cursor-pointer"
              >
                Reset
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredProducts.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={index}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Simple Black / White / Red iOS Service Cards */}
      <section className="px-3 sm:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Black Card */}
          <div className="glass-dark rounded-[28px] p-6 space-y-2.5">
            <div className="w-10 h-10 rounded-full bg-white text-[#121316] flex items-center justify-center">
              <Store className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold">Chikhli Pickup · ₹0</h3>
            <p className="text-sm text-dark-card-muted">
              Ready in 2–4 hrs at Chikhli Warehouse. Walk-ins welcome.
            </p>
          </div>

          {/* White Card */}
          <div className="glass-surface rounded-[28px] p-6 space-y-2.5">
            <div className="w-10 h-10 rounded-full bg-accent text-accent-ink flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-ink">
              Navsari &amp; Valsad · 24–48h
            </h3>
            <p className="text-sm text-ink-muted">
              {deliverySlabs
                .map((s) =>
                  s.maxKm
                    ? `≤${s.maxKm}km ${formatINR(s.baseFeePaise)}`
                    : `20+km ≤${formatINR(s.maxFeePaise)}`
                )
                .join(" · ")}{" "}
              · Free &gt;{formatINR(freeAbovePaise)}
            </p>
          </div>

          {/* White Card with Crimson Accent */}
          <Link
            href="/orders"
            className="glass-surface rounded-[28px] p-6 space-y-2.5 hover:border-crimson/40 transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-crimson text-crimson-ink flex items-center justify-center">
              <RefreshCw className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-semibold text-ink">
              3–7 Day Exchange
            </h3>
            <p className="text-sm text-ink-muted">
              Easy size swap or defect replacement via Chikhli or rider.
            </p>
          </Link>
        </div>
      </section>

      <ProductQuickView
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}
