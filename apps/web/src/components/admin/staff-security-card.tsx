"use client";

import React, { useState } from "react";
import { CheckCircle2, KeyRound } from "lucide-react";

export function StaffSecurityCard() {
  const [currentPasscode, setCurrentPasscode] = useState("");
  const [newPasscode, setNewPasscode] = useState("");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleUpdatePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/staff/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPasscode, newPasscode }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Could not update passcode.");
      } else {
        setStatusMsg(data.message || "Admin passcode updated.");
        setCurrentPasscode("");
        setNewPasscode("");
      }
    } catch {
      setErrorMsg("Network error.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleUpdatePasscode}
      className="glass-surface rounded-[28px] p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-crimson" />
          <h3 className="text-sm font-semibold text-ink">
            Staff Account Security (scrypt DB Hash)
          </h3>
        </div>
        {statusMsg && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink">
            <CheckCircle2 className="w-3.5 h-3.5 text-crimson" />
            {statusMsg}
          </span>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-2xl bg-crimson/15 border border-crimson/35 px-3.5 py-2 text-xs font-medium text-crimson">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input
          required
          type="password"
          value={currentPasscode}
          onChange={(e) => setCurrentPasscode(e.target.value)}
          placeholder="Current passcode"
          className="rounded-2xl bg-field border border-line px-3.5 py-2.5 text-sm text-ink"
        />
        <input
          required
          minLength={8}
          type="password"
          value={newPasscode}
          onChange={(e) => setNewPasscode(e.target.value)}
          placeholder="New personal passcode (8+ chars)"
          className="rounded-2xl bg-field border border-line px-3.5 py-2.5 text-sm text-ink"
        />
        <button
          type="submit"
          disabled={saving}
          className="btn-monochrome rounded-full py-2.5 px-5 text-sm font-semibold cursor-pointer disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Personal Passcode"}
        </button>
      </div>
    </form>
  );
}
