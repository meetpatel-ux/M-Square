"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { MotionConfig } from "motion/react";
import { GlassNavbar } from "./glass-navbar";
import { GlassFooter } from "./glass-footer";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { ConfirmAddModal } from "@/components/cart/confirm-add-modal";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const hideStoreChrome =
    pathname.startsWith("/admin") && pathname !== "/admin/login";

  return (
    <MotionConfig reducedMotion="user">
      {!hideStoreChrome && <GlassNavbar />}
      <main
        className={`flex-1 flex flex-col ${
          !hideStoreChrome ? "pb-20 md:pb-0" : ""
        }`}
      >
        {children}
      </main>
      {!hideStoreChrome && <GlassFooter />}
      {!hideStoreChrome && <MobileBottomNav />}
      <CartDrawer />
      <ConfirmAddModal />
    </MotionConfig>
  );
}
