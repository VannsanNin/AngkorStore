"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useLocale } from "@/components/locale-provider";
import {
  Badge,
  buttonPrimary,
  inputClass,
  labelClass,
  PageLoading,
  statusTone,
} from "@/components/ui";
import { ApiError, apiRequest } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { statusLabel } from "@/lib/i18n";

interface TrackResult {
  number: string;
  status: string;
  placed_at: string | null;
  items: { product_name: string; quantity: number }[];
  status_history: { to_status: string; created_at: string | null }[];
  delivery: {
    carrier: string | null;
    tracking_number: string | null;
    status: string;
  } | null;
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <TrackOrderForm />
    </Suspense>
  );
}

function TrackOrderForm() {
  const { t, locale } = useLocale();
  const params = useSearchParams();
  const [number, setNumber] = useState(params.get("number") ?? "");
  const [result, setResult] = useState<TrackResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function search(event?: React.FormEvent): Promise<void> {
    event?.preventDefault();

    if (number.trim() === "") {
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await apiRequest<TrackResult>(
        `/orders/track/${encodeURIComponent(number.trim())}`,
      );
      setResult(response.data);
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 404
          ? t("order.not_found")
          : caught instanceof Error
            ? caught.message
            : t("common.error"),
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const initial = params.get("number");

    if (initial) {
      search();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-black tracking-tight text-zinc-900 sm:text-3xl">
        {t("order.track")}
      </h1>
      <p className="mt-1 text-sm text-zinc-600">
        {locale === "km"
          ? "បញ្ចូលលេខបញ្ជាទិញ ដើម្បីមើលស្ថានភាពដឹកជញ្ជូន។"
          : "Enter your order number to see delivery progress."}
      </p>

      <form onSubmit={search} className="mt-5 flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1">
          <label htmlFor="order-number" className={labelClass}>
            {t("checkout.order_number")}
          </label>
          <input
            id="order-number"
            value={number}
            onChange={(event) => setNumber(event.target.value)}
            className={`${inputClass} mt-1`}
            placeholder="ORD-2026-00001"
          />
        </div>
        <button type="submit" disabled={loading} className={buttonPrimary}>
          {loading ? t("common.loading") : t("order.track")}
        </button>
      </form>

      {error ? (
        <p
          className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {result ? (
        <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-zinc-500">
                {t("checkout.order_number")}
              </p>
              <p className="text-lg font-black text-zinc-900">
                {result.number}
              </p>
            </div>
            <Badge tone={statusTone(result.status)}>
              {statusLabel(result.status, locale)}
            </Badge>
          </div>

          <p className="mt-1 text-xs text-zinc-500">
            {t("order.placed")}: {formatDateTime(result.placed_at, locale)}
          </p>

          {result.delivery ? (
            <p className="mt-3 rounded-lg bg-stone-50 p-3 text-sm text-zinc-700">
              {result.delivery.carrier ?? "AngkorStore Delivery"} ·{" "}
              {result.delivery.status}
              {result.delivery.tracking_number
                ? ` · ${result.delivery.tracking_number}`
                : ""}
            </p>
          ) : null}

          <ul className="mt-4 space-y-1 text-sm text-zinc-700">
            {result.items.map((item, index) => (
              <li key={index}>
                {item.product_name} × {item.quantity}
              </li>
            ))}
          </ul>

          {result.status_history.length > 0 ? (
            <ol className="mt-5 space-y-3">
              {result.status_history.map((history, index) => (
                <li key={index} className="flex gap-3">
                  <span
                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-600"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-medium text-zinc-900">
                      {statusLabel(history.to_status, locale)}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {formatDateTime(history.created_at, locale)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      ) : null}

      <p className="mt-6 text-sm text-zinc-600">
        {t("footer.support")}:{" "}
        <Link
          href="/contact"
          className="font-semibold text-emerald-700 hover:underline"
        >
          {t("nav.contact")}
        </Link>
      </p>
    </div>
  );
}
