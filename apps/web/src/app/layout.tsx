import type { Metadata } from "next";
import "./globals.css";
import { MSquareProvider } from "@/context/msquare-store";
import { AppShell } from "@/components/shell/app-shell";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://m-square-gilt.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "M SQUARE | Chikhli Menswear Studio",
    template: "%s | M SQUARE Menswear",
  },
  description:
    "Modern menswear store built for Chikhli, Navsari & Valsad. Heavyweight hoodies, baggy pants, tees, overshirts, track pants & socks — Chikhli pickup ₹0 or 24–48h local delivery.",
  keywords: [
    "M Square menswear",
    "Chikhli clothing store",
    "Navsari menswear",
    "Valsad menswear",
    "baggy pants Chikhli",
    "oversized hoodies Gujarat",
  ],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "M SQUARE",
    title: "M SQUARE | Chikhli Menswear Studio",
    description:
      "Chikhli Warehouse Pickup ₹0 or 24–48h Home Delivery across Navsari & Valsad districts.",
    images: [
      {
        url: "/images/hero-editorial.jpg",
        width: 1200,
        height: 630,
        alt: "M Square Menswear Chikhli Studio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "M SQUARE | Chikhli Menswear Studio",
    description:
      "Monochrome cuts built for Chikhli, Navsari & Valsad. Free delivery above ₹1,500.",
    images: ["/images/hero-editorial.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-canvas text-ink selection:bg-crimson selection:text-crimson-ink">
        <div className="msq-ambient-backdrop" aria-hidden="true" />
        <MSquareProvider>
          <AppShell>{children}</AppShell>
        </MSquareProvider>
      </body>
    </html>
  );
}
