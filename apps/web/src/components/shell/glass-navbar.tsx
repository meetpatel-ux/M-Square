"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronDown,
  ChevronLeft,
  MapPin,
  Menu,
  Moon,
  Package,
  Phone,
  Search,
  ShoppingBag,
  Store,
  Sun,
  Truck,
  User,
  X,
} from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { NAVSARI_VALSAD_LOCATIONS } from "@/lib/catalog-constants";
import { formatINR } from "@/lib/pricing-engine";

export function GlassNavbar() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const {
    theme,
    toggleTheme,
    audiences,
    cartCount,
    setCartOpen,
    fulfillmentMode,
    setFulfillmentMode,
    selectedLocation,
    setSelectedLocationId,
    quote,
    customerSession,
    goBack,
    searchQuery,
    setSearchQuery,
  } = useMSquare();

  const [locationPopoverOpen, setLocationPopoverOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileLocationOpen, setMobileLocationOpen] = useState(false);

  const showBackButton = pathname !== "/";
  const showMobileShopBar =
    pathname === "/" || pathname.startsWith("/shop");

  const handleMobileSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pathname !== "/" && !pathname.startsWith("/shop")) {
      router.push("/#catalog");
      return;
    }
    if (pathname === "/") {
      document
        .getElementById("catalog")
        ?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <header className="sticky top-0 z-40 px-2.5 sm:px-6 pt-2.5 sm:pt-3 pb-2 space-y-2">
      <div className="max-w-7xl mx-auto space-y-2">
        <div className="glass-nav px-3 sm:px-5 h-14 sm:h-16 flex items-center justify-between gap-2">
          {/* Left: Back Button + Brand Logo + Audience Tabs */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {showBackButton && (
              <button
                type="button"
                onClick={goBack}
                className="glass-pill pl-2 pr-2.5 sm:pr-3.5 py-1.5 text-xs sm:text-sm font-medium text-ink flex items-center gap-1 cursor-pointer shrink-0"
                aria-label="Go Back"
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Back</span>
              </button>
            )}

            <Link
              href="/"
              className="flex items-center gap-2 group focus:outline-none shrink-0"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-md bg-white border border-line p-0.5 flex items-center justify-center overflow-hidden">
                <Image
                  src="/images/msquare-mark.png"
                  alt="M Square"
                  width={34}
                  height={34}
                  className="w-full h-full object-contain"
                  priority
                />
              </div>
              <span className="text-sm sm:text-base font-semibold tracking-[0.12em] text-ink">
                M SQUARE
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1 bg-field p-1 rounded-md border border-line">
              {audiences.map((aud) => {
                const href =
                  aud.slug === "men" ? "/shop/men" : `/shop/${aud.slug}`;
                const active =
                  pathname === href ||
                  (aud.slug === "men" && pathname === "/");
                return (
                  <Link
                    key={aud.slug}
                    href={href}
                    className={`relative px-4 py-1.5 rounded text-sm font-medium transition-colors ${
                      active
                        ? "text-accent-ink"
                        : "text-ink-soft hover:text-ink"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="msq-nav-audience"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded bg-accent -z-10"
                      />
                    )}
                    <span className="flex items-center gap-1.5">
                      {aud.name}
                      {!aud.isActive && (
                        <span className="w-1.5 h-1.5 rounded-sm bg-crimson/70" />
                      )}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Center: Desktop Location / Pickup */}
          <div className="hidden xl:block relative">
            <button
              type="button"
              onClick={() => setLocationPopoverOpen((v) => !v)}
              className="glass-pill px-4 py-1.5 flex items-center gap-2 text-sm text-ink-soft cursor-pointer"
            >
              {fulfillmentMode === "WAREHOUSE_PICKUP" ? (
                <>
                  <Store className="w-4 h-4 text-ink" />
                  <span className="font-medium text-ink">Chikhli Pickup</span>
                  <span className="font-mono text-xs text-crimson font-semibold">
                    ₹0
                  </span>
                </>
              ) : (
                <>
                  <MapPin className="w-4 h-4 text-crimson" />
                  <span className="font-medium text-ink">
                    {selectedLocation.name.split(" ")[0]}
                  </span>
                  <span className="font-mono text-xs text-ink-muted">
                    {quote.deliveryFeePaise === 0
                      ? "FREE"
                      : formatINR(quote.deliveryFeePaise)}
                  </span>
                </>
              )}
              <ChevronDown
                className={`w-3.5 h-3.5 text-ink-muted transition-transform duration-200 ${
                  locationPopoverOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <AnimatePresence>
              {locationPopoverOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute left-1/2 -translate-x-1/2 mt-2.5 w-76 glass-drawer border border-line-strong p-4 z-50 space-y-3"
                >
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-field border border-line">
                    <button
                      type="button"
                      onClick={() => setFulfillmentMode("LOCAL_DELIVERY")}
                      className={`py-2 rounded text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        fulfillmentMode === "LOCAL_DELIVERY"
                          ? "bg-accent text-accent-ink font-semibold"
                          : "text-ink-soft"
                      }`}
                    >
                      <Truck className="w-4 h-4" />
                      <span>Delivery</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFulfillmentMode("WAREHOUSE_PICKUP")}
                      className={`py-2 rounded text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        fulfillmentMode === "WAREHOUSE_PICKUP"
                          ? "bg-accent text-accent-ink font-semibold"
                          : "text-ink-soft"
                      }`}
                    >
                      <Store className="w-4 h-4" />
                      <span>Pickup ₹0</span>
                    </button>
                  </div>

                  {fulfillmentMode === "LOCAL_DELIVERY" ? (
                    <div className="space-y-1.5">
                      <select
                        value={selectedLocation.id}
                        onChange={(e) => setSelectedLocationId(e.target.value)}
                        className="w-full rounded-md bg-field-solid border border-line-strong px-3 py-2 text-sm text-ink focus:outline-none"
                      >
                        {NAVSARI_VALSAD_LOCATIONS.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.name} · {loc.distanceKm} km
                          </option>
                        ))}
                      </select>
                      <p className="text-xs text-ink-muted text-center">
                        24–48h · Free above ₹1,500
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-ink-soft text-center">
                      Chikhli HQ Counter · 10 AM – 8 PM
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="glass-pill p-2 sm:p-2.5 text-ink-soft hover:text-ink cursor-pointer"
              aria-label="Toggle Light/Dark Mode"
              title="Switch Light / Dark"
            >
              {theme === "charcoal" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <Link
              href="/contact"
              className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-md text-sm font-medium transition-colors ${
                pathname === "/contact"
                  ? "bg-accent text-accent-ink"
                  : "glass-pill text-ink-soft hover:text-ink"
              }`}
            >
              <Phone className="w-4 h-4" />
              <span>Contact</span>
            </Link>

            <Link
              href="/orders"
              className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-md text-sm font-medium transition-colors ${
                pathname === "/orders"
                  ? "bg-accent text-accent-ink"
                  : "glass-pill text-ink-soft hover:text-ink"
              }`}
            >
              <Package className="w-4 h-4" />
              <span>Orders</span>
            </Link>

            <Link
              href="/login"
              className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-md text-sm font-medium transition-colors ${
                pathname === "/login"
                  ? "bg-accent text-accent-ink"
                  : "glass-pill text-ink-soft hover:text-ink"
              }`}
            >
              <User className="w-4 h-4" />
              <span>
                {customerSession
                  ? customerSession.name.split(" ")[0]
                  : "Login"}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="hidden md:flex btn-crimson px-4 py-2 items-center gap-2 text-sm font-semibold cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Bag</span>
              <span className="font-mono rounded px-1.5 py-0.5 bg-black/25 text-white text-xs">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden glass-pill p-2 text-ink cursor-pointer"
              aria-label="Menu"
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <Menu className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Flipkart / Amazon-Style Mobile Search & Delivery Location Bar */}
        {showMobileShopBar && (
          <div className="md:hidden space-y-1.5">
            <form onSubmit={handleMobileSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search M Square hoodies, baggy pants, tees..."
                className="w-full glass-nav rounded-md pl-9 pr-9 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>

            <button
              type="button"
              onClick={() => setMobileLocationOpen((v) => !v)}
              className="w-full glass-nav rounded-md px-3 py-1.5 flex items-center justify-between text-xs text-ink-soft cursor-pointer"
            >
              <span className="flex items-center gap-1.5 truncate">
                {fulfillmentMode === "WAREHOUSE_PICKUP" ? (
                  <>
                    <Store className="w-3.5 h-3.5 text-ink shrink-0" />
                    <span className="truncate">
                      <strong className="text-ink">Chikhli Pickup</strong> · ₹0
                      (Ready 2–4 hrs)
                    </span>
                  </>
                ) : (
                  <>
                    <MapPin className="w-3.5 h-3.5 text-crimson shrink-0" />
                    <span className="truncate">
                      Deliver to{" "}
                      <strong className="text-ink">
                        {selectedLocation.name.split(" (")[0]}
                      </strong>{" "}
                      ·{" "}
                      {quote.deliveryFeePaise === 0
                        ? "FREE"
                        : formatINR(quote.deliveryFeePaise)}
                    </span>
                  </>
                )}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                  mobileLocationOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <AnimatePresence>
              {mobileLocationOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="glass-drawer p-3 space-y-2.5">
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-field border border-line">
                      <button
                        type="button"
                        onClick={() => setFulfillmentMode("LOCAL_DELIVERY")}
                        className={`py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1 cursor-pointer ${
                          fulfillmentMode === "LOCAL_DELIVERY"
                            ? "bg-accent text-accent-ink font-semibold"
                            : "text-ink-soft"
                        }`}
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>Home Delivery</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFulfillmentMode("WAREHOUSE_PICKUP")}
                        className={`py-1.5 rounded text-xs font-medium flex items-center justify-center gap-1 cursor-pointer ${
                          fulfillmentMode === "WAREHOUSE_PICKUP"
                            ? "bg-accent text-accent-ink font-semibold"
                            : "text-ink-soft"
                        }`}
                      >
                        <Store className="w-3.5 h-3.5" />
                        <span>Chikhli Pickup ₹0</span>
                      </button>
                    </div>

                    {fulfillmentMode === "LOCAL_DELIVERY" && (
                      <select
                        value={selectedLocation.id}
                        onChange={(e) => {
                          setSelectedLocationId(e.target.value);
                          setMobileLocationOpen(false);
                        }}
                        className="w-full rounded-md bg-field-solid border border-line-strong px-3 py-2 text-xs text-ink focus:outline-none"
                      >
                        {NAVSARI_VALSAD_LOCATIONS.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.name} · {loc.distanceKm} km
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Mobile Quick Menu Sheet */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="md:hidden overflow-hidden"
            >
              <div className="glass-nav p-3.5 space-y-2.5">
                <div className="flex gap-1.5">
                  {audiences.map((aud) => (
                    <Link
                      key={aud.slug}
                      href={`/shop/${aud.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex-1 text-center glass-pill py-2 text-xs font-medium text-ink"
                    >
                      {aud.name}
                    </Link>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <Link
                    href="/orders"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-glass py-2 text-center text-xs font-medium"
                  >
                    Orders
                  </Link>
                  <Link
                    href="/contact"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-glass py-2 text-center text-xs font-medium"
                  >
                    Contact
                  </Link>
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-monochrome py-2 text-center text-xs font-semibold"
                  >
                    {customerSession ? "Account" : "Login"}
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
