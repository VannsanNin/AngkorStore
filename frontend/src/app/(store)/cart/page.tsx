"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/cart-provider";
import { useLocale } from "@/components/locale-provider";
import { useToast } from "@/components/toast-provider";
import {
  buttonPrimary,
  buttonSecondary,
  EmptyState,
  inputClass,
  PageLoading,
  Price,
} from "@/components/ui";
import { localizedName } from "@/lib/i18n";
import { imageUrl } from "@/lib/images";

export default function CartPage() {
  const { t, locale, money } = useLocale();
  const {
    cart,
    summary,
    loading,
    mutating,
    updateItem,
    removeItem,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const { push } = useToast();
  const [code, setCode] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);

  if (loading && !cart) {
    return <PageLoading label={t("common.loading")} />;
  }

  const items = cart?.items ?? [];

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="mb-6 text-2xl font-black tracking-tight text-primary">
          {t("cart.title")}
        </h1>
        <EmptyState title={t("cart.empty")} hint={t("cart.empty_hint")}>
          <Link href="/products" className={buttonPrimary}>
            {t("cart.continue")}
          </Link>
        </EmptyState>
      </div>
    );
  }

  async function handleCoupon(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setCouponError(null);

    try {
      await applyCoupon(code.trim().toUpperCase());
      setCode("");
      push(t("cart.coupon_applied"));
    } catch (caught) {
      setCouponError(
        caught instanceof Error ? caught.message : t("common.error"),
      );
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="text-2xl font-black tracking-tight text-primary sm:text-3xl">
        {t("cart.title")}
      </h1>
      <p className="text-muted mt-1 text-sm">
        {cart?.item_count ?? 0}{" "}
        {cart?.item_count === 1 ? t("cart.item") : t("cart.items")}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <section aria-label={t("cart.title")} className="space-y-3">
          {items.map((item) => {
            const name = item.product
              ? localizedName(item.product, locale)
              : "Product";
            const max = Math.max(1, item.variant?.stock ?? 99);

            return (
              <article
                key={item.id}
                className="flex gap-3 rounded-xl border border-border bg-surface p-3 shadow-sm sm:gap-4 sm:p-4"
              >
                <Link
                  href={
                    item.product
                      ? `/products/${item.product.slug}`
                      : "/products"
                  }
                  className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-background sm:h-24 sm:w-24"
                >
                  {item.product?.image ? (
                    <Image
                      src={imageUrl(item.product.image) ?? ""}
                      alt={name}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  ) : null}
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="line-clamp-2 text-sm font-semibold text-primary">
                        <Link
                          href={
                            item.product
                              ? `/products/${item.product.slug}`
                              : "/products"
                          }
                          className="hover:text-accent-hover"
                        >
                          {name}
                        </Link>
                      </h2>
                      {item.variant?.name ? (
                        <p className="text-muted mt-0.5 text-xs">
                          {item.variant.name}
                        </p>
                      ) : null}
                      <p className="text-muted mt-0.5 text-xs">
                        {item.variant?.sku}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      disabled={mutating}
                      className="text-xs font-medium text-error hover:text-error"
                    >
                      {t("cart.remove")}
                    </button>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                    <div className="flex items-center rounded-lg border border-border bg-surface">
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(item.id, Math.max(1, item.quantity - 1))
                        }
                        disabled={mutating || item.quantity <= 1}
                        className="text-muted px-2 py-1 disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className="w-8 text-center text-sm font-medium">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(item.id, Math.min(max, item.quantity + 1))
                        }
                        disabled={mutating || item.quantity >= max}
                        className="text-muted px-2 py-1 disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>

                    <Price amount={item.line_total} />
                  </div>
                </div>
              </article>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link href="/products" className={buttonSecondary}>
              ← {t("cart.continue")}
            </Link>
            {mutating ? (
              <span className="text-muted text-xs">{t("common.loading")}</span>
            ) : null}
          </div>
        </section>

        <aside aria-label={t("checkout.summary")} className="space-y-4">
          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">
            <h2 className="text-lg font-bold text-primary">
              {t("checkout.summary")}
            </h2>

            <form onSubmit={handleCoupon} className="mt-4">
              <label
                htmlFor="coupon"
                className="text-muted text-sm font-medium"
              >
                {t("cart.coupon")}
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="coupon"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  className={inputClass}
                  placeholder="WELCOME10"
                />
                <button
                  type="submit"
                  disabled={mutating || code.trim() === ""}
                  className={buttonSecondary}
                >
                  {t("cart.apply_coupon")}
                </button>
              </div>
              {couponError ? (
                <p className="mt-2 text-xs text-error" role="alert">
                  {couponError}
                </p>
              ) : null}
            </form>

            {cart?.coupon ? (
              <div className="mt-3 flex items-center justify-between rounded-lg bg-accent/10 px-3 py-2 text-sm">
                <span className="font-medium text-accent">
                  {cart.coupon.code}
                </span>
                <button
                  type="button"
                  onClick={() => removeCoupon()}
                  className="text-xs font-semibold text-accent underline"
                >
                  {t("cart.remove_coupon")}
                </button>
              </div>
            ) : null}

            {summary ? (
              <dl className="mt-5 space-y-2 text-sm">
                <Row
                  label={t("cart.subtotal")}
                  value={money(summary.subtotal)}
                />
                {summary.discount > 0 ? (
                  <Row
                    label={t("cart.discount")}
                    value={`− ${money(summary.discount)}`}
                    tone="success"
                  />
                ) : null}
                <Row
                  label={t("cart.shipping")}
                  value={
                    summary.shipping === 0
                      ? t("common.free")
                      : money(summary.shipping)
                  }
                />
                <Row label={t("cart.tax")} value={money(summary.tax)} />
                <div className="border-t border-border pt-3">
                  <Row
                    label={t("cart.total")}
                    value={money(summary.total)}
                    bold
                  />
                </div>
              </dl>
            ) : (
              <p className="text-muted mt-4 text-sm">{t("common.loading")}</p>
            )}

            <Link href="/checkout" className={`${buttonPrimary} mt-5 w-full`}>
              {t("cart.checkout")}
            </Link>
            <p className="text-muted mt-2 text-center text-xs">
              {t("home.trust.payment_text")}
            </p>
          </div>

          {summary?.shipping === 0 ? null : (
            <p className="rounded-lg bg-accent/10 px-4 py-3 text-xs text-accent">
              {t("home.trust.delivery_text")}
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  bold = false,
  tone,
}: {
  label: string;
  value: string;
  bold?: boolean;
  tone?: "success";
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className={bold ? "font-bold text-primary" : "text-muted"}>
        {label}
      </dt>
      <dd
        className={`${bold ? "text-base font-bold text-primary" : tone === "success" ? "font-medium text-success" : "text-primary"}`}
      >
        {value}
      </dd>
    </div>
  );
}
