"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { RefreshCw, Search, Store, Truck } from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { CATEGORIES } from "@/lib/catalog-constants";
import { CategorySlug, Product } from "@/lib/types";
import { formatINR, resolveVariantPrice } from "@/lib/pricing-engine";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductQuickView } from "@/components/catalog/product-quick-view";
import { HeroPosterSlider } from "@/components/home/hero-poster-slider";

export default function HomePage() {
  const {
    products,
    priceSchedules,
    deliverySlabs,
    freeAbovePaise,
    searchQuery,
    setSearchQuery,
  } = useMSquare();

  const [selectedCategory, setSelectedCategory] = useState<
    CategorySlug | "all"
  >("all");
  const [offerFilter, setOfferFilter] = useState<"all" | "premium">("all");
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
      ? byCat.filter(
          (p) =>
            p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.subtitle.toLowerCase().includes(searchQuery.toLowerCase())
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
    <div className="space-y-6 sm:space-y-12 pb-8">
      {/* Dynamic Offer Poster Slider */}
      <HeroPosterSlider />

      {/* Flipkart/Amazon Mobile Horizontal Category Rail + Desktop Grid */}
      <section className="px-2.5 sm:px-6">
        <div className="max-w-7xl mx-auto space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-2xl font-semibold text-ink tracking-tight">
              Shop Men
            </h2>
            <Link
              href="/shop/men"
              className="text-xs sm:text-sm font-medium text-crimson hover:underline"
            >
              See all →
            </Link>
          </div>

          <div className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1 no-scrollbar sm:grid sm:grid-cols-6 sm:gap-3 sm:overflow-visible sm:pb-0">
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
                  className={`shrink-0 w-[88px] snap-start sm:w-auto glass-card p-1 sm:p-1.5 text-center group cursor-pointer ${
                    active ? "border-crimson ring-1 ring-crimson" : ""
                  }`}
                >
                  <div className="aspect-square relative rounded-md overflow-hidden bg-field">
                    <Image
                      src={cat.image}
                      alt={cat.shortLabel}
                      fill
                      sizes="(max-width: 640px) 88px, 16vw"
                      className="object-cover msq-photo-soft group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="py-1.5 sm:py-2 text-[11px] sm:text-sm font-medium text-ink truncate px-0.5">
                    {cat.shortLabel}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Swipeable Mobile Filter Chips + 2-Column Bonkers-Style Mobile Product Grid */}
      <section id="catalog" className="px-[15px] sm:px-6 scroll-mt-32">
        <div className="max-w-7xl mx-auto space-y-3 sm:space-y-5">
          <div className="glass-surface p-2 sm:p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`shrink-0 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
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
                  className={`shrink-0 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    selectedCategory === cat.slug
                      ? "bg-accent text-accent-ink font-semibold"
                      : "bg-field text-ink-soft hover:text-ink"
                  }`}
                >
                  {cat.shortLabel}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  setOfferFilter((f) => (f === "all" ? "premium" : "all"))
                }
                className={`lg:hidden shrink-0 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  offerFilter === "premium"
                    ? "bg-crimson text-crimson-ink"
                    : "bg-field text-ink-soft hover:text-ink"
                }`}
              >
                Offers
              </button>
            </div>

            <div className="hidden md:flex items-center gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search"
                  className="w-full sm:w-48 rounded-md bg-field border border-line pl-9 pr-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  setOfferFilter((f) => (f === "all" ? "premium" : "all"))
                }
                className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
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
            <div className="glass-surface p-10 text-center space-y-3">
              <p className="text-sm text-ink-soft">No matching items.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("all");
                  setOfferFilter("all");
                  setSearchQuery("");
                }}
                className="btn-glass px-4 py-2 text-xs cursor-pointer"
              >
                Reset
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-2 gap-y-5 sm:gap-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Horizontal Swipeable Service Cards on Mobile + 3-Col Grid on Desktop */}
      <section className="px-2.5 sm:px-6">
        <div className="max-w-7xl mx-auto flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1 no-scrollbar md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:pb-0">
          <div className="shrink-0 w-[260px] snap-start md:w-auto glass-dark p-5 sm:p-6 space-y-2">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-white text-[#111215] flex items-center justify-center">
              <Store className="w-5 h-5" />
            </div>
            <h3 className="text-base sm:text-lg font-semibold">
              Chikhli Pickup · ₹0
            </h3>
            <p className="text-xs sm:text-sm text-dark-card-muted">
              Ready in 2–4 hrs at Chikhli Warehouse. Walk-ins welcome.
            </p>
          </div>

          <div className="shrink-0 w-[260px] snap-start md:w-auto glass-surface p-5 sm:p-6 space-y-2">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-accent text-accent-ink flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-ink">
              Navsari &amp; Valsad · 24–48h
            </h3>
            <p className="text-xs sm:text-sm text-ink-muted">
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

          <Link
            href="/orders"
            className="shrink-0 w-[260px] snap-start md:w-auto glass-surface p-5 sm:p-6 space-y-2 hover:border-crimson transition-colors"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-crimson text-crimson-ink flex items-center justify-center">
              <RefreshCw className="w-5 h-5" />
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-ink">
              3–7 Day Exchange
            </h3>
            <p className="text-xs sm:text-sm text-ink-muted">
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
