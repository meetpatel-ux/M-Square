"use client";

import React, { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Lock, Mail, Smartphone } from "lucide-react";
import { useMSquare } from "@/context/msquare-store";
import { customerAuthClient } from "@/lib/auth-client";

type AuthMode = "mobile" | "email-signin" | "email-signup";

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function CustomerLoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams?.get("next") || "/";
  const safeNext = rawNext.startsWith("/admin") ? "/" : rawNext;

  const {
    customerSession,
    googleAuthEnabled,
    refreshAuthSessions,
    logoutCustomer,
  } = useMSquare();

  const [mode, setMode] = useState<AuthMode>("mobile");
  const [otpStep, setOtpStep] = useState<"phone" | "otp">("phone");

  // Shared inputs
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [demoOtpHint, setDemoOtpHint] = useState<string | null>(null);
  const [deliveryMode, setDeliveryMode] = useState<"SMS" | "PREVIEW" | null>(
    null
  );
  const [googleSetupNote, setGoogleSetupNote] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleSetupNote(false);
    if (!googleAuthEnabled) {
      setGoogleSetupNote(true);
      return;
    }
    setLoading(true);
    try {
      const res = await customerAuthClient.signIn.social({
        provider: "google",
        callbackURL: safeNext,
      });
      if (res?.error) {
        setError(res.error.message || "Google sign-in failed.");
        setLoading(false);
      }
    } catch {
      setError("Could not start Google sign-in.");
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/customer/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mode?: "SMS" | "PREVIEW";
        demoOtp?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to send OTP.");
      } else {
        setDeliveryMode(data.mode ?? "PREVIEW");
        setDemoOtpHint(data.demoOtp ?? null);
        setOtpStep("otp");
      }
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/customer/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, name, otp }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Invalid OTP.");
      } else {
        await refreshAuthSessions();
        router.replace(safeNext);
      }
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await customerAuthClient.signIn.email({
        email: email.trim(),
        password,
      });
      if (res?.error) {
        setError(res.error.message || "Invalid email or password.");
      } else {
        await refreshAuthSessions();
        router.replace(safeNext);
      }
    } catch {
      setError("Network error during email login.");
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await customerAuthClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      if (res?.error) {
        setError(res.error.message || "Could not create account.");
      } else {
        await refreshAuthSessions();
        router.replace(safeNext);
      }
    } catch {
      setError("Network error during sign up.");
    } finally {
      setLoading(false);
    }
  };

  if (customerSession) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 w-full">
        <div className="glass-surface p-8 text-center space-y-4">
          {customerSession.image ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={customerSession.image}
              alt={customerSession.name}
              className="w-16 h-16 mx-auto object-cover border border-line-strong rounded-md"
            />
          ) : (
            <div className="w-12 h-12 mx-auto bg-dark-card text-white flex items-center justify-center rounded-md">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          )}
          <div>
            <h1 className="text-2xl font-semibold text-ink">
              {customerSession.name}
            </h1>
            {customerSession.email && (
              <p className="text-sm text-ink-soft mt-0.5">
                {customerSession.email}
              </p>
            )}
            {customerSession.phone && (
              <p className="text-sm font-mono text-ink-muted mt-0.5">
                {customerSession.phone}
              </p>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => router.replace("/orders")}
              className="btn-monochrome px-5 py-2.5 text-sm font-semibold cursor-pointer"
            >
              My Orders
            </button>
            <Link
              href="/shop/men"
              className="btn-glass px-5 py-2.5 text-sm font-medium"
            >
              Shop Men
            </Link>
            <button
              type="button"
              onClick={logoutCustomer}
              className="btn-glass px-5 py-2.5 text-sm font-medium text-crimson cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[78vh] flex items-center justify-center px-4 py-10 w-full">
      <div className="w-full max-w-md glass-surface rounded-lg p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-md bg-white border border-line p-1 flex items-center justify-center shrink-0">
            <Image
              src="/images/msquare-mark.png"
              alt="M Square"
              width={36}
              height={36}
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-ink">
              Sign In or Join M Square
            </h1>
            <p className="text-sm text-ink-muted">
              Continue with Google, Email, or Mobile OTP
            </p>
          </div>
        </div>

        {/* Google One-Tap Button */}
        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleSignIn}
          className="w-full bg-white text-[#111215] border border-line-strong hover:bg-zinc-50 py-3 px-4 text-sm font-semibold flex items-center justify-center gap-2.5 cursor-pointer transition-colors disabled:opacity-50 rounded-md"
        >
          <GoogleGlyph />
          <span>Continue with Google</span>
        </button>

        {googleSetupNote && (
          <div className="bg-dark-card text-white p-4 space-y-1.5 text-xs rounded-md">
            <div className="font-semibold text-crimson">
              Google OAuth Keys Required on Server
            </div>
            <p className="text-dark-card-muted">
              Add{" "}
              <code className="font-mono text-white">GOOGLE_CLIENT_ID</code> &amp;{" "}
              <code className="font-mono text-white">GOOGLE_CLIENT_SECRET</code>{" "}
              in Vercel and register callback URI:
            </p>
            <div className="bg-white/10 p-2 font-mono break-all text-[11px] text-white rounded">
              https://m-square-gilt.vercel.app/api/customer-auth/callback/google
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 text-xs text-ink-muted">
          <span className="h-px flex-1 bg-line" />
          <span>or</span>
          <span className="h-px flex-1 bg-line" />
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-field border border-line text-xs font-semibold rounded">
          <button
            type="button"
            onClick={() => {
              setMode("mobile");
              setError(null);
            }}
            className={`py-2 cursor-pointer transition-colors ${
              mode === "mobile"
                ? "bg-accent text-accent-ink"
                : "text-ink-soft hover:text-ink"
            } rounded-md`}
          >
            Mobile OTP
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("email-signin");
              setError(null);
            }}
            className={`py-2 cursor-pointer transition-colors ${
              mode === "email-signin"
                ? "bg-accent text-accent-ink"
                : "text-ink-soft hover:text-ink"
            } rounded-md`}
          >
            Email Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("email-signup");
              setError(null);
            }}
            className={`py-2 cursor-pointer transition-colors ${
              mode === "email-signup"
                ? "bg-accent text-accent-ink"
                : "text-ink-soft hover:text-ink"
            } rounded-md`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="bg-crimson/15 border border-crimson/35 px-4 py-2.5 text-sm text-crimson rounded-md">
            {error}
          </div>
        )}

        {mode === "mobile" &&
          (otpStep === "phone" ? (
            <form onSubmit={handleSendOtp} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-ink-soft mb-1">
                  Full Name
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full bg-field border border-line px-4 py-3 text-sm text-ink focus:outline-none focus:border-ink rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-soft mb-1">
                  Mobile Number
                </label>
                <div className="relative">
                  <Smartphone className="w-4 h-4 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full bg-field border border-line pl-11 pr-4 py-3 text-sm font-mono text-ink focus:outline-none focus:border-ink rounded-md"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-crimson w-full py-3.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {loading ? "Sending OTP..." : "Send 6-Digit OTP"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-3.5">
              {deliveryMode === "SMS" && (
                <div className="bg-dark-card text-white px-4 py-3 text-sm rounded-md">
                  6-digit OTP sent via SMS to +91{" "}
                  {phone.replace(/\D/g, "").slice(-10)}.
                </div>
              )}

              {demoOtpHint && (
                <div className="bg-dark-card text-white px-4 py-3 text-sm flex items-center justify-between rounded-md">
                  <span>Preview OTP (No SMS Key)</span>
                  <span className="font-mono font-bold tracking-widest">
                    {demoOtpHint}
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-ink-soft mb-1">
                  Enter 6-Digit OTP
                </label>
                <input
                  required
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="6-digit OTP"
                  className="w-full bg-field border border-line px-4 py-3 text-center text-lg font-mono tracking-[0.35em] text-ink focus:outline-none focus:border-ink rounded-md"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-crimson w-full py-3.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {loading ? "Verifying..." : "Verify & Continue"}
              </button>

              <button
                type="button"
                onClick={() => setOtpStep("phone")}
                className="w-full text-sm text-ink-muted hover:text-ink cursor-pointer"
              >
                Change number
              </button>
            </form>
          ))}

        {mode === "email-signin" && (
          <form onSubmit={handleEmailSignIn} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-ink-soft mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-field border border-line pl-11 pr-4 py-3 text-sm text-ink focus:outline-none focus:border-ink rounded-md"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-soft mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  required
                  minLength={6}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full bg-field border border-line pl-11 pr-4 py-3 text-sm text-ink focus:outline-none focus:border-ink rounded-md"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-crimson w-full py-3.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {loading ? "Signing In..." : "Sign In with Email"}
            </button>
          </form>
        )}

        {mode === "email-signup" && (
          <form onSubmit={handleEmailSignUp} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-ink-soft mb-1">
                Full Name
              </label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full bg-field border border-line px-4 py-3 text-sm text-ink focus:outline-none focus:border-ink rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-soft mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-field border border-line pl-11 pr-4 py-3 text-sm text-ink focus:outline-none focus:border-ink rounded-md"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-soft mb-1">
                Create Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  required
                  minLength={6}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full bg-field border border-line pl-11 pr-4 py-3 text-sm text-ink focus:outline-none focus:border-ink rounded-md"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-crimson w-full py-3.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function CustomerLoginPage() {
  return (
    <Suspense fallback={null}>
      <CustomerLoginInner />
    </Suspense>
  );
}
