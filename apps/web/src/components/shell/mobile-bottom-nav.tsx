"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Grid2x2, Home, Package, ShoppingBag, User } from "lucide-react";
import { useMSquare } from "@/context/msquare-store";

export function MobileBottomNav() {
  const pathname = usePathname() || "/";
  const { cartCount, setCartOpen, customerSession } = useMSquare();

  // Hide on admin, checkout, and product detail (product detail renders its own sticky Add-to-Bag bar)
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/product/")
  ) {
    return null;
  }

  const tabs = [
    {
      label: "Home",
      href: "/",
      icon: Home,
      active: pathname === "/",
    },
    {
      label: "Shop",
      href: "/shop/men",
      icon: Grid2x2,
      active: pathname.startsWith("/shop"),
    },
    {
      label: "Orders",
      href: "/orders",
      icon: Package,
      active: pathname.startsWith("/orders"),
    },
    {
      label: customerSession ? "Account" : "Login",
      href: "/login",
      icon: User,
      active: pathname.startsWith("/login"),
    },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 px-2 pb-2 pt-1 pointer-events-none"
    >
      <div className="glass-nav pointer-events-auto grid grid-cols-5 items-center py-1.5 px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                tab.active ? "text-crimson font-semibold" : "text-ink-soft"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-md text-[11px] font-medium text-ink-soft hover:text-ink cursor-pointer"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded bg-crimson text-crimson-ink text-[10px] font-mono font-bold flex items-center justify-center leading-none">
                {cartCount}
              </span>
            )}
          </div>
          <span>Bag</span>
        </button>
      </div>
    </nav>
  );
}
