"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useLocale } from "@/components/locale-provider";
import {
  Badge,
  buttonPrimary,
  buttonSecondary,
  EmptyState,
  PageLoading,
  statusTone,
} from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { statusLabel } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import type { Order } from "@/types/store";

interface PaymentStatus {
  id: number;
  status: string;
  provider: string;
  amount: number;
  currency: string;
  order_number: string;
  order_status: string;
}

export default function CheckoutCompletePage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <CheckoutComplete />
    </Suspense>
  );
}

function CheckoutComplete() {
  const { t, money, locale } = useLocale();
  const { user } = useAuth();
  const params = useSearchParams();
  const orderNumber = params.get("order");
  const paymentId = params.get("payment");

  const [payment, setPayment] = useState<PaymentStatus | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const { data: order, reload } = useApi<Order>(
    orderNumber && user ? `/orders/${encodeURIComponent(orderNumber)}` : null,
    { enabled: orderNumber !== null && user !== null },
  );

  useEffect(() => {
    if (paymentId === null) {
      return;
    }

    let active = true;
    let timer: number | undefined;

    async function load(): Promise<void> {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1"}/payments/${paymentId}/status`,
          { headers: { Accept: "application/json" } },
        );
        const body = (await response.json()) as { data?: PaymentStatus };

        if (active && body.data) {
          setPayment(body.data);
          setPaymentError(null);

          if (body.data.status === "pending") {
            timer = window.setTimeout(load, 5000);
          }
        }
      } catch {
        if (active) {
          setPaymentError(t("common.error"));
        }
      }
    }

    load();

    return () => {
      active = false;

      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [paymentId, t]);

  if (!orderNumber) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState title={t("order.not_found")} hint={t("common.error")}>
          <Link href="/products" className={buttonPrimary}>
            {t("cart.continue")}
          </Link>
        </EmptyState>
      </div>
    );
  }

  const status = payment?.order_status ?? order?.status ?? "pending";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <span
            className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-2xl"
            aria-hidden="true"
          >
            ✓
          </span>
          <h1 className="mt-4 text-2xl font-black tracking-tight text-zinc-900">
            {t("checkout.success")}
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            {t("checkout.order_number")}:{" "}
            <strong className="text-zinc-900">{orderNumber}</strong>
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <Badge tone={statusTone(status)}>
              {statusLabel(status, locale)}
            </Badge>
            {payment ? (
              <Badge
                tone={
                  payment.status === "paid"
                    ? "emerald"
                    : payment.status === "failed"
                      ? "red"
                      : "amber"
                }
              >
                {payment.provider.toUpperCase()} · {payment.status}
              </Badge>
            ) : null}
          </div>
          {payment?.status === "pending" ? (
            <p className="mt-3 text-xs text-zinc-500">
              This page updates automatically when payment is confirmed.
            </p>
          ) : null}
          {paymentError ? (
            <p className="mt-2 text-xs text-red-600">{paymentError}</p>
          ) : null}
        </div>

        {order ? (
          <div className="mt-8">
            <h2 className="text-lg font-bold text-zinc-900">
              {t("order.details")}
            </h2>

            <ul className="mt-3 divide-y divide-zinc-100">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex justify-between gap-3 py-2 text-sm"
                >
                  <span className="text-zinc-700">
                    {item.product_name}{" "}
                    {item.variant_name ? `· ${item.variant_name}` : ""} ×{" "}
                    {item.quantity}
                  </span>
                  <span className="font-medium text-zinc-900">
                    {money(item.line_total)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-1 border-t border-zinc-200 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-zinc-600">{t("cart.subtotal")}</dt>
                <dd>{money(order.subtotal)}</dd>
              </div>
              {order.discount_total > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <dt>{t("cart.discount")}</dt>
                  <dd>− {money(order.discount_total)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-zinc-600">{t("cart.shipping")}</dt>
                <dd>{money(order.shipping_total)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-600">{t("cart.tax")}</dt>
                <dd>{money(order.tax_total)}</dd>
              </div>
              <div className="flex justify-between text-base font-bold">
                <dt>{t("cart.total")}</dt>
                <dd>{money(order.grand_total)}</dd>
              </div>
            </dl>

            <p className="mt-3 text-xs text-zinc-500">
              {t("order.placed")}:{" "}
              {formatDateTime(order.placed_at ?? order.created_at, locale)}
            </p>
          </div>
        ) : user === null ? (
          <p className="mt-6 rounded-lg bg-stone-50 px-4 py-3 text-center text-sm text-zinc-600">
            {t("checkout.login_hint")}{" "}
            <Link
              href={`/login?next=/checkout/complete?order=${orderNumber}`}
              className="font-semibold text-emerald-700 underline"
            >
              {t("nav.login")}
            </Link>
          </p>
        ) : null}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href={`/track-order?number=${encodeURIComponent(orderNumber)}`}
            className={buttonPrimary}
          >
            {t("order.track")}
          </Link>
          {order ? (
            <Link
              href={`/account/orders/${encodeURIComponent(order.number)}`}
              className={buttonSecondary}
            >
              {t("order.details")}
            </Link>
          ) : null}
          <button type="button" onClick={reload} className={buttonSecondary}>
            {t("common.retry")}
          </button>
        </div>
      </div>
    </div>
  );
}
