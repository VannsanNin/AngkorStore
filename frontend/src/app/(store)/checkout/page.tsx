"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useCart } from "@/components/cart-provider";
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
import { getCartSessionId } from "@/lib/session";
import { useApi } from "@/lib/use-api";
import type {
  Address,
  CartSummary,
  CheckoutOptions,
  CheckoutResult,
  PaymentMethod,
} from "@/types/store";

interface FormState {
  email: string;
  phone: string;
  recipient_name: string;
  address_line_1: string;
  address_line_2: string;
  village: string;
  commune: string;
  district: string;
  province: string;
  postal_code: string;
  notes: string;
  delivery_zone_id: string;
  payment_provider: string;
}

const EMPTY_FORM: FormState = {
  email: "",
  phone: "",
  recipient_name: "",
  address_line_1: "",
  address_line_2: "",
  village: "",
  commune: "",
  district: "",
  province: "Phnom Penh",
  postal_code: "",
  notes: "",
  delivery_zone_id: "",
  payment_provider: "cod",
};

export default function CheckoutPage() {
  const { t, money } = useLocale();
  const { user, token } = useAuth();
  const { cart, summary, loading, refresh } = useCart();
  const { push } = useToast();

  const {
    data: options,
    loading: loadingOptions,
    error: optionsError,
    reload: reloadOptions,
  } = useApi<CheckoutOptions>("/checkout/options");
  const { data: addresses } = useApi<Address[]>("/addresses", {
    enabled: user !== null,
  });

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [paid, setPaid] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const methods = useMemo(
    () =>
      (options?.payment_methods ?? []).filter(
        (method: PaymentMethod) => method.enabled,
      ),
    [options],
  );
  const zones = options?.delivery_zones ?? [];
  const selectedZone =
    zones.find((zone) => String(zone.id) === form.delivery_zone_id) ??
    zones[0] ??
    null;

  useEffect(() => {
    if (options && options.delivery_zones.length > 0) {
      setForm((current) =>
        current.delivery_zone_id === ""
          ? {
              ...current,
              delivery_zone_id: String(options.delivery_zones[0].id),
            }
          : current,
      );
    }
  }, [options]);

  useEffect(() => {
    if (!user) {
      return;
    }

    setForm((current) => ({
      ...current,
      email: current.email || user.email,
      phone: current.phone || user.phone || "",
      recipient_name: current.recipient_name || user.name,
    }));
  }, [user]);

  useEffect(() => {
    const preferred =
      addresses?.find((address) => address.is_default_shipping) ??
      addresses?.[0] ??
      null;

    if (preferred === null) {
      return;
    }

    setForm((current) => ({
      ...current,
      recipient_name: current.recipient_name || preferred.recipient_name,
      phone: current.phone || preferred.phone,
      address_line_1: current.address_line_1 || preferred.address_line_1,
      address_line_2: current.address_line_2 || preferred.address_line_2 || "",
      village: current.village || preferred.village || "",
      commune: current.commune || preferred.commune || "",
      district: current.district || preferred.district || "",
      province: current.province || preferred.province,
      postal_code: current.postal_code || preferred.postal_code || "",
    }));
  }, [addresses]);

  useEffect(() => {
    if (selectedZone !== null && cart && cart.items.length > 0) {
      refresh(selectedZone.id).catch(() => {
        // The summary keeps the default fee when this fails.
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedZone?.id]);

  const payable = summary ?? null;

  if (loadingOptions && !options) {
    return <PageLoading label={t("common.loading")} />;
  }

  if (optionsError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorState
          message={optionsError}
          onRetry={reloadOptions}
          retryLabel={t("common.retry")}
        />
      </div>
    );
  }

  if (result !== null) {
    return (
      <PaymentPanel
        result={result}
        paid={paid}
        simulating={simulating}
        feedback={feedback}
        onSimulate={async () => {
          setSimulating(true);
          setFeedback(null);

          try {
            const response = await apiRequest<{
              status: string;
              order_number: string;
            }>(`/payments/${result.payment.id}/simulate`, { method: "POST" });
            setPaid(response.data.status === "paid");
            setFeedback(null);
            push(t("checkout.success"));
          } catch (caught) {
            setFeedback(
              caught instanceof ApiError ? caught.message : t("common.error"),
            );
          } finally {
            setSimulating(false);
          }
        }}
      />
    );
  }

  if (!loading && (cart?.items.length ?? 0) === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-black text-zinc-900">{t("cart.empty")}</h1>
        <p className="mt-2 text-sm text-zinc-600">{t("cart.empty_hint")}</p>
        <Link href="/products" className={`${buttonPrimary} mt-6`}>
          {t("cart.continue")}
        </Link>
      </div>
    );
  }

  function update<K extends keyof FormState>(
    key: K,
    value: FormState[K],
  ): void {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function validate(): boolean {
    const errors: Record<string, string> = {};

    if (form.phone.trim() === "") errors.phone = t("checkout.required");
    if (form.recipient_name.trim() === "")
      errors.recipient_name = t("checkout.required");
    if (form.address_line_1.trim() === "")
      errors.address_line_1 = t("checkout.required");
    if (form.province.trim() === "") errors.province = t("checkout.required");
    if (
      form.email.trim() !== "" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      errors.email = t("common.error");
    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();

    if (!validate()) {
      return;
    }

    setSubmitting(true);
    setFieldErrors({});

    try {
      const response = await apiRequest<CheckoutResult>("/checkout/place", {
        method: "POST",
        token,
        headers: { "X-Cart-Session": getCartSessionId() },
        body: {
          customer_email: form.email.trim() || null,
          customer_phone: form.phone.trim(),
          notes: form.notes.trim() || null,
          delivery_zone_id: form.delivery_zone_id
            ? Number(form.delivery_zone_id)
            : null,
          payment_provider: form.payment_provider,
          currency: cart?.currency ?? "USD",
          shipping: {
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
          },
        },
      });

      setResult(response.data);
      await refresh(selectedZone?.id);
    } catch (caught) {
      if (
        caught instanceof ApiError &&
        Object.keys(caught.fieldErrors).length > 0
      ) {
        const errors: Record<string, string> = {};

        for (const [field, messages] of Object.entries(caught.fieldErrors)) {
          errors[field.replace(/^shipping\./, "")] =
            messages[0] ?? t("common.error");
        }

        setFieldErrors(errors);
      }

      push(
        caught instanceof ApiError ? caught.message : t("common.error"),
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="text-2xl font-black tracking-tight text-zinc-900 sm:text-3xl">
        {t("checkout.title")}
      </h1>
      {!user ? (
        <p className="mt-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {t("checkout.login_hint")}{" "}
          <Link
            href="/login?next=/checkout"
            className="font-semibold underline"
          >
            {t("nav.login")}
          </Link>
        </p>
      ) : null}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]"
      >
        <div className="space-y-5">
          <section
            className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
            aria-labelledby="contact-heading"
          >
            <h2
              id="contact-heading"
              className="text-lg font-bold text-zinc-900"
            >
              {t("checkout.contact")}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field
                label={t("checkout.email")}
                htmlFor="email"
                error={fieldErrors.email}
                hint={t("common.optional")}
              >
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field
                label={t("checkout.phone")}
                htmlFor="phone"
                error={fieldErrors.phone}
                required
              >
                <input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(event) => update("phone", event.target.value)}
                  className={inputClass}
                  placeholder="+855 12 345 678"
                  required
                />
              </Field>
            </div>
          </section>

          <section
            className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
            aria-labelledby="shipping-heading"
          >
            <h2
              id="shipping-heading"
              className="text-lg font-bold text-zinc-900"
            >
              {t("checkout.shipping_address")}
            </h2>

            {addresses && addresses.length > 0 ? (
              <div className="mt-3">
                <label htmlFor="saved-address" className={labelClass}>
                  Saved addresses
                </label>
                <select
                  id="saved-address"
                  className={`${inputClass} mt-1`}
                  defaultValue=""
                  onChange={(event) => {
                    const address = addresses.find(
                      (item) => String(item.id) === event.target.value,
                    );

                    if (address) {
                      setForm((current) => ({
                        ...current,
                        recipient_name: address.recipient_name,
                        phone: address.phone,
                        address_line_1: address.address_line_1,
                        address_line_2: address.address_line_2 ?? "",
                        village: address.village ?? "",
                        commune: address.commune ?? "",
                        district: address.district ?? "",
                        province: address.province,
                        postal_code: address.postal_code ?? "",
                      }));
                    }
                  }}
                >
                  <option value="">Choose an address…</option>
                  {addresses.map((address) => (
                    <option key={address.id} value={address.id}>
                      {address.label ? `${address.label} — ` : ""}
                      {address.recipient_name}, {address.address_line_1},{" "}
                      {address.province}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field
                label={t("checkout.recipient")}
                htmlFor="recipient_name"
                error={fieldErrors.recipient_name}
                required
              >
                <input
                  id="recipient_name"
                  autoComplete="name"
                  value={form.recipient_name}
                  onChange={(event) =>
                    update("recipient_name", event.target.value)
                  }
                  className={inputClass}
                  required
                />
              </Field>
              <Field
                label={t("checkout.province")}
                htmlFor="province"
                error={fieldErrors.province}
                required
              >
                <input
                  id="province"
                  autoComplete="address-level1"
                  value={form.province}
                  onChange={(event) => update("province", event.target.value)}
                  className={inputClass}
                  required
                />
              </Field>
              <div className="sm:col-span-2">
                <Field
                  label={t("checkout.address1")}
                  htmlFor="address_line_1"
                  error={fieldErrors.address_line_1}
                  required
                >
                  <input
                    id="address_line_1"
                    autoComplete="address-line1"
                    value={form.address_line_1}
                    onChange={(event) =>
                      update("address_line_1", event.target.value)
                    }
                    className={inputClass}
                    required
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label={t("checkout.address2")} htmlFor="address_line_2">
                  <input
                    id="address_line_2"
                    autoComplete="address-line2"
                    value={form.address_line_2}
                    onChange={(event) =>
                      update("address_line_2", event.target.value)
                    }
                    className={inputClass}
                  />
                </Field>
              </div>
              <Field label={t("checkout.village")} htmlFor="village">
                <input
                  id="village"
                  value={form.village}
                  onChange={(event) => update("village", event.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label={t("checkout.commune")} htmlFor="commune">
                <input
                  id="commune"
                  value={form.commune}
                  onChange={(event) => update("commune", event.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label={t("checkout.district")} htmlFor="district">
                <input
                  id="district"
                  value={form.district}
                  onChange={(event) => update("district", event.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label={t("checkout.postal")} htmlFor="postal_code">
                <input
                  id="postal_code"
                  autoComplete="postal-code"
                  value={form.postal_code}
                  onChange={(event) =>
                    update("postal_code", event.target.value)
                  }
                  className={inputClass}
                />
              </Field>
            </div>

            <div className="mt-4">
              <label htmlFor="delivery_zone_id" className={labelClass}>
                {t("checkout.zone")}
              </label>
              <select
                id="delivery_zone_id"
                value={form.delivery_zone_id}
                onChange={(event) =>
                  update("delivery_zone_id", event.target.value)
                }
                className={`${inputClass} mt-1`}
              >
                {zones.map((zone) => (
                  <option key={zone.id} value={zone.id}>
                    {zone.name} — {money(zone.fee)} · {zone.estimated_days}{" "}
                    day(s)
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4">
              <label htmlFor="notes" className={labelClass}>
                {t("checkout.notes")}
              </label>
              <textarea
                id="notes"
                rows={3}
                value={form.notes}
                onChange={(event) => update("notes", event.target.value)}
                className={`${inputClass} mt-1`}
              />
            </div>
          </section>

          <section
            className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
            aria-labelledby="payment-heading"
          >
            <h2
              id="payment-heading"
              className="text-lg font-bold text-zinc-900"
            >
              {t("checkout.payment")}
            </h2>
            <div className="mt-3 grid gap-2">
              {methods.map((method) => (
                <label
                  key={method.provider}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition ${
                    form.payment_provider === method.provider
                      ? "border-emerald-600 bg-emerald-50"
                      : "border-zinc-200 hover:border-emerald-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_provider"
                    value={method.provider}
                    checked={form.payment_provider === method.provider}
                    onChange={(event) =>
                      update("payment_provider", event.target.value)
                    }
                    className="h-4 w-4 text-emerald-700"
                  />
                  <span className="font-medium text-zinc-800">
                    {method.label}
                  </span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-zinc-900">
              {t("checkout.summary")}
            </h2>

            <ul className="mt-3 space-y-2 text-sm">
              {(cart?.items ?? []).map((item) => (
                <li key={item.id} className="flex justify-between gap-3">
                  <span className="line-clamp-2 text-zinc-700">
                    {item.product?.name ?? "Product"} × {item.quantity}
                  </span>
                  <span className="shrink-0 font-medium text-zinc-900">
                    {money(item.line_total)}
                  </span>
                </li>
              ))}
            </ul>

            {payable ? (
              <SummaryRows summary={payable} money={money} labels={t} />
            ) : null}

            <button
              type="submit"
              disabled={submitting || loading}
              className={`${buttonPrimary} mt-5 w-full`}
            >
              {submitting ? t("checkout.placing") : t("checkout.place_order")}
            </button>

            <p className="mt-3 text-center text-xs text-zinc-500">
              {t("home.trust.payment_text")}
            </p>
          </div>

          <Link href="/cart" className={buttonSecondary}>
            ← {t("nav.cart")}
          </Link>
        </aside>
      </form>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  error,
  required = false,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className={labelClass}>
        {label}{" "}
        {required ? (
          <span className="text-red-600">*</span>
        ) : hint ? (
          <span className="text-xs font-normal text-zinc-400">({hint})</span>
        ) : null}
      </label>
      <div className="mt-1">{children}</div>
      {error ? (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function SummaryRows({
  summary,
  money,
  labels,
}: {
  summary: CartSummary;
  money: (value: number) => string;
  labels: (key: string, vars?: Record<string, string | number>) => string;
}) {
  return (
    <dl className="mt-4 space-y-2 border-t border-zinc-200 pt-4 text-sm">
      <div className="flex justify-between">
        <dt className="text-zinc-600">{labels("cart.subtotal")}</dt>
        <dd>{money(summary.subtotal)}</dd>
      </div>
      {summary.discount > 0 ? (
        <div className="flex justify-between text-emerald-700">
          <dt>{labels("cart.discount")}</dt>
          <dd>− {money(summary.discount)}</dd>
        </div>
      ) : null}
      <div className="flex justify-between">
        <dt className="text-zinc-600">{labels("cart.shipping")}</dt>
        <dd>
          {summary.shipping === 0
            ? labels("common.free")
            : money(summary.shipping)}
        </dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-zinc-600">{labels("cart.tax")}</dt>
        <dd>{money(summary.tax)}</dd>
      </div>
      <div className="flex justify-between border-t border-zinc-200 pt-2 text-base font-bold">
        <dt>{labels("cart.total")}</dt>
        <dd>{money(summary.total)}</dd>
      </div>
    </dl>
  );
}

function PaymentPanel({
  result,
  paid,
  simulating,
  feedback,
  onSimulate,
}: {
  result: CheckoutResult;
  paid: boolean;
  simulating: boolean;
  feedback: string | null;
  onSimulate: () => Promise<void>;
}) {
  const { t } = useLocale();
  const instructions = result.instructions;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <span
            className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-2xl"
            aria-hidden="true"
          >
            ✓
          </span>
          <h1 className="mt-4 text-2xl font-black tracking-tight text-zinc-900">
            {t("checkout.success")}
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            {t("checkout.order_number")}:{" "}
            <strong className="text-zinc-900">{result.order.number}</strong>
          </p>
        </div>

        <div className="mt-6 rounded-xl bg-stone-50 p-4 text-sm text-zinc-700">
          <p className="font-semibold text-zinc-900">
            {instructions.provider.toUpperCase()}
          </p>
          <p className="mt-1">{instructions.instructions}</p>
          {instructions.reference ? (
            <p className="mt-2 font-mono text-xs text-zinc-600">
              Ref: {instructions.reference}
            </p>
          ) : null}
        </div>

        {instructions.qr_string ? (
          <div className="mt-4 rounded-xl border border-dashed border-zinc-300 p-4 text-center">
            <p className="text-sm font-semibold text-zinc-900">
              {t("checkout.qr_hint")}
            </p>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-white p-3 text-left font-mono text-[10px] leading-relaxed text-zinc-600 ring-1 ring-zinc-200">
              {instructions.qr_string}
            </pre>
            {instructions.deep_link ? (
              <a
                href={instructions.deep_link}
                className={`${buttonPrimary} mt-3`}
              >
                {t("checkout.pay_now")}
              </a>
            ) : null}
          </div>
        ) : null}

        {instructions.redirect_url ? (
          <div className="mt-4 text-center">
            <p className="text-sm text-zinc-600">
              {t("checkout.redirect_hint")}
            </p>
            <a
              href={instructions.redirect_url}
              target="_blank"
              rel="noopener noreferrer"
              className={`${buttonPrimary} mt-3`}
            >
              {t("checkout.pay_now")}
            </a>
          </div>
        ) : null}

        {paid ? (
          <p
            className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-center text-sm font-semibold text-emerald-800"
            role="status"
          >
            ✓ Payment received
          </p>
        ) : instructions.provider !== "cod" ? (
          <button
            type="button"
            onClick={onSimulate}
            disabled={simulating}
            className={`${buttonSecondary} mt-4 w-full`}
          >
            {simulating ? t("common.loading") : t("checkout.simulate")}
          </button>
        ) : null}

        {feedback ? (
          <p className="mt-3 text-center text-sm text-red-600" role="alert">
            {feedback}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={`/checkout/complete?order=${result.order.number}&payment=${result.payment.id}`}
            className={buttonPrimary}
          >
            {t("checkout.view_order")}
          </Link>
          <Link href="/products" className={buttonSecondary}>
            {t("cart.continue")}
          </Link>
        </div>
      </div>
    </div>
  );
}
