"use client";

import { useState } from "react";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import {
  Badge,
  buttonSecondary,
  EmptyState,
  ErrorState,
  inputClass,
  PageLoading,
  Pagination,
  statusTone,
} from "@/components/ui";
import { ApiError, apiRequest } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { Review } from "@/types/store";

const STATUSES = ["pending", "approved", "rejected"] as const;

export default function AdminReviewsPage() {
  const { token } = useAuth();
  const { push } = useToast();
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<number | null>(null);

  const params = new URLSearchParams({ per_page: "20", page: String(page) });

  if (status !== "") params.set("status", status);

  const { data, meta, loading, error, reload } = useApi<Review[]>(
    `/admin/reviews?${params.toString()}`,
  );
  const pagination = meta?.pagination;

  async function moderate(
    review: Review,
    next: "approved" | "rejected" | "pending",
  ): Promise<void> {
    setBusyId(review.id);

    try {
      await apiRequest(`/admin/reviews/${review.id}`, {
        method: "PATCH",
        token,
        body: { status: next },
      });
      push(`Review ${next}`);
      reload();
    } catch (caught) {
      push(
        caught instanceof ApiError ? caught.message : "Could not update review",
        "error",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function remove(review: Review): Promise<void> {
    if (!window.confirm("Delete this review permanently?")) {
      return;
    }

    setBusyId(review.id);

    try {
      await apiRequest(`/admin/reviews/${review.id}`, {
        method: "DELETE",
        token,
      });
      push("Review deleted");
      reload();
    } catch (caught) {
      push(
        caught instanceof ApiError ? caught.message : "Could not delete review",
        "error",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Reviews"
        description={`${pagination?.total ?? data?.length ?? 0} reviews`}
      />

      <div className="flex flex-wrap gap-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm">
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by status"
          className={`${inputClass} w-auto`}
        >
          <option value="">All statuses</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>

      {error ? <ErrorState message={error} onRetry={reload} /> : null}
      {loading && !data ? <PageLoading /> : null}
      {!loading && data && data.length === 0 ? (
        <EmptyState title="No reviews" hint="Nothing matches this filter." />
      ) : null}

      {data && data.length > 0 ? (
        <ul className="space-y-3">
          {data.map((review) => (
            <li
              key={review.id}
              className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-sm font-semibold text-zinc-900"
                      aria-label={`${review.rating} out of 5`}
                    >
                      {"★".repeat(review.rating)}
                      {"☆".repeat(5 - review.rating)}
                    </span>
                    <Badge tone={statusTone(review.status)}>
                      {review.status}
                    </Badge>
                    {review.is_verified_purchase ? (
                      <Badge tone="emerald">verified</Badge>
                    ) : null}
                  </div>
                  {review.title ? (
                    <p className="mt-1 text-sm font-semibold text-zinc-900">
                      {review.title}
                    </p>
                  ) : null}
                  {review.body ? (
                    <p className="mt-1 text-sm text-zinc-600">{review.body}</p>
                  ) : null}
                  <p className="mt-2 text-xs text-zinc-500">
                    {review.user?.name ?? "Customer"} ·{" "}
                    {formatDateTime(review.created_at)}
                    {review.product ? ` · ${review.product.name}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {review.status !== "approved" ? (
                    <button
                      type="button"
                      onClick={() => moderate(review, "approved")}
                      disabled={busyId === review.id}
                      className={buttonSecondary}
                    >
                      Approve
                    </button>
                  ) : null}
                  {review.status !== "rejected" ? (
                    <button
                      type="button"
                      onClick={() => moderate(review, "rejected")}
                      disabled={busyId === review.id}
                      className={buttonSecondary}
                    >
                      Reject
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => remove(review)}
                    disabled={busyId === review.id}
                    className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {pagination ? (
        <Pagination
          page={page}
          lastPage={pagination.last_page}
          onChange={setPage}
          label={(current, last) => `Page ${current} of ${last}`}
        />
      ) : null}
    </div>
  );
}
