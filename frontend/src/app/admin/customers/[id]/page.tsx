"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AdminPageHeader, AdminPanel } from "@/components/admin/admin-ui";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import {
  Badge,
  buttonPrimary,
  buttonSecondary,
  ErrorState,
  inputClass,
  PageLoading,
  statusTone,
} from "@/components/ui";
import { ApiError, apiRequest } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import { statusLabel } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import type { Address, User } from "@/types/store";

interface CustomerPayload {
  customer: User;
  orders: {
    id: number;
    number: string;
    status: string;
    grand_total: number;
    created_at: string | null;
  }[];
  addresses: Address[];
}

const ROLES = ["customer", "staff", "manager", "admin"] as const;

export default function AdminCustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { token, isAdmin } = useAuth();
  const { push } = useToast();
  const { data, loading, error, reload } = useApi<CustomerPayload>(
    Number.isFinite(id) ? `/admin/customers/${id}` : null,
  );
  const [role, setRole] = useState<string>("staff");
  const [busy, setBusy] = useState(false);

  if (loading && !data) {
    return <PageLoading />;
  }

  if (error || !data) {
    return (
      <ErrorState message={error ?? "Customer not found."} onRetry={reload} />
    );
  }

  const { customer, orders, addresses } = data;

  async function assignRole(): Promise<void> {
    setBusy(true);

    try {
      await apiRequest(`/admin/customers/${customer.id}/roles`, {
        method: "POST",
        token,
        body: { role },
      });
      push(`Role ${role} assigned`);
      reload();
    } catch (caught) {
      push(
        caught instanceof ApiError ? caught.message : "Could not assign role",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(status: string): Promise<void> {
    setBusy(true);

    try {
      await apiRequest(`/admin/customers/${customer.id}/status`, {
        method: "PATCH",
        token,
        body: { status },
      });
      push("Status updated");
      reload();
    } catch (caught) {
      push(
        caught instanceof ApiError ? caught.message : "Could not update status",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/admin/customers"
          className="text-sm font-medium text-emerald-700 hover:underline"
        >
          ← Customers
        </Link>
        <AdminPageHeader
          title={customer.name}
          description={customer.email}
          actions={
            <Badge
              tone={
                customer.status === "active"
                  ? "emerald"
                  : customer.status === "suspended"
                    ? "red"
                    : "amber"
              }
            >
              {customer.status}
            </Badge>
          }
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <AdminPanel title="Orders">
            {orders.length === 0 ? (
              <p className="text-sm text-zinc-500">No orders yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="text-xs tracking-wide text-zinc-500 uppercase">
                    <tr>
                      <th scope="col" className="py-2">
                        Order
                      </th>
                      <th scope="col" className="py-2">
                        Date
                      </th>
                      <th scope="col" className="py-2">
                        Status
                      </th>
                      <th scope="col" className="py-2 text-right">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td className="py-2">
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="font-semibold text-zinc-900 hover:text-emerald-700"
                          >
                            {order.number}
                          </Link>
                        </td>
                        <td className="py-2 text-zinc-600">
                          {formatDate(order.created_at)}
                        </td>
                        <td className="py-2">
                          <Badge tone={statusTone(order.status)}>
                            {statusLabel(order.status, "en")}
                          </Badge>
                        </td>
                        <td className="py-2 text-right font-medium">
                          ${order.grand_total.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </AdminPanel>

          <AdminPanel title="Addresses">
            {addresses.length === 0 ? (
              <p className="text-sm text-zinc-500">No saved addresses.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {addresses.map((address) => (
                  <div
                    key={address.id}
                    className="rounded-lg border border-zinc-200 p-3 text-sm"
                  >
                    <p className="font-semibold text-zinc-900">
                      {address.recipient_name}
                    </p>
                    <p className="text-xs text-zinc-500">{address.phone}</p>
                    <p className="mt-1 text-zinc-600">
                      {address.address_line_1}
                    </p>
                    <p className="text-zinc-600">
                      {[
                        address.village,
                        address.commune,
                        address.district,
                        address.province,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                    {address.label ? (
                      <p className="mt-1 text-xs text-zinc-400">
                        {address.label}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </AdminPanel>
        </div>

        <div className="space-y-5">
          <AdminPanel title="Account">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-zinc-500">Phone</dt>
                <dd className="text-zinc-800">{customer.phone ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-zinc-500">Joined</dt>
                <dd className="text-zinc-800">
                  {formatDateTime(customer.created_at)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-zinc-500">Verified</dt>
                <dd className="text-zinc-800">
                  {customer.email_verified_at ? "Yes" : "No"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-zinc-500">Orders</dt>
                <dd className="text-zinc-800">
                  {customer.orders_count ?? orders.length}
                </dd>
              </div>
            </dl>

            <p className="mt-3 flex flex-wrap gap-1">
              {(customer.roles ?? []).map((value) => (
                <span
                  key={value}
                  className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 uppercase"
                >
                  {value}
                </span>
              ))}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {customer.status !== "active" ? (
                <button
                  type="button"
                  onClick={() => setStatus("active")}
                  disabled={busy}
                  className={buttonSecondary}
                >
                  Activate
                </button>
              ) : null}
              {customer.status !== "suspended" ? (
                <button
                  type="button"
                  onClick={() => setStatus("suspended")}
                  disabled={busy}
                  className={buttonSecondary}
                >
                  Suspend
                </button>
              ) : null}
            </div>
          </AdminPanel>

          {isAdmin ? (
            <AdminPanel title="Assign role">
              <div className="space-y-3">
                <select
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  className={inputClass}
                  aria-label="Role"
                >
                  {ROLES.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={assignRole}
                  disabled={busy}
                  className={`${buttonPrimary} w-full`}
                >
                  {busy ? "Saving…" : "Assign role"}
                </button>
                <p className="text-xs text-zinc-500">
                  Only administrators can change roles. Staff and managers can
                  view customers.
                </p>
              </div>
            </AdminPanel>
          ) : null}
        </div>
      </div>
    </div>
  );
}
