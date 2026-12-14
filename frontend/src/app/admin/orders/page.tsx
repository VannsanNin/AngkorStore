"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import {
  Badge,
  buttonPrimary,
  buttonSecondary,
  EmptyState,
  ErrorState,
  inputClass,
  PageLoading,
  Pagination,
  statusTone,
} from "@/components/ui";
import { downloadFile } from "@/lib/admin";
import { formatDateTime } from "@/lib/format";
import { statusLabel } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import type { Order } from "@/types/store";

const STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
] as const;

export default function AdminOrdersPage() {
  const { token } = useAuth();
  const { push } = useToast();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);

  const params = new URLSearchParams({ per_page: "20", page: String(page) });

  if (query.trim() !== "") params.set("q", query.trim());
  if (status !== "") params.set("status", status);

  const { data, meta, loading, error, reload } = useApi<Order[]>(
    `/admin/orders?${params.toString()}`,
  );
  const pagination = meta?.pagination;

  async function exportCsv(): Promise<void> {
    setBusy(true);

    try {
      await downloadFile("/admin/orders/export", "orders.csv", token);
    } catch (caught) {
      push(caught instanceof Error ? caught.message : "Export failed", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Orders"
        description={`${pagination?.total ?? data?.length ?? 0} orders`}
        actions={
          <>
            <button
              type="button"
              onClick={exportCsv}
              disabled={busy}
              className={buttonSecondary}
            >
              Export CSV
            </button>
            <Link href="/admin" className={buttonPrimary}>
              Dashboard
            </Link>
          </>
        }
      />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          reload();
        }}
        className="flex flex-wrap gap-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm"
      >
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search order number, email or phone…"
          aria-label="Search orders"
          className={`${inputClass} max-w-xs`}
        />
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="Status"
          className={`${inputClass} w-auto`}
        >
          <option value="">All statuses</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {statusLabel(value, "en")}
            </option>
          ))}
        </select>
        <button type="submit" className={buttonSecondary}>
          Search
        </button>
      </form>

      {error ? <ErrorState message={error} onRetry={reload} /> : null}
      {loading && !data ? <PageLoading /> : null}
      {!loading && data && data.length === 0 ? (
        <EmptyState
          title="No orders found"
          hint="Adjust the filters to see more results."
        />
      ) : null}

      {data && data.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs tracking-wide text-zinc-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Order
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Customer
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Placed
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Payment
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {data.map((order) => (
                  <tr key={order.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-semibold text-zinc-900 hover:text-emerald-700"
                      >
                        {order.number}
                      </Link>
                      <p className="text-xs text-zinc-500">
                        {order.items.length} item(s)
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-zinc-800">
                        {order.customer_email ?? "Guest"}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {order.customer_phone}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {formatDateTime(order.placed_at ?? order.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      {order.payment ? (
                        <span className="text-xs font-medium text-zinc-700">
                          {order.payment.provider.toUpperCase()} ·{" "}
                          {order.payment.status}
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone(order.status)}>
                        {statusLabel(order.status, "en")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-zinc-900">
                      ${order.grand_total.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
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
