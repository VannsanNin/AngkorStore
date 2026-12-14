"use client";

import Link from "next/link";
import { useLocale } from "@/components/locale-provider";
import { Badge, ErrorState, PageLoading, statusTone } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { statusLabel } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import type { DashboardData } from "@/types/store";

export default function AdminDashboardPage() {
  const { locale, money } = useLocale();
  const { data, loading, error, reload } =
    useApi<DashboardData>("/admin/dashboard");

  if (loading && !data) {
    return <PageLoading label="Loading dashboard…" />;
  }

  if (error || !data) {
    return (
      <ErrorState
        message={error ?? "Dashboard unavailable."}
        onRetry={reload}
      />
    );
  }

  const { stats } = data;
  const maxRevenue = Math.max(
    1,
    ...data.sales_by_day.map((day) => day.revenue),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-zinc-900">
          Dashboard
        </h1>
        <p className="text-sm text-zinc-600">Store performance at a glance.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Revenue" value={money(stats.revenue)} tone="emerald" />
        <Stat label="Orders" value={String(stats.orders)} />
        <Stat label="Customers" value={String(stats.customers)} />
        <Stat label="Products" value={String(stats.products)} />
        <Stat label="Average order" value={money(stats.average_order_value)} />
        <Stat
          label="Low stock"
          value={String(stats.low_stock)}
          tone={stats.low_stock > 0 ? "amber" : "zinc"}
        />
        <Stat
          label="Pending reviews"
          value={String(stats.pending_reviews)}
          tone={stats.pending_reviews > 0 ? "amber" : "zinc"}
        />
        <Stat
          label="New messages"
          value={String(stats.new_messages)}
          tone={stats.new_messages > 0 ? "blue" : "zinc"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold tracking-wide text-zinc-500 uppercase">
            Sales — last 7 days
          </h2>
          {data.sales_by_day.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">No sales yet.</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {data.sales_by_day.map((day) => (
                <li key={day.day} className="flex items-center gap-3 text-sm">
                  <span className="w-20 shrink-0 text-xs text-zinc-500">
                    {day.day}
                  </span>
                  <span className="h-3 flex-1 overflow-hidden rounded-full bg-zinc-100">
                    <span
                      className="block h-full rounded-full bg-emerald-600"
                      style={{
                        width: `${Math.max(4, (day.revenue / maxRevenue) * 100)}%`,
                      }}
                    />
                  </span>
                  <span className="w-24 shrink-0 text-right font-medium text-zinc-900">
                    {money(day.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold tracking-wide text-zinc-500 uppercase">
            Top products
          </h2>
          {data.top_products.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">No orders yet.</p>
          ) : (
            <ol className="mt-3 divide-y divide-zinc-100">
              {data.top_products.map((product) => (
                <li
                  key={product.sku}
                  className="flex items-center justify-between gap-3 py-2 text-sm"
                >
                  <span className="line-clamp-1 text-zinc-700">
                    {product.product_name}
                  </span>
                  <span className="shrink-0 text-xs text-zinc-500">
                    {product.units} sold · {money(product.revenue)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold tracking-wide text-zinc-500 uppercase">
              Recent orders
            </h2>
            <Link
              href="/admin/orders"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              View all →
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-zinc-100">
            {data.recent_orders.map((order) => (
              <li
                key={order.id}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <div>
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="font-semibold text-zinc-900 hover:text-emerald-700"
                  >
                    {order.number}
                  </Link>
                  <p className="text-xs text-zinc-500">
                    {formatDate(order.created_at, locale)} ·{" "}
                    {order.customer_email ?? "guest"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={statusTone(order.status)}>
                    {statusLabel(order.status, locale)}
                  </Badge>
                  <span className="font-medium">
                    {money(order.grand_total)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold tracking-wide text-zinc-500 uppercase">
            Low stock
          </h2>
          {data.low_stock_variants.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">
              All variants are above their threshold.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-zinc-100">
              {data.low_stock_variants.map((variant) => (
                <li
                  key={variant.sku}
                  className="flex items-center justify-between gap-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-medium text-zinc-900">{variant.sku}</p>
                    <p className="text-xs text-zinc-500">{variant.product}</p>
                  </div>
                  <Badge tone="amber">
                    {variant.on_hand ?? 0} / {variant.threshold ?? 5}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  tone = "zinc",
}: {
  label: string;
  value: string;
  tone?: "zinc" | "emerald" | "amber" | "blue";
}) {
  const tones = {
    zinc: "border-zinc-200 bg-white",
    emerald: "border-emerald-200 bg-emerald-50",
    amber: "border-amber-200 bg-amber-50",
    blue: "border-sky-200 bg-sky-50",
  };

  return (
    <div className={`rounded-xl border p-4 shadow-sm ${tones[tone]}`}>
      <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
        {label}
      </p>
      <p className="mt-1 text-2xl font-black tracking-tight text-zinc-900">
        {value}
      </p>
    </div>
  );
}
