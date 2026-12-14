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
import { localizedName } from "@/lib/i18n";
import { imageUrl } from "@/lib/images";
import { useApi } from "@/lib/use-api";
import type { HomeData } from "@/types/store";

export default function HomePage() {
  const { t, locale, settings } = useLocale();
  const { data, loading, error, reload } = useApi<HomeData>("/home");
  const [slide, setSlide] = useState(0);

  const banners = data?.banners ?? [];

  useEffect(() => {
    if (banners.length < 2) {
      return;
    }

    const timer = window.setInterval(() => {
      setSlide((current) => (current + 1) % banners.length);
    }, 6000);

    return () => window.clearInterval(timer);
  }, [banners.length]);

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

  const activeBanner = banners[slide] ?? banners[0] ?? null;
  const bannerTitle = activeBanner
    ? locale === "km" && activeBanner.title_km
      ? activeBanner.title_km
      : activeBanner.title
    : locale === "km"
      ? "សូមស្វាគមន៍មកកាន់ AngkorStore"
      : "Everything you need, delivered across Cambodia";
  const bannerSubtitle = activeBanner
    ? locale === "km" && activeBanner.subtitle_km
      ? activeBanner.subtitle_km
      : activeBanner.subtitle
    : t("home.trust.delivery_text");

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
      >
        {activeBanner?.image_path ? (
          <>
            <Image
              src={imageUrl(activeBanner.image_path) ?? ""}
              alt={bannerTitle}
              fill
              priority
              sizes="100vw"
              className="object-cover opacity-60"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/90 via-emerald-950/60 to-transparent" />
          </>
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,#0f766e_0%,#064e3b_45%,#022c22_100%)]" />
        )}

        <div className="relative mx-auto flex min-h-[320px] max-w-7xl flex-col justify-center gap-4 px-4 py-12 sm:min-h-[380px]">
          <p className="text-sm font-semibold tracking-widest text-emerald-300 uppercase">
            {t("brand.tagline")}
          </p>
          <h1 className="max-w-2xl text-3xl leading-tight font-black tracking-tight sm:text-4xl lg:text-5xl">
            {bannerTitle}
          </h1>
          {bannerSubtitle ? (
            <p className="max-w-xl text-base text-emerald-50/90">
              {bannerSubtitle}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={activeBanner?.link_url ?? "/products"}
              className="rounded-lg bg-white px-5 py-3 text-sm font-bold text-emerald-900 shadow-lg transition hover:bg-emerald-50"
            >
              {t("home.hero.cta")}
            </Link>
            <Link
              href="/products?sort=newest"
              className="rounded-lg border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              {t("home.new_arrivals")}
            </Link>
          </div>

          {banners.length > 1 ? (
            <div
              className="flex gap-2 pt-4"
              role="tablist"
              aria-label="Banners"
            >
              {banners.map((banner, index) => (
                <button
                  key={banner.id}
                  type="button"
                  role="tab"
                  aria-selected={index === slide}
                  aria-label={banner.title}
                  onClick={() => setSlide(index)}
                  className={`h-2 rounded-full transition-all ${
                    index === slide
                      ? "w-8 bg-white"
                      : "w-2 bg-white/50 hover:bg-white/80"
                  }`}
                />
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section
        className="border-b border-zinc-200 bg-white"
        aria-label="Why shop with us"
      >
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-6 sm:grid-cols-3">
          {[
            {
              icon: "🚚",
              title: t("home.trust.delivery"),
              text: t("home.trust.delivery_text"),
            },
            {
              icon: "💳",
              title: t("home.trust.payment"),
              text: t("home.trust.payment_text"),
            },
            {
              icon: "✅",
              title: t("home.trust.quality"),
              text: t("home.trust.quality_text"),
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-3 rounded-xl bg-stone-50 p-4"
            >
              <span aria-hidden="true" className="text-2xl">
                {item.icon}
              </span>
              <div>
                <p className="text-sm font-semibold text-zinc-900">
                  {item.title}
                </p>
                <p className="text-xs text-zinc-600">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10">
        {loading && !data ? (
          <>
            <div className="h-8 w-48 animate-pulse rounded bg-zinc-200" />
            <GridSkeleton count={8} />
          </>
        ) : null}

        {data && data.categories.length > 0 ? (
          <section aria-labelledby="home-categories">
            <SectionHeader
              title={t("home.categories")}
              href="/products"
              linkLabel={t("home.view_all")}
            />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
              {data.categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/products?category=${category.slug}`}
                  className="group flex flex-col items-center gap-2 rounded-xl border border-zinc-200 bg-white p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
                >
                  <span className="relative grid h-16 w-16 place-items-center overflow-hidden rounded-full bg-emerald-50 text-2xl">
                    {category.image_path ? (
                      <Image
                        src={imageUrl(category.image_path) ?? ""}
                        alt={localizedName(category, locale)}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    ) : (
                      <span aria-hidden="true">🛍️</span>
                    )}
                  </span>
                  <span className="line-clamp-2 text-xs font-semibold text-zinc-800 group-hover:text-emerald-700">
                    {localizedName(category, locale)}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {data && data.flash_sales.length > 0 ? (
          <section aria-labelledby="home-flash">
            <SectionHeader
              title={t("home.flash_sales")}
              href="/products?sort=popular"
              linkLabel={t("home.view_all")}
            />
            <ProductGrid products={data.flash_sales.slice(0, 4)} />
          </section>
        ) : null}

        {data && data.featured.length > 0 ? (
          <section aria-labelledby="home-featured">
            <SectionHeader
              title={t("home.featured")}
              href="/products?sort=rating"
              linkLabel={t("home.view_all")}
            />
            <ProductGrid products={data.featured.slice(0, 8)} />
          </section>
        ) : null}

        {data && data.new_arrivals.length > 0 ? (
          <section aria-labelledby="home-new">
            <SectionHeader
              title={t("home.new_arrivals")}
              href="/products?sort=newest"
              linkLabel={t("home.view_all")}
            />
            <ProductGrid products={data.new_arrivals.slice(0, 8)} />
          </section>
        ) : null}

        {data && data.best_sellers.length > 0 ? (
          <section aria-labelledby="home-best">
            <SectionHeader
              title={t("home.best_sellers")}
              href="/products?sort=popular"
              linkLabel={t("home.view_all")}
            />
            <ProductGrid products={data.best_sellers.slice(0, 8)} />
          </section>
        ) : null}
      </div>
    </>
  );
}
