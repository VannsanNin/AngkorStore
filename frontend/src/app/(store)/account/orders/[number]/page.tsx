"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useLocale } from "@/components/locale-provider";
import { useToast } from "@/components/toast-provider";
import {
  Badge,
  Breadcrumbs,
  buttonPrimary,
  buttonSecondary,
  ErrorState,
  inputClass,
  labelClass,
  PageLoading,
  statusTone,
} from "@/components/ui";
import { ApiError, apiRequest } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { statusLabel } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import type { Order } from "@/types/store";

export default function AccountOrderDetailPage() {
  const params = useParams<{ number: string }>();
  const number = params.number;
  const { t, locale, money } = useLocale();
  const { push } = useToast();
  const {
    data: order,
    loading,
    error,
    reload,
  } = useApi<Order>(number ? `/orders/${encodeURIComponent(number)}` : null);
  const [cancelling, setCancelling] = useState(false);
  const [reviewFor, setReviewFor] = useState<number | null>(null);

  if (loading && !order) {
    return <PageLoading label={t("common.loading")} />;
  }

  if (error || !order) {
    return (
      <ErrorState
        message={error ?? t("order.not_found")}
        onRetry={reload}
        retryLabel={t("common.retry")}
      />
    );
  }

  const shipping = order.addresses?.find(
    (address) => address.type === "shipping",
  );
  const canCancel = ["pending", "confirmed"].includes(order.status);
  const canReview = order.status === "delivered";

  async function cancelOrder(): Promise<void> {
    setCancelling(true);

    try {
      await apiRequest(`/orders/${encodeURIComponent(order!.number)}/cancel`, {
        method: "POST",
      });
      push(statusLabel("cancelled", locale));
      reload();
    } catch (caught) {
      push(
        caught instanceof Error ? caught.message : t("common.error"),
        "error",
      );
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="space-y-5">
      <Breadcrumbs
        items={[
          { label: t("account.title"), href: "/account" },
          { label: t("account.orders"), href: "/account/orders" },
          { label: order.number },
        ]}
      />

      <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-zinc-900">
              {order.number}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {t("order.placed")}{" "}
              {formatDateTime(order.placed_at ?? order.created_at, locale)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={statusTone(order.status)}>
              {statusLabel(order.status, locale)}
            </Badge>
            {canCancel ? (
              <button
                type="button"
                onClick={cancelOrder}
                disabled={cancelling}
                className={buttonSecondary}
              >
                {cancelling ? t("common.loading") : t("order.cancel")}
              </button>
            ) : null}
          </div>
        </div>

        {order.delivery ? (
          <div className="mt-4 rounded-lg bg-stone-50 p-3 text-sm">
            <p className="font-semibold text-zinc-900">{t("order.delivery")}</p>
            <p className="text-zinc-600">
              {order.delivery.carrier ?? "AngkorStore Delivery"} ·{" "}
              {order.delivery.status}
              {order.delivery.tracking_number
                ? ` · ${t("order.tracking")}: ${order.delivery.tracking_number}`
                : ""}
            </p>
          </div>
        ) : null}
      </div>

      <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-zinc-900">{t("order.items")}</h2>
        <ul className="mt-3 divide-y divide-zinc-100">
          {order.items.map((item) => (
            <li key={item.id} className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-zinc-900">
                    {item.product_name}
                    {item.variant_name ? ` · ${item.variant_name}` : ""}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {item.sku} · × {item.quantity} · {money(item.unit_price)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-zinc-900">
                    {money(item.line_total)}
                  </span>
                  {canReview ? (
                    <button
                      type="button"
                      onClick={() =>
                        setReviewFor(reviewFor === item.id ? null : item.id)
                      }
                      className={buttonSecondary}
                    >
                      {t("product.reviews")}
                    </button>
                  ) : null}
                </div>
              </div>

              {reviewFor === item.id ? (
                <ReviewForm
                  orderItemId={item.id}
                  onDone={() => {
                    setReviewFor(null);
                    push(t("product.reviews"));
                  }}
                />
              ) : null}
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
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold tracking-wide text-zinc-500 uppercase">
            {t("checkout.shipping_address")}
          </h2>
          {shipping ? (
            <address className="mt-2 text-sm text-zinc-700 not-italic">
              <p className="font-semibold text-zinc-900">
                {shipping.recipient_name}
              </p>
              <p>{shipping.phone}</p>
              <p>{shipping.address_line_1}</p>
              {shipping.address_line_2 ? (
                <p>{shipping.address_line_2}</p>
              ) : null}
              <p>
                {[
                  shipping.village,
                  shipping.commune,
                  shipping.district,
                  shipping.province,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              <p>{shipping.country_code}</p>
            </address>
          ) : (
            <p className="mt-2 text-sm text-zinc-500">—</p>
          )}
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold tracking-wide text-zinc-500 uppercase">
            {t("order.payment")}
          </h2>
          {order.payment ? (
            <div className="mt-2 space-y-1 text-sm text-zinc-700">
              <p>
                {order.payment.provider.toUpperCase()} · {order.payment.status}
              </p>
              <p>{money(order.payment.amount)}</p>
              {order.payment.paid_at ? (
                <p className="text-xs text-zinc-500">
                  {formatDateTime(order.payment.paid_at, locale)}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="mt-2 text-sm text-zinc-500">—</p>
          )}
          <p className="mt-3 text-xs text-zinc-500">
            {t("home.trust.payment_text")}
          </p>
        </section>
      </div>

      {order.status_history && order.status_history.length > 0 ? (
        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-zinc-900">
            {t("order.track")}
          </h2>
          <ol className="mt-3 space-y-3">
            {order.status_history.map((history, index) => (
              <li
                key={`${history.to_status}-${index}`}
                className="flex items-start gap-3"
              >
                <span
                  className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-600"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-medium text-zinc-900">
                    {statusLabel(history.to_status, locale)}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {formatDateTime(history.created_at, locale)}
                  </p>
                  {history.note ? (
                    <p className="text-xs text-zinc-600">{history.note}</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Link href="/account/orders" className={buttonSecondary}>
          ← {t("account.orders")}
        </Link>
        <Link
          href={`/track-order?number=${encodeURIComponent(order.number)}`}
          className={buttonSecondary}
        >
          {t("order.track")}
        </Link>
      </div>
    </div>
  );
}

function ReviewForm({
  orderItemId,
  onDone,
}: {
  orderItemId: number;
  onDone: () => void;
}) {
  const { t } = useLocale();
  const { push } = useToast();
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await apiRequest("/reviews", {
        method: "POST",
        body: {
          order_item_id: orderItemId,
          rating,
          title: title.trim() || null,
          body: body.trim() || null,
        },
      });
      onDone();
    } catch (caught) {
      const message =
        caught instanceof ApiError ? caught.message : t("common.error");
      setError(message);
      push(message, "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-3 rounded-lg bg-stone-50 p-3">
      <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
        <div>
          <label htmlFor={`rating-${orderItemId}`} className={labelClass}>
            {t("products.rating")}
          </label>
          <select
            id={`rating-${orderItemId}`}
            value={rating}
            onChange={(event) => setRating(Number(event.target.value))}
            className={`${inputClass} mt-1`}
          >
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>
                {"★".repeat(value)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`title-${orderItemId}`} className={labelClass}>
            Title
          </label>
          <input
            id={`title-${orderItemId}`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className={`${inputClass} mt-1`}
            maxLength={150}
          />
        </div>
      </div>
      <div className="mt-2">
        <label htmlFor={`body-${orderItemId}`} className={labelClass}>
          {t("contact.message")}
        </label>
        <textarea
          id={`body-${orderItemId}`}
          rows={3}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          className={`${inputClass} mt-1`}
          maxLength={2000}
        />
      </div>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
      <button
        type="submit"
        disabled={submitting}
        className={`${buttonPrimary} mt-3`}
      >
        {submitting ? t("common.loading") : t("contact.send")}
      </button>
    </form>
  );
}
