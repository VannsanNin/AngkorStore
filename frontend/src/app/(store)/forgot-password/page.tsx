"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useLocale } from "@/components/locale-provider";
import {
  buttonPrimary,
  inputClass,
  labelClass,
  PageLoading,
} from "@/components/ui";
import { apiRequest } from "@/lib/api";

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ForgotPasswordForm />
    </Suspense>
  );
}

function ForgotPasswordForm() {
  const { t } = useLocale();
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(params.get("token") ?? "");
  const [mode, setMode] = useState<"request" | "reset">(
    params.get("token") ? "reset" : "request",
  );
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function requestReset(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: { email: email.trim() },
      });
      setMessage(t("auth.reset.sent"));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setSubmitting(false);
    }
  }

  async function resetPassword(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await apiRequest("/auth/reset-password", {
        method: "POST",
        body: { email: email.trim(), token: token.trim(), password },
      });
      setMessage("Password reset. Please sign in.");
      setMode("request");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-black tracking-tight text-zinc-900">
          {t("auth.reset.title")}
        </h1>

        {message ? (
          <p
            className="mt-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            role="status"
          >
            {message}
          </p>
        ) : null}
        {error ? (
          <p
            className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        {mode === "reset" ? (
          <form onSubmit={resetPassword} className="mt-5 space-y-4">
            <div>
              <label htmlFor="reset-email" className={labelClass}>
                {t("auth.email")}
              </label>
              <input
                id="reset-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={`${inputClass} mt-1`}
                required
              />
            </div>
            <div>
              <label htmlFor="reset-token" className={labelClass}>
                Reset token
              </label>
              <input
                id="reset-token"
                value={token}
                onChange={(event) => setToken(event.target.value)}
                className={`${inputClass} mt-1`}
                required
              />
            </div>
            <div>
              <label htmlFor="new-password" className={labelClass}>
                {t("auth.password")}
              </label>
              <input
                id="new-password"
                type="password"
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={`${inputClass} mt-1`}
                required
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className={`${buttonPrimary} w-full`}
            >
              {submitting ? t("common.loading") : t("auth.reset.button")}
            </button>
          </form>
        ) : (
          <form onSubmit={requestReset} className="mt-5 space-y-4">
            <div>
              <label htmlFor="email" className={labelClass}>
                {t("auth.email")}
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={`${inputClass} mt-1`}
                required
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className={`${buttonPrimary} w-full`}
            >
              {submitting ? t("common.loading") : t("auth.reset.button")}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-zinc-600">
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
