"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  BadgePercent,
  Boxes,
  ImageIcon,
  LayoutDashboard,
  LogOut,
  MapPin,
  Moon,
  Package,
  RotateCcw,
  ScanBarcode,
  Store,
  Sun,
  Truck,
} from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { formatINR } from "@/lib/pricing-engine";
import { AdminPricingTab } from "@/components/admin/pricing-tab";
import { AdminPosTab } from "@/components/admin/pos-tab";
import { AdminOrdersZonesTab } from "@/components/admin/orders-zones-tab";
import { AdminCatalogTab } from "@/components/admin/catalog-tab";
import { AdminPostersTab } from "@/components/admin/posters-tab";
import { StaffSecurityCard } from "@/components/admin/staff-security-card";

type AdminTab =
  | "overview"
  | "posters"
  | "pricing"
  | "orders"
  | "pos"
  | "catalog"
  | "zones";

export default function AdminDashboardPage() {
  const router = useRouter();
  const {
    theme,
    toggleTheme,
    orders,
    products,
    exchanges,
    movements,
    resetDemoState,
  } = useMSquare();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  const handleAdminLogout = async () => {
    await fetch("/api/auth/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  const stats = useMemo(() => {
    const totalRevenuePaise = orders.reduce(
      (sum, o) => sum + o.grandTotalPaise,
      0
    );
    const pendingPickups = orders.filter(
      (o) =>
        o.fulfillmentMode === "WAREHOUSE_PICKUP" && o.status !== "PICKED_UP"
    ).length;
    const pendingDeliveries = orders.filter(
      (o) =>
        o.fulfillmentMode === "LOCAL_DELIVERY" && o.status !== "DELIVERED"
    ).length;
    const lowStockSkus = products.flatMap((p) =>
      p.variants
        .filter((v) => v.stockOnHand <= 8)
        .map((v) => ({ product: p.title, variant: v }))
    );

    return {
      totalRevenuePaise,
      pendingPickups,
      pendingDeliveries,
      lowStockSkus,
    };
  }, [orders, products]);

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "posters", label: "Posters", icon: ImageIcon },
    { id: "pricing", label: "Pricing", icon: BadgePercent },
    { id: "orders", label: "Orders", icon: Package },
    { id: "pos", label: "POS", icon: ScanBarcode },
    { id: "catalog", label: "Catalog", icon: Boxes },
    { id: "zones", label: "Zones", icon: MapPin },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row max-w-[1440px] mx-auto w-full px-3 sm:px-6 py-4 gap-5">
      {/* Matte Black iOS Sidebar */}
      <aside className="lg:w-60 shrink-0 glass-dark rounded-[30px] p-4 flex flex-col justify-between gap-6 lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)]">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2 pt-1">
            <div className="w-8 h-8 rounded-full bg-crimson text-white flex items-center justify-center font-mono font-bold text-xs">
              M²
            </div>
            <div>
              <div className="text-sm font-semibold tracking-[0.14em] text-white">
                M SQUARE
              </div>
              <div className="text-xs font-mono text-dark-card-muted">
                CHIKHLI ADMIN
              </div>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative px-4 py-2.5 rounded-full text-sm font-medium flex items-center gap-2.5 whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "text-[#121316] font-semibold"
                      : "text-zinc-300 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="msq-admin-tab"
                      transition={{
                        type: "spring",
                        stiffness: 350,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-full bg-white -z-10"
                    />
                  )}
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex lg:flex-col gap-2 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={toggleTheme}
            className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-medium text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            {theme === "charcoal" ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span>Dark Mode</span>
              </>
            )}
          </button>

          <Link
            href="/"
            className="px-3.5 py-2 rounded-full bg-white text-[#121316] hover:bg-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <span>Storefront</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            onClick={handleAdminLogout}
            className="px-3.5 py-2 rounded-full bg-crimson hover:opacity-90 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>

          <button
            type="button"
            onClick={resetDemoState}
            className="px-3.5 py-1.5 rounded-full text-xs font-mono text-zinc-400 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Demo</span>
          </button>
        </div>
      </aside>

      {/* Workspace */}
      <div className="flex-1 min-w-0 space-y-5 pb-10">
        {activeTab === "overview" && (
          <div className="space-y-5">
            <div className="glass-surface rounded-[28px] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-semibold text-ink">
                  Dashboard
                </h1>
                <p className="text-sm text-ink-muted">
                  Chikhli Storefront &amp; Warehouse
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("posters")}
                  className="btn-glass px-4 py-2 rounded-full text-sm font-medium cursor-pointer"
                >
                  Posters
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("pricing")}
                  className="btn-monochrome px-4 py-2 rounded-full text-sm font-semibold cursor-pointer"
                >
                  Pricing
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("pos")}
                  className="btn-crimson px-4 py-2 rounded-full text-sm font-semibold cursor-pointer"
                >
                  Walk-In POS
                </button>
              </div>
            </div>

            {/* Black / White / Red KPI Tiles */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="glass-dark rounded-[26px] p-5 space-y-1.5">
                <span className="text-xs font-mono text-dark-card-muted">
                  Revenue
                </span>
                <div className="text-3xl font-mono font-bold">
                  {formatINR(stats.totalRevenuePaise)}
                </div>
                <div className="text-xs text-dark-card-muted">
                  {orders.length} orders
                </div>
              </div>

              <div className="glass-surface rounded-[26px] p-5 space-y-1.5">
                <span className="text-xs font-mono text-ink-muted flex items-center gap-1.5">
                  <Store className="w-4 h-4 text-ink" />
                  Pickups
                </span>
                <div className="text-3xl font-mono font-bold text-ink">
                  {stats.pendingPickups}
                </div>
                <div className="text-xs text-ink-muted">Chikhli HQ</div>
              </div>

              <div className="glass-surface rounded-[26px] p-5 space-y-1.5">
                <span className="text-xs font-mono text-ink-muted flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-crimson" />
                  Deliveries
                </span>
                <div className="text-3xl font-mono font-bold text-ink">
                  {stats.pendingDeliveries}
                </div>
                <div className="text-xs text-ink-muted">Navsari/Valsad</div>
              </div>

              <div className="glass-surface rounded-[26px] p-5 space-y-1.5">
                <span className="text-xs font-mono text-ink-muted">
                  Exchanges
                </span>
                <div className="text-3xl font-mono font-bold text-crimson">
                  {exchanges.length}
                </div>
                <div className="text-xs text-ink-muted">Open requests</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="glass-surface rounded-[28px] p-5 space-y-3">
                <h3 className="text-sm font-semibold text-ink">
                  Low Stock (≤ 8)
                </h3>
                <div className="space-y-2">
                  {stats.lowStockSkus.map((entry) => (
                    <div
                      key={entry.variant.id}
                      className="rounded-2xl bg-field px-4 py-3 flex items-center justify-between text-sm"
                    >
                      <span className="font-medium text-ink truncate">
                        {entry.product} · {entry.variant.sizeLabel}
                      </span>
                      <span className="font-mono font-bold text-crimson shrink-0">
                        {entry.variant.stockOnHand} left
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-surface rounded-[28px] p-5 space-y-3">
                <h3 className="text-sm font-semibold text-ink">
                  Recent Stock Ledger
                </h3>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {movements.map((mov) => (
                    <div
                      key={mov.id}
                      className="rounded-2xl bg-field px-4 py-3 flex items-center justify-between gap-2 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-ink truncate">
                          {mov.productTitle}
                        </div>
                        <div className="text-xs text-ink-muted truncate">
                          {mov.reason}
                        </div>
                      </div>
                      <span className="font-mono font-bold text-ink shrink-0">
                        {mov.delta > 0 ? `+${mov.delta}` : mov.delta}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <StaffSecurityCard />
          </div>
        )}

        {activeTab === "posters" && <AdminPostersTab />}
        {activeTab === "pricing" && <AdminPricingTab />}
        {activeTab === "orders" && <AdminOrdersZonesTab mode="orders" />}
        {activeTab === "pos" && <AdminPosTab />}
        {activeTab === "catalog" && <AdminCatalogTab />}
        {activeTab === "zones" && (
          <AdminOrdersZonesTab mode="zones-exchanges" />
        )}
      </div>
    </div>
  );
}
