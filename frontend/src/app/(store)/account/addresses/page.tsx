"use client";

import { useState } from "react";
import { useLocale } from "@/components/locale-provider";
import { useToast } from "@/components/toast-provider";
import {
  buttonPrimary,
  buttonSecondary,
  ErrorState,
  inputClass,
  labelClass,
  PageLoading,
} from "@/components/ui";
import { ApiError, apiRequest } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import type { Address } from "@/types/store";

interface AddressForm {
  id: number | null;
  label: string;
  recipient_name: string;
  phone: string;
  address_line_1: string;
  address_line_2: string;
  village: string;
  commune: string;
  district: string;
  province: string;
  postal_code: string;
  is_default_shipping: boolean;
  is_default_billing: boolean;
}

const EMPTY: AddressForm = {
  id: null,
  label: "",
  recipient_name: "",
  phone: "",
  address_line_1: "",
  address_line_2: "",
  village: "",
  commune: "",
  district: "",
  province: "Phnom Penh",
  postal_code: "",
  is_default_shipping: false,
  is_default_billing: false,
};

export default function AddressesPage() {
  const { t } = useLocale();
  const { push } = useToast();
  const { data, loading, error, reload } = useApi<Address[]>("/addresses");
  const [form, setForm] = useState<AddressForm | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function save(event: React.FormEvent): Promise<void> {
    event.preventDefault();

    if (!form) {
      return;
    }

    const nextErrors: Record<string, string> = {};

    if (form.recipient_name.trim() === "")
      nextErrors.recipient_name = t("checkout.required");
    if (form.phone.trim() === "") nextErrors.phone = t("checkout.required");
    if (form.address_line_1.trim() === "")
      nextErrors.address_line_1 = t("checkout.required");
    if (form.province.trim() === "")
      nextErrors.province = t("checkout.required");
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSaving(true);

    try {
      const payload = {
        label: form.label.trim() || null,
        recipient_name: form.recipient_name.trim(),
        phone: form.phone.trim(),
        address_line_1: form.address_line_1.trim(),
        address_line_2: form.address_line_2.trim() || null,
        village: form.village.trim() || null,
        commune: form.commune.trim() || null,
        district: form.district.trim() || null,
        province: form.province.trim(),
        postal_code: form.postal_code.trim() || null,
        country_code: "KH",
        is_default_shipping: form.is_default_shipping,
        is_default_billing: form.is_default_billing,
      };

      if (form.id === null) {
        await apiRequest("/addresses", { method: "POST", body: payload });
      } else {
        await apiRequest(`/addresses/${form.id}`, {
          method: "PUT",
          body: payload,
        });
      }

      setForm(null);
      reload();
      push(t("account.save"));
    } catch (caught) {
      if (caught instanceof ApiError) {
        const mapped: Record<string, string> = {};

        for (const [field, messages] of Object.entries(caught.fieldErrors)) {
          mapped[field] = messages[0] ?? t("common.error");
        }

        setErrors(mapped);
      }

      push(
        caught instanceof Error ? caught.message : t("common.error"),
        "error",
      );
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: number): Promise<void> {
    try {
      await apiRequest(`/addresses/${id}`, { method: "DELETE" });
      reload();
      push(t("account.delete"));
    } catch (caught) {
      push(
        caught instanceof Error ? caught.message : t("common.error"),
        "error",
      );
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black tracking-tight text-zinc-900">
          {t("account.addresses")}
        </h1>
        <button
          type="button"
          onClick={() => {
            setForm({ ...EMPTY });
            setErrors({});
          }}
          className={buttonPrimary}
        >
          + {t("account.add_address")}
        </button>
      </div>

      {error ? (
        <ErrorState
          message={error}
          onRetry={reload}
          retryLabel={t("common.retry")}
        />
      ) : null}
      {loading && !data ? <PageLoading label={t("common.loading")} /> : null}

      {data && data.length === 0 && form === null ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
          {t("account.add_address")}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {(data ?? []).map((address) => (
          <article
            key={address.id}
            className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-zinc-900">
                  {address.recipient_name}
                  {address.label ? (
                    <span className="ml-2 rounded bg-zinc-100 px-1.5 py-0.5 text-xs font-medium text-zinc-600">
                      {address.label}
                    </span>
                  ) : null}
                </p>
                <p className="text-xs text-zinc-500">{address.phone}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setErrors({});
                    setForm({
                      id: address.id,
                      label: address.label ?? "",
                      recipient_name: address.recipient_name,
                      phone: address.phone,
                      address_line_1: address.address_line_1,
                      address_line_2: address.address_line_2 ?? "",
                      village: address.village ?? "",
                      commune: address.commune ?? "",
                      district: address.district ?? "",
                      province: address.province,
                      postal_code: address.postal_code ?? "",
                      is_default_shipping: address.is_default_shipping,
                      is_default_billing: address.is_default_billing,
                    });
                  }}
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  {t("account.edit")}
                </button>
                <button
                  type="button"
                  onClick={() => remove(address.id)}
                  className="text-xs font-semibold text-red-600 hover:underline"
                >
                  {t("account.delete")}
                </button>
              </div>
            </div>
            <address className="mt-2 text-sm text-zinc-600 not-italic">
              {address.address_line_1}
              {address.address_line_2 ? `, ${address.address_line_2}` : ""}
              <br />
              {[
                address.village,
                address.commune,
                address.district,
                address.province,
              ]
                .filter(Boolean)
                .join(", ")}
            </address>
            <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
              {address.is_default_shipping ? (
                <span className="rounded bg-emerald-50 px-2 py-0.5 font-medium text-emerald-800">
                  {t("account.default_shipping")}
                </span>
              ) : null}
              {address.is_default_billing ? (
                <span className="rounded bg-sky-50 px-2 py-0.5 font-medium text-sky-800">
                  {t("account.default_billing")}
                </span>
              ) : null}
            </div>
          </article>
        ))}
      </div>

      {form !== null ? (
        <form
          onSubmit={save}
          className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-lg font-bold text-zinc-900">
            {form.id === null ? t("account.add_address") : t("account.edit")}
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="label" className={labelClass}>
                Label
              </label>
              <input
                id="label"
                value={form.label}
                onChange={(event) =>
                  setForm({ ...form, label: event.target.value })
                }
                className={`${inputClass} mt-1`}
                placeholder="Home / Office"
              />
            </div>
            <div>
              <label htmlFor="recipient_name" className={labelClass}>
                {t("checkout.recipient")}
              </label>
              <input
                id="recipient_name"
                value={form.recipient_name}
                onChange={(event) =>
                  setForm({ ...form, recipient_name: event.target.value })
                }
                className={`${inputClass} mt-1`}
                required
              />
              {errors.recipient_name ? (
                <p className="mt-1 text-xs text-red-600">
                  {errors.recipient_name}
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="phone" className={labelClass}>
                {t("checkout.phone")}
              </label>
              <input
                id="phone"
                value={form.phone}
                onChange={(event) =>
                  setForm({ ...form, phone: event.target.value })
                }
                className={`${inputClass} mt-1`}
                required
              />
              {errors.phone ? (
                <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
              ) : null}
            </div>
            <div>
              <label htmlFor="province" className={labelClass}>
                {t("checkout.province")}
              </label>
              <input
                id="province"
                value={form.province}
                onChange={(event) =>
                  setForm({ ...form, province: event.target.value })
                }
                className={`${inputClass} mt-1`}
                required
              />
              {errors.province ? (
                <p className="mt-1 text-xs text-red-600">{errors.province}</p>
              ) : null}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="address_line_1" className={labelClass}>
                {t("checkout.address1")}
              </label>
              <input
                id="address_line_1"
                value={form.address_line_1}
                onChange={(event) =>
                  setForm({ ...form, address_line_1: event.target.value })
                }
                className={`${inputClass} mt-1`}
                required
              />
              {errors.address_line_1 ? (
                <p className="mt-1 text-xs text-red-600">
                  {errors.address_line_1}
                </p>
              ) : null}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="address_line_2" className={labelClass}>
                {t("checkout.address2")}
              </label>
              <input
                id="address_line_2"
                value={form.address_line_2}
                onChange={(event) =>
                  setForm({ ...form, address_line_2: event.target.value })
                }
                className={`${inputClass} mt-1`}
              />
            </div>
            <div>
              <label htmlFor="village" className={labelClass}>
                {t("checkout.village")}
              </label>
              <input
                id="village"
                value={form.village}
                onChange={(event) =>
                  setForm({ ...form, village: event.target.value })
                }
                className={`${inputClass} mt-1`}
              />
            </div>
            <div>
              <label htmlFor="commune" className={labelClass}>
                {t("checkout.commune")}
              </label>
              <input
                id="commune"
                value={form.commune}
                onChange={(event) =>
                  setForm({ ...form, commune: event.target.value })
                }
                className={`${inputClass} mt-1`}
              />
            </div>
            <div>
              <label htmlFor="district" className={labelClass}>
                {t("checkout.district")}
              </label>
              <input
                id="district"
                value={form.district}
                onChange={(event) =>
                  setForm({ ...form, district: event.target.value })
                }
                className={`${inputClass} mt-1`}
              />
            </div>
            <div>
              <label htmlFor="postal_code" className={labelClass}>
                {t("checkout.postal")}
              </label>
              <input
                id="postal_code"
                value={form.postal_code}
                onChange={(event) =>
                  setForm({ ...form, postal_code: event.target.value })
                }
                className={`${inputClass} mt-1`}
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-4 text-sm text-zinc-700">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_default_shipping}
                onChange={(event) =>
                  setForm({
                    ...form,
                    is_default_shipping: event.target.checked,
                  })
                }
                className="h-4 w-4 rounded border-zinc-300 text-emerald-700"
              />
              {t("account.default_shipping")}
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_default_billing}
                onChange={(event) =>
                  setForm({ ...form, is_default_billing: event.target.checked })
                }
                className="h-4 w-4 rounded border-zinc-300 text-emerald-700"
              />
              {t("account.default_billing")}
            </label>
          </div>

          <div className="mt-4 flex gap-2">
            <button type="submit" disabled={saving} className={buttonPrimary}>
              {saving ? t("common.loading") : t("account.save")}
            </button>
            <button
              type="button"
              onClick={() => setForm(null)}
              className={buttonSecondary}
            >
              {t("account.cancel")}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
