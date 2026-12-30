import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { AppProviders } from "@/components/app-providers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "AngkorStore — Cambodia's online store",
    template: "%s | AngkorStore",
  },
  description:
    "Shop electronics, fashion, beauty, home and groceries online in Cambodia. Fast delivery, KHQR and cash on delivery.",
  keywords: [
    "Cambodia online store",
    "AngkorStore",
    "KHQR payment",
    "Phnom Penh delivery",
    "electronics Cambodia",
  ],
  openGraph: {
    type: "website",
    siteName: "AngkorStore",
    title: "AngkorStore — Cambodia's online store",
    description:
      "Genuine products, fair prices and delivery across Cambodia. Pay with COD, KHQR, ABA PayWay or Wing.",
    locale: "en_US",
    alternateLocale: ["km_KH"],
  },
  twitter: {
    card: "summary_large_image",
    title: "AngkorStore — Cambodia's online store",
    description: "Genuine products, fair prices and delivery across Cambodia.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-primary">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
