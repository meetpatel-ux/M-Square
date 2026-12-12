"use client";

import React, { useState } from "react";
import { CheckCircle2, MapPin, MessageCircle, Phone, Store } from "lucide-react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setSent(true);
    setName("");
    setPhone("");
    setMessage("");
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-8 space-y-8 w-full">
      <div className="glass-surface rounded-[30px] p-6 sm:p-8">
        <h1 className="text-3xl font-semibold text-ink">Contact Us</h1>
        <p className="text-sm text-ink-muted mt-1">
          Reach our Chikhli team directly for sizing help, pickup, or bulk
          orders.
        </p>
      </div>

      {/* Contact Numbers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="glass-dark rounded-[28px] p-6 space-y-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-dark-card-muted">
              M Square Co-Founder
            </span>
            <h2 className="text-2xl font-semibold text-white mt-1">
              Mihir Patel
            </h2>
            <p className="text-lg font-mono text-white mt-1">+91 7990229498</p>
          </div>
          <div className="flex gap-2.5">
            <a
              href="tel:+917990229498"
              className="btn-crimson px-4 py-2.5 rounded-full text-sm font-semibold inline-flex items-center gap-2"
            >
              <Phone className="w-4 h-4" />
              <span>Call Now</span>
            </a>
            <a
              href="https://wa.me/917990229498"
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 rounded-full bg-white text-[#121316] text-sm font-semibold inline-flex items-center gap-2 hover:bg-zinc-200 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>

        <div className="glass-surface rounded-[28px] p-6 space-y-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-ink-muted">
              M Square Co-Founder
            </span>
            <h2 className="text-2xl font-semibold text-ink mt-1">Meet Patel</h2>
            <p className="text-lg font-mono text-ink mt-1">+91 8849905718</p>
          </div>
          <div className="flex gap-2.5">
            <a
              href="tel:+918849905718"
              className="btn-crimson px-4 py-2.5 rounded-full text-sm font-semibold inline-flex items-center gap-2"
            >
              <Phone className="w-4 h-4" />
              <span>Call Now</span>
            </a>
            <a
              href="https://wa.me/918849905718"
              target="_blank"
              rel="noreferrer"
              className="btn-monochrome px-4 py-2.5 rounded-full text-sm font-semibold inline-flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      {/* Warehouse & Quick Message */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        <div className="md:col-span-5 glass-surface rounded-[28px] p-6 space-y-3">
          <div className="w-10 h-10 rounded-full bg-dark-card text-white flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-semibold text-ink">
            Chikhli Warehouse HQ
          </h3>
          <p className="text-sm text-ink-soft flex items-start gap-2">
            <MapPin className="w-4 h-4 text-crimson shrink-0 mt-0.5" />
            <span>
              Chikhli, Navsari District, Gujarat 396521
              <br />
              Open Daily: 10:00 AM – 8:00 PM
            </span>
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="md:col-span-7 glass-surface rounded-[28px] p-6 space-y-4"
        >
          <h3 className="text-lg font-semibold text-ink">Quick Inquiry</h3>
          {sent && (
            <div className="rounded-2xl bg-field px-4 py-2.5 text-sm text-ink flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-crimson" />
              <span>Message noted! Our Chikhli team will call you shortly.</span>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              className="rounded-2xl bg-field border border-line px-4 py-2.5 text-sm text-ink focus:outline-none focus:border-ink"
            />
            <input
              required
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Mobile Number"
              className="rounded-2xl bg-field border border-line px-4 py-2.5 text-sm font-mono text-ink focus:outline-none focus:border-ink"
            />
          </div>
          <textarea
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask about sizes, Chikhli pickup, or Navsari/Valsad delivery..."
            className="w-full rounded-2xl bg-field border border-line px-4 py-2.5 text-sm text-ink focus:outline-none focus:border-ink"
          />
          <button
            type="submit"
            className="btn-monochrome px-6 py-3 rounded-full text-sm font-semibold cursor-pointer"
          >
            Send Message
          </button>
        </form>
      </div>
    </div>
  );
}
