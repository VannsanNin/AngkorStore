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
    <footer className="mt-16 border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-lg font-black text-surface">
              A
            </span>
            <span className="text-lg font-black tracking-tight text-primary">
              Angkor<span className="text-accent">Store</span>
            </span>
          </Link>
          <p className="text-muted mt-3 text-sm leading-relaxed">
            {t("footer.about_text")}
          </p>
          <p className="text-muted mt-3 text-sm">
            {settings?.store.address ?? "Phnom Penh, Cambodia"}
          </p>
        </div>

        <div>
          <h2 className="text-sm font-semibold tracking-wide text-primary uppercase">
            {t("footer.shop")}
          </h2>
          <ul className="text-muted mt-3 space-y-2 text-sm">
            <li>
              <Link href="/products" className="hover:text-accent-hover">
                {t("products.title")}
              </Link>
            </li>
            <li>
              <Link
                href="/products?sort=popular"
                className="hover:text-accent-hover"
              >
                {t("home.best_sellers")}
              </Link>
            </li>
            <li>
              <Link
                href="/products?sort=newest"
                className="hover:text-accent-hover"
              >
                {t("home.new_arrivals")}
              </Link>
            </li>
            <li>
              <Link href="/wishlist" className="hover:text-accent-hover">
                {t("nav.wishlist")}
              </Link>
            </li>
            <li>
              <Link href="/cart" className="hover:text-accent-hover">
                {t("nav.cart")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold tracking-wide text-primary uppercase">
            {t("footer.support")}
          </h2>
          <ul className="text-muted mt-3 space-y-2 text-sm">
            <li>
              <Link href="/track-order" className="hover:text-accent-hover">
                {t("order.track")}
              </Link>
            </li>
            <li>
              <Link href="/shipping" className="hover:text-accent-hover">
                {t("footer.shipping")}
              </Link>
            </li>
            <li>
              <Link href="/returns" className="hover:text-accent-hover">
                {t("footer.returns")}
              </Link>
            </li>
            <li>
              <Link href="/faq" className="hover:text-accent-hover">
                {t("footer.faq")}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-accent-hover">
                {t("nav.contact")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold tracking-wide text-primary uppercase">
            {t("footer.company")}
          </h2>
          <ul className="text-muted mt-3 space-y-2 text-sm">
            <li>
              <Link href="/about" className="hover:text-accent-hover">
                {t("nav.about")}
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-accent-hover">
                {t("footer.privacy")}
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-accent-hover">
                {t("footer.terms")}
              </Link>
            </li>
            <li>
              <Link href="/account" className="hover:text-accent-hover">
                {t("nav.account")}
              </Link>
            </li>
          </ul>

          <div className="text-muted mt-4 space-y-1 text-sm">
            <p>
              <a
                href={`mailto:${settings?.store.email ?? "support@angkorstore.test"}`}
                className="hover:text-accent-hover"
              >
                {settings?.store.email ?? "support@angkorstore.test"}
              </a>
            </p>
            <p>{settings?.store.phone ?? "+855 12 345 678"}</p>
          </div>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="text-muted mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 text-xs sm:flex-row">
          <p>
            © {year} {storeName}
            {locale === "km" && settings?.store.name_km
              ? ` · ${settings.store.name_km}`
              : ""}
            . {t("footer.rights")}
          </p>
          <div className="flex items-center gap-3">
            <span className="rounded border border-border px-2 py-1 font-semibold">
              COD
            </span>
            <span className="rounded border border-border px-2 py-1 font-semibold">
              KHQR
            </span>
            <span className="rounded border border-border px-2 py-1 font-semibold">
              ABA PayWay
            </span>
            <span className="rounded border border-border px-2 py-1 font-semibold">
              Wing
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
