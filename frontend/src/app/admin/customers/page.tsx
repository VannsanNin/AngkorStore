"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { ApiError, apiRequest } from "@/lib/api";
import { Badge } from "@/components/ui";
import {
  buttonSecondary,
  EmptyState,
  ErrorState,
  inputClass,
  PageLoading,
  Pagination,
} from "@/components/ui";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { User } from "@/types/store";

const STATUSES = ["active", "pending", "suspended"] as const;

export default function AdminCustomersPage() {
  const { token } = useAuth();
  const { push } = useToast();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const params = new URLSearchParams({ per_page: "20", page: String(page) });

  if (query.trim() !== "") params.set("q", query.trim());
  if (status !== "") params.set("status", status);

  const { data, meta, loading, error, reload } = useApi<User[]>(
    `/admin/customers?${params.toString()}`,
  );
  const pagination = meta?.pagination;

  async function changeStatus(customer: User, next: string): Promise<void> {
    try {
      await apiRequest(`/admin/customers/${customer.id}/status`, {
        method: "PATCH",
        token,
        body: { status: next },
      });
      push("Customer status updated");
      reload();
    } catch (caught) {
      push(
        caught instanceof ApiError
          ? caught.message
          : "Could not update customer",
        "error",
      );
    }
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Customers"
        description={`${pagination?.total ?? data?.length ?? 0} customers`}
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
          placeholder="Search name, email or phone…"
          aria-label="Search customers"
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
              {value}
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
          title="No customers"
          hint="No accounts match this filter."
        />
      ) : null}

      {data && data.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs tracking-wide text-zinc-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Customer
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Phone
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Orders
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Joined
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {data.map((customer) => (
                  <tr key={customer.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/customers/${customer.id}`}
                        className="font-semibold text-zinc-900 hover:text-emerald-700"
                      >
                        {customer.name}
                      </Link>
                      <p className="text-xs text-zinc-500">{customer.email}</p>
                      {customer.roles && customer.roles.length > 0 ? (
                        <p className="mt-0.5 flex flex-wrap gap-1">
                          {customer.roles.map((role) => (
                            <span
                              key={role}
                              className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 uppercase"
                            >
                              {role}
                            </span>
                          ))}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {customer.phone ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-zinc-700">
                      {customer.orders_count ?? 0}
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {formatDate(customer.created_at)}
                    </td>
                    <td className="px-4 py-3">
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
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        {customer.status !== "active" ? (
                          <button
                            type="button"
                            onClick={() => changeStatus(customer, "active")}
                            className="text-xs font-semibold text-emerald-700 hover:underline"
                          >
                            Activate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => changeStatus(customer, "suspended")}
                            className="text-xs font-semibold text-amber-700 hover:underline"
                          >
                            Suspend
                          </button>
                        )}
                        <Link
                          href={`/admin/customers/${customer.id}`}
                          className="text-xs font-semibold text-zinc-600 hover:underline"
                        >
                          View
                        </Link>
                      </div>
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
