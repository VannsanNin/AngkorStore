"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import {
  AdminField,
  AdminPageHeader,
  AdminPanel,
} from "@/components/admin/admin-ui";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import {
  Badge,
  buttonPrimary,
  buttonSecondary,
  ErrorState,
  inputClass,
  labelClass,
  PageLoading,
  statusTone,
} from "@/components/ui";
import { downloadFile } from "@/lib/admin";
import { ApiError, apiRequest } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { statusLabel } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import type { Order } from "@/types/store";

const NEXT_STATUS: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["refunded"],
  cancelled: ["refunded"],
  refunded: [],
};

const DELIVERY_STATUSES = [
  "pending",
  "assigned",
  "picked_up",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "failed",
  "returned",
] as const;

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { token } = useAuth();
  const { push } = useToast();
  const {
    data: order,
    loading,
    error,
    reload,
  } = useApi<Order>(Number.isFinite(id) ? `/admin/orders/${id}` : null);

  const [statusValue, setStatusValue] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [deliveryCarrier, setDeliveryCarrier] = useState("");
  const [deliveryTracking, setDeliveryTracking] = useState("");
  const [deliveryStatus, setDeliveryStatus] = useState("pending");

  if (loading && !order) {
    return <PageLoading />;
  }

  if (error || !order) {
    return (
      <ErrorState message={error ?? "Order not found."} onRetry={reload} />
    );
  }

  const shipping = order.addresses?.find(
    (address) => address.type === "shipping",
  );
  const billing = order.addresses?.find(
    (address) => address.type === "billing",
  );
  const nextStatuses = NEXT_STATUS[order.status] ?? [];

  async function changeStatus(): Promise<void> {
    if (statusValue === "") {
      return;
    }

    setBusy(true);

    try {
      await apiRequest(`/admin/orders/${order!.id}/status`, {
        method: "PATCH",
        token,
        body: { status: statusValue, note: statusNote.trim() || null },
      });
      push(`Order marked ${statusLabel(statusValue, "en")}`);
      setStatusValue("");
      setStatusNote("");
      reload();
    } catch (caught) {
      push(
        caught instanceof ApiError ? caught.message : "Could not update order",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  async function updateDelivery(): Promise<void> {
    setBusy(true);

    try {
      await apiRequest(`/admin/orders/${order!.id}/delivery`, {
        method: "PATCH",
        token,
        body: {
          carrier: deliveryCarrier.trim() || null,
          tracking_number: deliveryTracking.trim() || null,
          status: deliveryStatus,
        },
      });
      push("Delivery updated");
      reload();
    } catch (caught) {
      push(
        caught instanceof ApiError
          ? caught.message
          : "Could not update delivery",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  async function download(kind: "invoice" | "packing-slip"): Promise<void> {
    try {
      await downloadFile(
        `/admin/orders/${order!.id}/${kind}`,
        `${kind}-${order!.number}.pdf`,
        token,
      );
    } catch (caught) {
      push(
        caught instanceof Error ? caught.message : "Download failed",
        "error",
      );
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/admin/orders"
          className="text-sm font-medium text-emerald-700 hover:underline"
        >
          ← Orders
        </Link>
        <AdminPageHeader
          title={order.number}
          description={`Placed ${formatDateTime(order.placed_at ?? order.created_at)}`}
          actions={
            <>
              <button
                type="button"
                onClick={() => download("invoice")}
                className={buttonSecondary}
              >
                Invoice PDF
              </button>
              <button
                type="button"
                onClick={() => download("packing-slip")}
                className={buttonSecondary}
              >
                Packing slip
              </button>
            </>
          }
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        <Badge tone={statusTone(order.status)}>
          {statusLabel(order.status, "en")}
        </Badge>
        <span className="text-sm text-zinc-600">
          {order.customer_email ?? "Guest"}
        </span>
        <span className="text-sm text-zinc-600">{order.customer_phone}</span>
        <span className="ml-auto text-lg font-black text-zinc-900">
          ${order.grand_total.toFixed(2)}
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <AdminPanel title="Items">
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs tracking-wide text-zinc-500 uppercase">
                  <tr>
                    <th scope="col" className="py-2">
                      Product
                    </th>
                    <th scope="col" className="py-2">
                      SKU
                    </th>
                    <th scope="col" className="py-2 text-right">
                      Qty
                    </th>
                    <th scope="col" className="py-2 text-right">
                      Unit
                    </th>
                    <th scope="col" className="py-2 text-right">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2">
                        <p className="font-medium text-zinc-900">
                          {item.product_name}
                        </p>
                        {item.variant_name ? (
                          <p className="text-xs text-zinc-500">
                            {item.variant_name}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-2 text-xs text-zinc-600">
                        {item.sku ?? "—"}
                      </td>
                      <td className="py-2 text-right">{item.quantity}</td>
                      <td className="py-2 text-right">
                        ${item.unit_price.toFixed(2)}
                      </td>
                      <td className="py-2 text-right font-medium">
                        ${item.line_total.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <dl className="mt-4 space-y-1 border-t border-zinc-200 pt-4 text-sm">
              <Row label="Subtotal" value={`$${order.subtotal.toFixed(2)}`} />
              {order.discount_total > 0 ? (
                <Row
                  label="Discount"
                  value={`− $${order.discount_total.toFixed(2)}`}
                />
              ) : null}
              <Row
                label="Shipping"
                value={`$${order.shipping_total.toFixed(2)}`}
              />
              <Row label="Tax" value={`$${order.tax_total.toFixed(2)}`} />
              <Row
                label="Grand total"
                value={`$${order.grand_total.toFixed(2)}`}
                bold
              />
            </dl>

            {order.notes ? (
              <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                <span className="font-semibold">Customer note:</span>{" "}
                {order.notes}
              </p>
            ) : null}
          </AdminPanel>

          <div className="grid gap-5 sm:grid-cols-2">
            <AdminPanel title="Shipping address">
              {shipping ? (
                <address className="text-sm text-zinc-700 not-italic">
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
                <p className="text-sm text-zinc-500">—</p>
              )}
            </AdminPanel>

            <AdminPanel title="Billing address">
              {billing ? (
                <address className="text-sm text-zinc-700 not-italic">
                  <p className="font-semibold text-zinc-900">
                    {billing.recipient_name}
                  </p>
                  <p>{billing.phone}</p>
                  <p>{billing.address_line_1}</p>
                  <p>
                    {[
                      billing.village,
                      billing.commune,
                      billing.district,
                      billing.province,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </address>
              ) : (
                <p className="text-sm text-zinc-500">Same as shipping</p>
              )}
            </AdminPanel>
          </div>

          {order.status_history && order.status_history.length > 0 ? (
            <AdminPanel title="Status history">
              <ol className="space-y-3">
                {order.status_history.map((history, index) => (
                  <li
                    key={`${history.to_status}-${index}`}
                    className="flex items-start gap-3"
                  >
                    <span
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-600"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-medium text-zinc-900">
                        {statusLabel(history.to_status, "en")}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {formatDateTime(history.created_at)}
                      </p>
                      {history.note ? (
                        <p className="text-xs text-zinc-600">{history.note}</p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            </AdminPanel>
          ) : null}
        </div>

        <div className="space-y-5">
          <AdminPanel title="Payment">
            {order.payment ? (
              <div className="space-y-1 text-sm text-zinc-700">
                <p className="font-medium text-zinc-900">
                  {order.payment.provider.toUpperCase()}
                </p>
                <p>Status: {order.payment.status}</p>
                <p>${order.payment.amount.toFixed(2)}</p>
                {order.payment.paid_at ? (
                  <p className="text-xs text-zinc-500">
                    Paid {formatDateTime(order.payment.paid_at)}
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-zinc-500">No payment recorded.</p>
            )}
          </AdminPanel>

          <AdminPanel title="Change status">
            {nextStatuses.length === 0 ? (
              <p className="text-sm text-zinc-500">
                This order is in a final state.
              </p>
            ) : (
              <div className="space-y-3">
                <AdminField label="New status" htmlFor="order-status">
                  <select
                    id="order-status"
                    value={statusValue}
                    onChange={(event) => setStatusValue(event.target.value)}
                    className={inputClass}
                  >
                    <option value="">Choose…</option>
                    {nextStatuses.map((value) => (
                      <option key={value} value={value}>
                        {statusLabel(value, "en")}
                      </option>
                    ))}
                  </select>
                </AdminField>
                <AdminField label="Note" htmlFor="order-note" hint="optional">
                  <input
                    id="order-note"
                    value={statusNote}
                    onChange={(event) => setStatusNote(event.target.value)}
                    className={inputClass}
                    maxLength={255}
                  />
                </AdminField>
                <button
                  type="button"
                  onClick={changeStatus}
                  disabled={busy || statusValue === ""}
                  className={`${buttonPrimary} w-full`}
                >
                  {busy ? "Updating…" : "Update status"}
                </button>
              </div>
            )}
          </AdminPanel>

          <AdminPanel title="Delivery">
            {order.delivery ? (
              <div className="mb-3 rounded-lg bg-stone-50 p-3 text-sm text-zinc-700">
                <p className="font-medium text-zinc-900">
                  {order.delivery.carrier ?? "AngkorStore Delivery"}
                </p>
                <p className="text-xs">Status: {order.delivery.status}</p>
                {order.delivery.tracking_number ? (
                  <p className="text-xs">
                    Tracking: {order.delivery.tracking_number}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-3">
              <AdminField label="Carrier" htmlFor="delivery-carrier">
                <input
                  id="delivery-carrier"
                  value={deliveryCarrier}
                  onChange={(event) => setDeliveryCarrier(event.target.value)}
                  className={inputClass}
                  placeholder={
                    order.delivery?.carrier ?? "AngkorStore Delivery"
                  }
                />
              </AdminField>
              <AdminField label="Tracking number" htmlFor="delivery-tracking">
                <input
                  id="delivery-tracking"
                  value={deliveryTracking}
                  onChange={(event) => setDeliveryTracking(event.target.value)}
                  className={inputClass}
                  placeholder={order.delivery?.tracking_number ?? ""}
                />
              </AdminField>
              <div>
                <label htmlFor="delivery-status" className={labelClass}>
                  Delivery status
                </label>
                <select
                  id="delivery-status"
                  value={deliveryStatus}
                  onChange={(event) => setDeliveryStatus(event.target.value)}
                  className={`${inputClass} mt-1`}
                >
                  {DELIVERY_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {value.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={updateDelivery}
                disabled={busy}
                className={`${buttonSecondary} w-full`}
              >
                {busy ? "Saving…" : "Save delivery"}
              </button>
            </div>
          </AdminPanel>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  bold = false,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div
      className={`flex justify-between ${bold ? "text-base font-bold text-zinc-900" : ""}`}
    >
      <dt className={bold ? "" : "text-zinc-600"}>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
