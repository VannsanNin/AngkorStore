"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { useLocale } from "@/components/locale-provider";
import {
  Badge,
  buttonSecondary,
  PageLoading,
  statusTone,
} from "@/components/ui";
import { formatDate } from "@/lib/format";
import { statusLabel } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import type { Order } from "@/types/store";

export default function AccountOverviewPage() {
  const { t, locale } = useLocale();
  const { user, isAdmin } = useAuth();
  const { data: orders, loading } = useApi<Order[]>("/orders?per_page=5");

  if (!user) {
    return <PageLoading />;
  }

  const latest = orders ?? [];
  const totalSpent = latest.reduce((sum, order) => sum + order.grand_total, 0);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-black tracking-tight text-zinc-900">
          {t("account.title")}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          {locale === "km" ? "សូមស្វាគមន៍" : "Welcome back"}, {user.name}.
        </p>

        <dl className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-stone-50 p-3">
            <dt className="text-xs text-zinc-500">{t("auth.email")}</dt>
            <dd className="truncate text-sm font-semibold text-zinc-900">
              {user.email}
            </dd>
          </div>
          <div className="rounded-lg bg-stone-50 p-3">
            <dt className="text-xs text-zinc-500">{t("auth.phone")}</dt>
            <dd className="text-sm font-semibold text-zinc-900">
              {user.phone ?? "—"}
            </dd>
          </div>
          <div className="rounded-lg bg-stone-50 p-3">
            <dt className="text-xs text-zinc-500">{t("account.orders")}</dt>
            <dd className="text-sm font-semibold text-zinc-900">
              {orders?.length ?? 0}
            </dd>
          </div>
        </dl>

        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/account/orders" className={buttonSecondary}>
            {t("account.orders")}
          </Link>
          <Link href="/account/addresses" className={buttonSecondary}>
            {t("account.addresses")}
          </Link>
          <Link href="/account/reviews" className={buttonSecondary}>
            {t("account.reviews")}
          </Link>
          {isAdmin ? (
            <Link href="/admin" className={buttonSecondary}>
              {t("nav.admin")}
            </Link>
          ) : null}
        </div>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-zinc-900">
            {t("account.orders")}
          </h2>
          <Link
            href="/account/orders"
            className="text-sm font-semibold text-emerald-700 hover:underline"
          >
            {t("home.view_all")} →
          </Link>
        </div>

        {loading && latest.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">{t("common.loading")}</p>
        ) : latest.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">{t("account.no_orders")}</p>
        ) : (
          <ul className="mt-4 divide-y divide-zinc-100">
            {latest.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <Link
                    href={`/account/orders/${order.number}`}
                    className="text-sm font-semibold text-zinc-900 hover:text-emerald-700"
                  >
                    {order.number}
                  </Link>
                  <p className="text-xs text-zinc-500">
                    {formatDate(order.placed_at ?? order.created_at, locale)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={statusTone(order.status)}>
                    {statusLabel(order.status, locale)}
                  </Badge>
                  <span className="text-sm font-bold text-zinc-900">
                    ${order.grand_total.toFixed(2)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}

        {latest.length > 0 ? (
          <p className="mt-3 text-xs text-zinc-500">
            Recent orders value: ${totalSpent.toFixed(2)}
          </p>
        ) : null}
      </div>
    </div>
  );
}
