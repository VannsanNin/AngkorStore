"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocale } from "@/components/locale-provider";
import {
  Badge,
  buttonPrimary,
  buttonSecondary,
  EmptyState,
  ErrorState,
  PageLoading,
  Pagination,
  statusTone,
} from "@/components/ui";
import { formatDate } from "@/lib/format";
import { statusLabel } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import type { Order } from "@/types/store";

export default function AccountOrdersPage() {
  const { t, locale, money } = useLocale();
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload } = useApi<Order[]>(
    `/orders?per_page=10&page=${page}`,
  );
  const pagination = meta?.pagination;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black tracking-tight text-zinc-900">
          {t("account.orders")}
        </h1>
        <Link href="/products" className={buttonSecondary}>
          {t("cart.continue")}
        </Link>
      </div>

      {error ? (
        <ErrorState
          message={error}
          onRetry={reload}
          retryLabel={t("common.retry")}
        />
      ) : null}
      {loading && !data ? <PageLoading label={t("common.loading")} /> : null}

      {!loading && data && data.length === 0 ? (
        <EmptyState title={t("account.no_orders")} hint={t("cart.empty_hint")}>
          <Link href="/products" className={buttonPrimary}>
            {t("cart.continue")}
          </Link>
        </EmptyState>
      ) : null}

      {data && data.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs tracking-wide text-zinc-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    {t("order.number")}
                  </th>
                  <th scope="col" className="px-4 py-3">
                    {t("order.placed")}
                  </th>
                  <th scope="col" className="px-4 py-3">
                    {t("order.payment")}
                  </th>
                  <th scope="col" className="px-4 py-3">
                    {t("cart.total")}
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    {t("order.details")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {data.map((order) => (
                  <tr key={order.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3 font-semibold text-zinc-900">
                      <Link
                        href={`/account/orders/${order.number}`}
                        className="hover:text-accent-hover"
                      >
                        {order.number}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {formatDate(order.placed_at ?? order.created_at, locale)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone(order.status)}>
                        {statusLabel(order.status, locale)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-medium text-zinc-900">
                      {money(order.grand_total)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/account/orders/${order.number}`}
                        className="text-sm font-semibold text-emerald-700 hover:underline"
                      >
                        {t("order.details")}
                      </Link>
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
          label={(current, last) =>
            t("common.page", { page: current, total: last })
          }
        />
      ) : null}
    </div>
  );
}
