"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useLocale } from "@/components/locale-provider";
import { useToast } from "@/components/toast-provider";
import {
  buttonPrimary,
  inputClass,
  labelClass,
  PageLoading,
} from "@/components/ui";
import { ApiError } from "@/lib/api";

export default function RegisterPage() {
  const { t } = useLocale();
  const { register, user, ready } = useAuth();
  const { push } = useToast();
  const router = useRouter();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (ready && user) {
      router.replace("/account");
    }
  }, [ready, user, router]);

  if (!ready) {
    return <PageLoading />;
  }

  if (user) {
    return <PageLoading />;
  }

  function update(key: keyof typeof form, value: string): void {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (form.name.trim().length < 2) nextErrors.name = t("checkout.required");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      nextErrors.email = t("common.error");
    if (form.password.length < 8) nextErrors.password = t("checkout.required");
    if (form.password !== form.confirm) nextErrors.confirm = t("common.error");

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        password: form.password,
      });
      push(t("auth.register.title"));
      router.push("/account");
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
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 lg:grid-cols-2 lg:items-center">
      <div className="hidden rounded-2xl bg-emerald-900 p-8 text-emerald-50 lg:block">
        <p className="text-xs font-semibold tracking-widest text-emerald-300 uppercase">
          {t("brand.tagline")}
        </p>
        <h2 className="mt-3 text-3xl leading-tight font-black">
          {t("auth.register.subtitle")}
        </h2>
        <ul className="mt-6 space-y-3 text-sm">
          <li>✓ {t("account.orders")}</li>
          <li>✓ {t("nav.wishlist")}</li>
          <li>✓ {t("account.addresses")}</li>
        </ul>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-black tracking-tight text-zinc-900">
          {t("auth.register.title")}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          {t("auth.register.subtitle")}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label htmlFor="name" className={labelClass}>
              {t("auth.name")}
            </label>
            <input
              id="name"
              autoComplete="name"
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
              className={`${inputClass} mt-1`}
              required
            />
            {errors.name ? (
              <p className="mt-1 text-xs text-red-600">{errors.name}</p>
            ) : null}
          </div>
          <div>
            <label htmlFor="email" className={labelClass}>
              {t("auth.email")}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(event) => update("email", event.target.value)}
              className={`${inputClass} mt-1`}
              required
            />
            {errors.email ? (
              <p className="mt-1 text-xs text-red-600">{errors.email}</p>
            ) : null}
          </div>
          <div>
            <label htmlFor="phone" className={labelClass}>
              {t("auth.phone")}{" "}
              <span className="text-xs font-normal text-zinc-400">
                ({t("common.optional")})
              </span>
            </label>
            <input
              id="phone"
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={(event) => update("phone", event.target.value)}
              className={`${inputClass} mt-1`}
            />
            {errors.phone ? (
              <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
            ) : null}
          </div>
          <div>
            <label htmlFor="password" className={labelClass}>
              {t("auth.password")}
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => update("password", event.target.value)}
              className={`${inputClass} mt-1`}
              required
              minLength={8}
            />
            {errors.password ? (
              <p className="mt-1 text-xs text-red-600">{errors.password}</p>
            ) : null}
          </div>
          <div>
            <label htmlFor="confirm" className={labelClass}>
              {t("auth.confirm_password")}
            </label>
            <input
              id="confirm"
              type="password"
              autoComplete="new-password"
              value={form.confirm}
              onChange={(event) => update("confirm", event.target.value)}
              className={`${inputClass} mt-1`}
              required
            />
            {errors.confirm ? (
              <p className="mt-1 text-xs text-red-600">{errors.confirm}</p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`${buttonPrimary} w-full`}
          >
            {submitting ? t("common.loading") : t("auth.register.button")}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-zinc-600">
          {t("auth.have_account")}{" "}
          <Link
            href="/login"
            className="font-semibold text-emerald-700 hover:underline"
          >
            {t("nav.login")}
          </Link>
        </p>
      </div>
    </div>
  );
}
