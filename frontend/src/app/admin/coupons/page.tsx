"use client";

import { useState } from "react";
import {
  AdminField,
  AdminPageHeader,
  AdminPanel,
  nullable,
  toDateTimeInput,
} from "@/components/admin/admin-ui";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import {
  Badge,
  buttonPrimary,
  buttonSecondary,
  ErrorState,
  inputClass,
  PageLoading,
} from "@/components/ui";
import { ApiError, apiRequest } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { Coupon } from "@/types/store";

interface Draft {
  id: number | null;
  code: string;
  description: string;
  type: "percentage" | "fixed";
  value: string;
  minimum_order_amount: string;
  maximum_discount: string;
  usage_limit: string;
  usage_limit_per_user: string;
  is_active: boolean;
  starts_at: string;
  ends_at: string;
}

const EMPTY: Draft = {
  id: null,
  code: "",
  description: "",
  type: "percentage",
  value: "",
  minimum_order_amount: "",
  maximum_discount: "",
  usage_limit: "",
  usage_limit_per_user: "",
  is_active: true,
  starts_at: "",
  ends_at: "",
};

export default function AdminCouponsPage() {
  const { token } = useAuth();
  const { push } = useToast();
  const { data, loading, error, reload } = useApi<Coupon[]>(
    "/admin/coupons?per_page=50",
  );
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function edit(coupon: Coupon): void {
    setErrors({});
    setDraft({
      id: coupon.id,
      code: coupon.code,
      description: coupon.description ?? "",
      type: coupon.type === "fixed" ? "fixed" : "percentage",
      value: String(coupon.value),
      minimum_order_amount:
        coupon.minimum_order_amount !== null
          ? String(coupon.minimum_order_amount)
          : "",
      maximum_discount:
        coupon.maximum_discount !== null ? String(coupon.maximum_discount) : "",
      usage_limit:
        coupon.usage_limit !== null ? String(coupon.usage_limit) : "",
      usage_limit_per_user:
        coupon.usage_limit_per_user !== null
          ? String(coupon.usage_limit_per_user)
          : "",
      is_active: coupon.is_active,
      starts_at: toDateTimeInput(coupon.starts_at),
      ends_at: toDateTimeInput(coupon.ends_at),
    });
  }

  async function save(event: React.FormEvent): Promise<void> {
    event.preventDefault();

    if (!draft) {
      return;
    }

    setSaving(true);
    setErrors({});

    const payload = {
      code: draft.code.trim().toUpperCase(),
      description: nullable(draft.description),
      type: draft.type,
      value: Number(draft.value || 0),
      minimum_order_amount:
        draft.minimum_order_amount === ""
          ? null
          : Number(draft.minimum_order_amount),
      maximum_discount:
        draft.maximum_discount === "" ? null : Number(draft.maximum_discount),
      usage_limit: draft.usage_limit === "" ? null : Number(draft.usage_limit),
      usage_limit_per_user:
        draft.usage_limit_per_user === ""
          ? null
          : Number(draft.usage_limit_per_user),
      is_active: draft.is_active,
      starts_at: draft.starts_at
        ? new Date(draft.starts_at).toISOString()
        : null,
      ends_at: draft.ends_at ? new Date(draft.ends_at).toISOString() : null,
    };

    try {
      if (draft.id === null) {
        await apiRequest("/admin/coupons", {
          method: "POST",
          token,
          body: payload,
        });
      } else {
        await apiRequest(`/admin/coupons/${draft.id}`, {
          method: "PUT",
          token,
          body: payload,
        });
      }

      push("Coupon saved");
      setDraft(null);
      reload();
    } catch (caught) {
      if (caught instanceof ApiError) {
        const mapped: Record<string, string> = {};

        for (const [field, messages] of Object.entries(caught.fieldErrors)) {
          mapped[field] = messages[0] ?? "Invalid value";
        }

        setErrors(mapped);
      }

      push(
        caught instanceof Error ? caught.message : "Could not save coupon",
        "error",
      );
    } finally {
      setSaving(false);
    }
  }

  async function remove(coupon: Coupon): Promise<void> {
    if (!window.confirm(`Delete coupon “${coupon.code}”?`)) {
      return;
    }

    try {
      await apiRequest(`/admin/coupons/${coupon.id}`, {
        method: "DELETE",
        token,
      });
      push("Coupon deleted");
      reload();
    } catch (caught) {
      push(
        caught instanceof Error ? caught.message : "Could not delete coupon",
        "error",
      );
    }
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Coupons"
        description={`${data?.length ?? 0} coupons`}
        actions={
          <button
            type="button"
            onClick={() => {
              setErrors({});
              setDraft({ ...EMPTY });
            }}
            className={buttonPrimary}
          >
            + New coupon
          </button>
        }
      />

      {error ? <ErrorState message={error} onRetry={reload} /> : null}
      {loading && !data ? <PageLoading /> : null}

      {draft ? (
        <AdminPanel
          title={draft.id === null ? "New coupon" : `Edit ${draft.code}`}
        >
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <AdminField
              label="Code"
              htmlFor="coupon-code"
              required
              error={errors.code}
            >
              <input
                id="coupon-code"
                value={draft.code}
                onChange={(event) =>
                  setDraft({ ...draft, code: event.target.value })
                }
                className={inputClass}
                required
              />
            </AdminField>
            <AdminField label="Type" htmlFor="coupon-type">
              <select
                id="coupon-type"
                value={draft.type}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    type:
                      event.target.value === "fixed" ? "fixed" : "percentage",
                  })
                }
                className={inputClass}
              >
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed amount</option>
              </select>
            </AdminField>
            <AdminField
              label="Value"
              htmlFor="coupon-value"
              required
              error={errors.value}
            >
              <input
                id="coupon-value"
                type="number"
                step="0.01"
                min="0"
                value={draft.value}
                onChange={(event) =>
                  setDraft({ ...draft, value: event.target.value })
                }
                className={inputClass}
                required
              />
            </AdminField>
            <AdminField label="Minimum order" htmlFor="coupon-min" hint="USD">
              <input
                id="coupon-min"
                type="number"
                step="0.01"
                min="0"
                value={draft.minimum_order_amount}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    minimum_order_amount: event.target.value,
                  })
                }
                className={inputClass}
              />
            </AdminField>
            {draft.type === "percentage" ? (
              <AdminField
                label="Maximum discount"
                htmlFor="coupon-max"
                hint="USD cap"
              >
                <input
                  id="coupon-max"
                  type="number"
                  step="0.01"
                  min="0"
                  value={draft.maximum_discount}
                  onChange={(event) =>
                    setDraft({ ...draft, maximum_discount: event.target.value })
                  }
                  className={inputClass}
                />
              </AdminField>
            ) : null}
            <AdminField label="Usage limit" htmlFor="coupon-limit" hint="total">
              <input
                id="coupon-limit"
                type="number"
                min="1"
                value={draft.usage_limit}
                onChange={(event) =>
                  setDraft({ ...draft, usage_limit: event.target.value })
                }
                className={inputClass}
              />
            </AdminField>
            <AdminField label="Per customer" htmlFor="coupon-user-limit">
              <input
                id="coupon-user-limit"
                type="number"
                min="1"
                value={draft.usage_limit_per_user}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    usage_limit_per_user: event.target.value,
                  })
                }
                className={inputClass}
              />
            </AdminField>
            <AdminField label="Starts at" htmlFor="coupon-start">
              <input
                id="coupon-start"
                type="datetime-local"
                value={draft.starts_at}
                onChange={(event) =>
                  setDraft({ ...draft, starts_at: event.target.value })
                }
                className={inputClass}
              />
            </AdminField>
            <AdminField
              label="Ends at"
              htmlFor="coupon-end"
              error={errors.ends_at}
            >
              <input
                id="coupon-end"
                type="datetime-local"
                value={draft.ends_at}
                onChange={(event) =>
                  setDraft({ ...draft, ends_at: event.target.value })
                }
                className={inputClass}
              />
            </AdminField>
            <div className="sm:col-span-2">
              <AdminField label="Description" htmlFor="coupon-description">
                <input
                  id="coupon-description"
                  value={draft.description}
                  onChange={(event) =>
                    setDraft({ ...draft, description: event.target.value })
                  }
                  className={inputClass}
                  maxLength={255}
                />
              </AdminField>
            </div>
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={draft.is_active}
                onChange={(event) =>
                  setDraft({ ...draft, is_active: event.target.checked })
                }
                className="h-4 w-4 rounded border-zinc-300 text-emerald-700"
              />
              Active
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" disabled={saving} className={buttonPrimary}>
                {saving ? "Saving…" : "Save coupon"}
              </button>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className={buttonSecondary}
              >
                Cancel
              </button>
            </div>
          </form>
        </AdminPanel>
      ) : null}

      {data && data.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs tracking-wide text-zinc-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Code
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Discount
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Min order
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Used
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Window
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
                {data.map((coupon) => (
                  <tr key={coupon.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3">
                      <p className="font-mono font-semibold text-zinc-900">
                        {coupon.code}
                      </p>
                      {coupon.description ? (
                        <p className="text-xs text-zinc-500">
                          {coupon.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-zinc-700">
                      {coupon.type === "percentage"
                        ? `${coupon.value}%`
                        : `$${coupon.value.toFixed(2)}`}
                      {coupon.maximum_discount ? (
                        <span className="block text-xs text-zinc-400">
                          max ${coupon.maximum_discount.toFixed(2)}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-zinc-700">
                      {coupon.minimum_order_amount
                        ? `$${coupon.minimum_order_amount.toFixed(2)}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-zinc-700">
                      {coupon.times_used}
                      {coupon.usage_limit ? ` / ${coupon.usage_limit}` : ""}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500">
                      {coupon.starts_at ? formatDate(coupon.starts_at) : "—"} →{" "}
                      {coupon.ends_at ? formatDate(coupon.ends_at) : "∞"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={coupon.is_active ? "emerald" : "zinc"}>
                        {coupon.is_active ? "active" : "disabled"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => edit(coupon)}
                          className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(coupon)}
                          className="text-xs font-semibold text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
