"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLocale } from "@/components/locale-provider";
import {
  ErrorState,
  GridSkeleton,
  ProductGrid,
  SectionHeader,
} from "@/components/ui";
import { imageUrl } from "@/lib/images";
import { useApi } from "@/lib/use-api";
import type { Product } from "@/types/store";

export default function HomePage() {
  const { t, locale, settings } = useLocale();
  // Fetch products from the AngkorStore backend API.
  const { data, loading, error, reload } = useApi<Product[]>("/products");
  const [slide, setSlide] = useState(0);

  const products = data ?? [];
  const banners: never[] = [];

  useEffect(() => {
    // Placeholder effect kept for future use.
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <ErrorState
          message={error}
          onRetry={reload}
          retryLabel={t("common.retry")}
        />
      </div>
    );
  }

  const activeBanner = null;
  const bannerTitle = "Everything you need, delivered across Cambodia";
  const bannerSubtitle = t("home.trust.delivery_text");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "OnlineStore",
            name: settings?.store.name ?? "AngkorStore",
            url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
            email: settings?.store.email,
            telephone: settings?.store.phone,
            address: {
              "@type": "PostalAddress",
              addressLocality: "Phnom Penh",
              addressCountry: "KH",
            },
            potentialAction: {
              "@type": "SearchAction",
              target: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/products?q={search_term_string}`,
              "query-input": "required name=search_term_string",
            },
          }),
        }}
      />

      <section
        className="relative overflow-hidden bg-emerald-900 text-white"
        aria-label="Promotions"
        style={{ position: "relative" }}
      >
        {/* No banner from API - showing gradient background fallback */}
        <div
          className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,#0f766e_0%,#064e3b_45%,#022c22_100%)]"
          style={{ position: "relative" }}
        />

        <div className="relative mx-auto flex min-h-[320px] max-w-7xl flex-col justify-center gap-4 px-4 py-12 sm:min-h-[380px]">
          <p className="text-sm font-semibold tracking-widest text-emerald-300 uppercase">
            {t("brand.tagline")}
          </p>
          <h1 className="max-w-2xl text-3xl leading-tight font-black tracking-tight sm:text-4xl lg:text-5xl">
            {bannerTitle}
          </h1>
          <p className="max-w-xl text-base text-emerald-50/90">
            {bannerSubtitle}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/products"
              className="rounded-lg bg-white px-5 py-3 text-sm font-bold text-emerald-900 shadow-lg transition hover:bg-emerald-50"
            >
              {t("home.shop_now")}
            </Link>
            <Link
              href="/products?sort=newest"
              className="rounded-lg border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              {t("home.new_arrivals")}
            </Link>
          </div>
        </div>
      </section>

      <section
        className="border-b border-zinc-200 bg-white"
        aria-label="Product categories"
      >
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-6 sm:grid-cols-3">
          <div className="flex flex-col items-center gap-2 rounded-xl border border-zinc-200 bg-white p-3 text-center shadow-sm hover:border-emerald-300 hover:shadow-md">
            <span className="text-3xl">🛍️</span>
            <p className="text-sm font-semibold text-zinc-900">All Products</p>
            <Link
              href="/products"
              className="mt-2 text-sm font-medium text-emerald-600 hover:text-emerald-800"
            >
              View all
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10">
        {loading ? (
          <>
            <div className="h-8 w-48 animate-pulse rounded bg-zinc-200" />
            <GridSkeleton count={8} />
          </>
        ) : null}

        {/* Featured products */}
        {products.length > 0 ? (
          <section aria-labelledby="home-featured">
            <SectionHeader
              title={t("home.featured")}
              href="/products?sort=rating"
              linkLabel={t("home.view_all")}
            />
            <ProductGrid products={products.slice(0, 8)} />
          </section>
        ) : null}

        {/* New arrivals */}
        {products.length > 0 ? (
          <section aria-labelledby="home-new">
            <SectionHeader
              title={t("home.new_arrivals")}
              href="/products?sort=newest"
              linkLabel={t("home.view_all")}
            />
            <ProductGrid products={products.slice(0, 8)} />
          </section>
        ) : null}

        {/* Best sellers */}
        {products.length > 0 ? (
          <section aria-labelledby="home-best">
            <SectionHeader
              title={t("home.best_sellers")}
              href="/products?sort=popular"
              linkLabel={t("home.view_all")}
            />
            <ProductGrid products={products.slice(0, 8)} />
          </section>
        ) : null}
      </div>
    </>
  );
}
