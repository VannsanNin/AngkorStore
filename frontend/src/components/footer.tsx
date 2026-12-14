"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLocale } from "@/components/locale-provider";

export function Footer() {
  const { t, settings, locale } = useLocale();
  const storeName = settings?.store.name ?? "AngkorStore";
  const [year, setYear] = useState<string>("");

  useEffect(() => {
    setYear(String(new Date().getFullYear()));
  }, []);

  return (
    <footer className="mt-16 border-t border-zinc-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-700 text-lg font-black text-white">
              A
            </span>
            <span className="text-lg font-black tracking-tight text-zinc-900">
              Angkor<span className="text-emerald-700">Store</span>
            </span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-zinc-600">
            {t("footer.about_text")}
          </p>
          <p className="mt-3 text-sm text-zinc-500">
            {settings?.store.address ?? "Phnom Penh, Cambodia"}
          </p>
        </div>

        <div>
          <h2 className="text-sm font-semibold tracking-wide text-zinc-900 uppercase">
            {t("footer.shop")}
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-zinc-600">
            <li>
              <Link href="/products" className="hover:text-emerald-700">
                {t("products.title")}
              </Link>
            </li>
            <li>
              <Link
                href="/products?sort=popular"
                className="hover:text-emerald-700"
              >
                {t("home.best_sellers")}
              </Link>
            </li>
            <li>
              <Link
                href="/products?sort=newest"
                className="hover:text-emerald-700"
              >
                {t("home.new_arrivals")}
              </Link>
            </li>
            <li>
              <Link href="/wishlist" className="hover:text-emerald-700">
                {t("nav.wishlist")}
              </Link>
            </li>
            <li>
              <Link href="/cart" className="hover:text-emerald-700">
                {t("nav.cart")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold tracking-wide text-zinc-900 uppercase">
            {t("footer.support")}
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-zinc-600">
            <li>
              <Link href="/track-order" className="hover:text-emerald-700">
                {t("order.track")}
              </Link>
            </li>
            <li>
              <Link href="/shipping" className="hover:text-emerald-700">
                {t("footer.shipping")}
              </Link>
            </li>
            <li>
              <Link href="/returns" className="hover:text-emerald-700">
                {t("footer.returns")}
              </Link>
            </li>
            <li>
              <Link href="/faq" className="hover:text-emerald-700">
                {t("footer.faq")}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-emerald-700">
                {t("nav.contact")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold tracking-wide text-zinc-900 uppercase">
            {t("footer.company")}
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-zinc-600">
            <li>
              <Link href="/about" className="hover:text-emerald-700">
                {t("nav.about")}
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-emerald-700">
                {t("footer.privacy")}
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-emerald-700">
                {t("footer.terms")}
              </Link>
            </li>
            <li>
              <Link href="/account" className="hover:text-emerald-700">
                {t("nav.account")}
              </Link>
            </li>
          </ul>

          <div className="mt-4 space-y-1 text-sm text-zinc-600">
            <p>
              <a
                href={`mailto:${settings?.store.email ?? "support@angkorstore.test"}`}
                className="hover:text-emerald-700"
              >
                {settings?.store.email ?? "support@angkorstore.test"}
              </a>
            </p>
            <p>{settings?.store.phone ?? "+855 12 345 678"}</p>
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-200">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 text-xs text-zinc-500 sm:flex-row">
          <p>
            © {year} {storeName}
            {locale === "km" && settings?.store.name_km
              ? ` · ${settings.store.name_km}`
              : ""}
            . {t("footer.rights")}
          </p>
          <div className="flex items-center gap-3">
            <span className="rounded border border-zinc-300 px-2 py-1 font-semibold">
              COD
            </span>
            <span className="rounded border border-zinc-300 px-2 py-1 font-semibold">
              KHQR
            </span>
            <span className="rounded border border-zinc-300 px-2 py-1 font-semibold">
              ABA PayWay
            </span>
            <span className="rounded border border-zinc-300 px-2 py-1 font-semibold">
              Wing
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
