"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, passcode }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Access denied.");
      } else {
        router.replace("/admin");
        router.refresh();
      }
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md glass-dark rounded-lg p-7 sm:p-9 space-y-5"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-md bg-white p-1 flex items-center justify-center shrink-0">
            <Image
              src="/images/msquare-mark.png"
              alt="M Square"
              width={36}
              height={36}
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-white">
              Staff &amp; Admin Login
            </h1>
            <p className="text-xs text-dark-card-muted">
              Restricted to Chikhli Warehouse Admins
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-md bg-crimson/20 border border-crimson/50 px-4 py-2.5 text-sm text-white">
            {error}
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-dark-card-muted mb-1.5">
              Admin Phone or Email
            </label>
            <input
              required
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Staff phone or email"
              className="w-full rounded-md bg-white/10 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-zinc-400 focus:outline-none focus:border-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-dark-card-muted mb-1.5">
              Passcode
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter admin passcode"
                className="w-full rounded-md bg-white/10 border border-white/15 pl-10 pr-4 py-3 text-sm text-white placeholder:text-zinc-400 focus:outline-none focus:border-white"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-crimson rounded-md w-full py-3.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
        >
          {loading ? "Verifying..." : "Sign In to Admin"}
        </button>

        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-dark-card-muted">
          <Link href="/" className="hover:text-white">
            ← Storefront
          </Link>
          <Link href="/login" className="hover:text-white">
            Customer Login
          </Link>
        </div>
      </form>
    </div>
  );
}
