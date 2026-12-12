import type { Metadata } from "next";
import "./globals.css";
import { MSquareProvider } from "@/context/msquare-store";
import { AppShell } from "@/components/shell/app-shell";
import { getAdminSession, getCustomerSession } from "@/lib/auth-session";
import { isGoogleAuthConfigured } from "@/lib/better-auth";
import {
  AdminScopedOps,
  getAdminScopedOps,
  getPublicStoreSnapshot,
  PublicStoreSnapshot,
} from "@/lib/store-repository";

export const dynamic = "force-dynamic";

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

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let publicSnapshot: PublicStoreSnapshot | null = null;
  let initialOps: AdminScopedOps | null = null;
  let customerSession: {
    name: string;
    phone: string;
    email?: string | null;
    image?: string | null;
    defaultLocationId?: string | null;
    defaultAddress?: string | null;
  } | null = null;

  try {
    const [snapshot, adminSession, customer] = await Promise.all([
      getPublicStoreSnapshot(),
      getAdminSession(),
      getCustomerSession(),
    ]);
    publicSnapshot = snapshot;
    if (customer) {
      customerSession = {
        name: customer.name,
        phone: customer.phone,
        email: customer.email ?? null,
        image: customer.image ?? null,
        defaultLocationId: customer.defaultLocationId ?? null,
        defaultAddress: customer.defaultAddress ?? null,
      };
    }
    if (adminSession) {
      initialOps = await getAdminScopedOps();
    } else if (customer) {
      initialOps = await getAdminScopedOps({
        phone: customer.phone,
        email: customer.email ?? undefined,
      });
    }
  } catch (err) {
    console.error("RootLayout DB snapshot warning:", err);
  }

  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-canvas text-ink selection:bg-crimson selection:text-crimson-ink">
        <div className="msq-ambient-backdrop" aria-hidden="true" />
        <MSquareProvider
          initialSnapshot={publicSnapshot}
          initialOps={initialOps}
          initialCustomer={customerSession}
          initialGoogleAuthEnabled={isGoogleAuthConfigured()}
        >
          <AppShell>{children}</AppShell>
        </MSquareProvider>
      </body>
    </html>
  );
}
