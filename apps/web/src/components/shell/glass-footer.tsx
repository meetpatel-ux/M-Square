import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Phone } from "lucide-react";

export function GlassFooter() {
  return (
    <footer className="mt-16 px-3 sm:px-6 pb-8">
      <div className="max-w-7xl mx-auto glass-surface rounded-lg px-6 py-7 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-white border border-line p-0.5 flex items-center justify-center overflow-hidden">
              <Image
                src="/images/msquare-mark.png"
                alt="M Square"
                width={36}
                height={36}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="text-base font-semibold tracking-[0.12em] text-ink">
                M SQUARE · CHIKHLI
              </div>
              <div className="text-sm text-ink-muted">
                Pickup ₹0 · Navsari &amp; Valsad 24–48h
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm text-ink-soft">
            <Link href="/shop/men" className="hover:text-ink transition-colors">
              Men
            </Link>
            <Link href="/shop/women" className="hover:text-ink transition-colors">
              Women
            </Link>
            <Link href="/shop/kids" className="hover:text-ink transition-colors">
              Kids
            </Link>
            <Link href="/orders" className="hover:text-ink transition-colors">
              Orders
            </Link>
            <Link href="/contact" className="hover:text-ink transition-colors">
              Contact Us
            </Link>
          </div>
        </div>

        {/* Contact Numbers on Footer */}
        <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="tel:+917990229498"
              className="inline-flex items-center gap-1.5 text-ink font-medium hover:text-crimson transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-crimson" />
              <span>Mihir Patel:</span>
              <span className="font-mono">7990229498</span>
            </a>
            <a
              href="tel:+918849905718"
              className="inline-flex items-center gap-1.5 text-ink font-medium hover:text-crimson transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-crimson" />
              <span>Meet Patel:</span>
              <span className="font-mono">8849905718</span>
            </a>
          </div>
          <span className="text-xs text-ink-muted">
            Chikhli Warehouse · Navsari, Gujarat
          </span>
        </div>
      </div>
    </footer>
  );
}
