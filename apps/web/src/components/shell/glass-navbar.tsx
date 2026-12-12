"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronDown,
  ChevronLeft,
  MapPin,
  Menu,
  Moon,
  Package,
  Phone,
  ShoppingBag,
  Store,
  Sun,
  Truck,
  User,
  X,
} from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { NAVSARI_VALSAD_LOCATIONS } from "@/lib/seed-data";
import { formatINR } from "@/lib/pricing-engine";

export function GlassNavbar() {
  const pathname = usePathname() || "/";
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
  } = useMSquare();

  const [locationPopoverOpen, setLocationPopoverOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const showBackButton = pathname !== "/";

  return (
    <header className="sticky top-0 z-40 px-3 sm:px-6 pt-3 pb-2">
      <div className="max-w-7xl mx-auto">
        <div className="glass-nav rounded-full px-3.5 sm:px-5 h-16 flex items-center justify-between gap-2.5">
          {/* Left: In-Navbar Back Button (on subpages) + Brand + Audience Tabs */}
          <div className="flex items-center gap-3">
            {showBackButton && (
              <button
                type="button"
                onClick={goBack}
                className="glass-pill pl-2.5 pr-3.5 py-1.5 rounded-full text-sm font-medium text-ink flex items-center gap-1 cursor-pointer shrink-0"
                aria-label="Go Back"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            )}

            <Link
              href="/"
              className="flex items-center gap-2.5 group focus:outline-none shrink-0"
            >
              <div className="w-9 h-9 rounded-full bg-accent text-accent-ink flex items-center justify-center font-mono font-bold text-sm tracking-tight transition-transform duration-300 group-hover:scale-105">
                M²
              </div>
              <span className="text-base font-semibold tracking-[0.12em] text-ink hidden sm:inline">
                M SQUARE
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1 bg-field p-1 rounded-full border border-line">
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
                    className={`relative px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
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
                        className="absolute inset-0 rounded-full bg-accent -z-10"
                      />
                    )}
                    <span className="flex items-center gap-1">
                      {aud.name}
                      {!aud.isActive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-crimson/70" />
                      )}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Center: Minimal Location / Pickup Pill */}
          <div className="hidden xl:block relative">
            <button
              type="button"
              onClick={() => setLocationPopoverOpen((v) => !v)}
              className="glass-pill rounded-full px-4 py-1.5 flex items-center gap-2 text-sm text-ink-soft cursor-pointer"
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
                className={`w-3.5 h-3.5 text-ink-muted transition-transform duration-300 ${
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
                  className="absolute left-1/2 -translate-x-1/2 mt-2.5 w-76 glass-drawer rounded-3xl border border-line-strong p-4 z-50 space-y-3"
                >
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-field border border-line">
                    <button
                      type="button"
                      onClick={() => setFulfillmentMode("LOCAL_DELIVERY")}
                      className={`py-2 rounded-full text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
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
                      className={`py-2 rounded-full text-sm font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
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
                        className="w-full rounded-2xl bg-field-solid border border-line-strong px-3 py-2 text-sm text-ink focus:outline-none"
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

          {/* Right: Customer Links (Theme, Contact, Orders, Customer Login, Bag) */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="glass-pill p-2.5 rounded-full text-ink-soft hover:text-ink cursor-pointer"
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
              className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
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
              className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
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
              className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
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
              className="btn-crimson rounded-full px-4 py-2 flex items-center gap-2 text-sm font-semibold cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Bag</span>
              <span className="font-mono px-1.5 py-0.2 rounded-full bg-black/25 text-white text-xs">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden glass-pill p-2.5 rounded-full text-ink"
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

        {/* Mobile Pill Sheet */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="md:hidden overflow-hidden mt-2"
            >
              <div className="glass-nav rounded-3xl p-4 space-y-3">
                <div className="flex gap-2">
                  {audiences.map((aud) => (
                    <Link
                      key={aud.slug}
                      href={`/shop/${aud.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex-1 text-center glass-pill py-2 rounded-full text-sm font-medium text-ink"
                    >
                      {aud.name}
                    </Link>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Link
                    href="/orders"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-glass rounded-full py-2 text-center text-sm font-medium"
                  >
                    Orders
                  </Link>
                  <Link
                    href="/contact"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-glass rounded-full py-2 text-center text-sm font-medium"
                  >
                    Contact
                  </Link>
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="btn-monochrome rounded-full py-2 text-center text-sm font-semibold"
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
