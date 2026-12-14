"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useLocale } from "@/components/locale-provider";
import { useToast } from "@/components/toast-provider";
import {
  buttonPrimary,
  ErrorState,
  inputClass,
  labelClass,
  PageLoading,
} from "@/components/ui";

export default function LoginPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const { t } = useLocale();
  const { login, user, ready, isAdmin } = useAuth();
  const { push } = useToast();
  const params = useSearchParams();
  const router = useRouter();
  const next = params.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (ready && user) {
      router.replace(next ?? (isAdmin ? "/admin" : "/account"));
    }
  }, [ready, user, next, isAdmin, router]);

  if (!ready) {
    return <PageLoading />;
  }

  if (user) {
    return <PageLoading />;
  }

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const session = await login(email.trim(), password);
      push(`${t("auth.login.title")}, ${session.name.split(" ")[0]}`);
      const destination =
        next ??
        (session.roles?.some((role) =>
          ["admin", "manager", "staff"].includes(role),
        )
          ? "/admin"
          : "/account");
      router.push(destination);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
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
          {t("auth.login.subtitle")}
        </h2>
        <ul className="mt-6 space-y-3 text-sm">
          <li>✓ {t("home.trust.delivery")}</li>
          <li>✓ {t("home.trust.payment")}</li>
          <li>✓ {t("home.trust.quality")}</li>
        </ul>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-black tracking-tight text-zinc-900">
          {t("auth.login.title")}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">{t("auth.login.subtitle")}</p>

        {error ? (
          <div className="mt-4">
            <ErrorState message={error} />
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="email" className={labelClass}>
              {t("auth.email")}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={`${inputClass} mt-1`}
            />
          </div>
          <div>
            <label htmlFor="password" className={labelClass}>
              {t("auth.password")}
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={`${inputClass} mt-1`}
            />
          </div>

          <div className="flex items-center justify-between">
            <Link
              href="/forgot-password"
              className="text-sm font-medium text-emerald-700 hover:underline"
            >
              {t("auth.forgot")}
            </Link>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`${buttonPrimary} w-full`}
          >
            {submitting ? t("common.loading") : t("auth.login.button")}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-zinc-600">
          {t("auth.no_account")}{" "}
          <Link
            href="/register"
            className="font-semibold text-emerald-700 hover:underline"
          >
            {t("nav.register")}
          </Link>
        </p>
      </div>
    </div>
  );
}
