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
        <h1 className="mb-6 text-2xl font-black tracking-tight text-zinc-900">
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
      <h1 className="text-2xl font-black tracking-tight text-zinc-900 sm:text-3xl">
        {t("cart.title")}
      </h1>
      <p className="mt-1 text-sm text-zinc-600">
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
                className="flex gap-3 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm sm:gap-4 sm:p-4"
              >
                <Link
                  href={
                    item.product
                      ? `/products/${item.product.slug}`
                      : "/products"
                  }
                  className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-zinc-100 sm:h-24 sm:w-24"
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
                      <h2 className="line-clamp-2 text-sm font-semibold text-zinc-900">
                        <Link
                          href={
                            item.product
                              ? `/products/${item.product.slug}`
                              : "/products"
                          }
                          className="hover:text-emerald-700"
                        >
                          {name}
                        </Link>
                      </h2>
                      {item.variant?.name ? (
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {item.variant.name}
                        </p>
                      ) : null}
                      <p className="mt-0.5 text-xs text-zinc-400">
                        {item.variant?.sku}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      disabled={mutating}
                      className="text-xs font-medium text-red-600 hover:text-red-700"
                    >
                      {t("cart.remove")}
                    </button>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                    <div className="flex items-center rounded-lg border border-zinc-300 bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(item.id, Math.max(1, item.quantity - 1))
                        }
                        disabled={mutating || item.quantity <= 1}
                        className="px-2 py-1 text-zinc-600 disabled:opacity-40"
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
                        className="px-2 py-1 text-zinc-600 disabled:opacity-40"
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
              <span className="text-xs text-zinc-500">
                {t("common.loading")}
              </span>
            ) : null}
          </div>
        </section>

        <aside aria-label={t("checkout.summary")} className="space-y-4">
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-zinc-900">
              {t("checkout.summary")}
            </h2>

            <form onSubmit={handleCoupon} className="mt-4">
              <label
                htmlFor="coupon"
                className="text-sm font-medium text-zinc-700"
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
                <p className="mt-2 text-xs text-red-600" role="alert">
                  {couponError}
                </p>
              ) : null}
            </form>

            {cart?.coupon ? (
              <div className="mt-3 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-sm">
                <span className="font-medium text-emerald-800">
                  {cart.coupon.code}
                </span>
                <button
                  type="button"
                  onClick={() => removeCoupon()}
                  className="text-xs font-semibold text-emerald-800 underline"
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
                    tone="emerald"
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
                <div className="border-t border-zinc-200 pt-3">
                  <Row
                    label={t("cart.total")}
                    value={money(summary.total)}
                    bold
                  />
                </div>
              </dl>
            ) : (
              <p className="mt-4 text-sm text-zinc-500">
                {t("common.loading")}
              </p>
            )}

            <Link href="/checkout" className={`${buttonPrimary} mt-5 w-full`}>
              {t("cart.checkout")}
            </Link>
            <p className="mt-2 text-center text-xs text-zinc-500">
              {t("home.trust.payment_text")}
            </p>
          </div>

          {summary?.shipping === 0 ? null : (
            <p className="rounded-lg bg-amber-50 px-4 py-3 text-xs text-amber-800">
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
  tone?: "emerald";
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className={bold ? "font-bold text-zinc-900" : "text-zinc-600"}>
        {label}
      </dt>
      <dd
        className={`${bold ? "text-base font-bold text-zinc-900" : tone === "emerald" ? "font-medium text-emerald-700" : "text-zinc-900"}`}
      >
        {value}
      </dd>
    </div>
  );
}
