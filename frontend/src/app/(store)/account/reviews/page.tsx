"use client";

import Link from "next/link";
import { useLocale } from "@/components/locale-provider";
import {
  Badge,
  EmptyState,
  ErrorState,
  PageLoading,
  statusTone,
} from "@/components/ui";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { Review } from "@/types/store";

export default function AccountReviewsPage() {
  const { t, locale } = useLocale();
  const { data, loading, error, reload } = useApi<Review[]>("/reviews/mine");

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black tracking-tight text-zinc-900">
        {t("account.reviews")}
      </h1>

      {error ? (
        <ErrorState
          message={error}
          onRetry={reload}
          retryLabel={t("common.retry")}
        />
      ) : null}
      {loading && !data ? <PageLoading label={t("common.loading")} /> : null}

      {data && data.length === 0 ? (
        <EmptyState
          title={t("account.no_reviews")}
          hint={t("product.no_reviews")}
        >
          <Link
            href="/account/orders"
            className="text-sm font-semibold text-emerald-700 hover:underline"
          >
            {t("account.orders")} →
          </Link>
        </EmptyState>
      ) : null}

      {data && data.length > 0 ? (
        <ul className="space-y-3">
          {data.map((review) => (
            <li
              key={review.id}
              className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={
                    review.product
                      ? `/products/${review.product.slug}`
                      : "/products"
                  }
                  className="text-sm font-semibold text-zinc-900 hover:text-emerald-700"
                >
                  {review.product?.name ?? "Product"}
                </Link>
                <div className="flex items-center gap-2">
                  <span
                    className="text-xs"
                    aria-label={`${review.rating} out of 5`}
                  >
                    {"★".repeat(review.rating)}
                    {"☆".repeat(5 - review.rating)}
                  </span>
                  <Badge tone={statusTone(review.status)}>
                    {review.status}
                  </Badge>
                </div>
              </div>
              {review.title ? (
                <p className="mt-2 text-sm font-medium text-zinc-800">
                  {review.title}
                </p>
              ) : null}
              {review.body ? (
                <p className="mt-1 text-sm text-zinc-600">{review.body}</p>
              ) : null}
              <p className="mt-2 text-xs text-zinc-400">
                {formatDate(review.created_at, locale)}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
