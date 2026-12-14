"use client";

import { useState } from "react";
import { useLocale } from "@/components/locale-provider";
import { buttonPrimary, inputClass, labelClass } from "@/components/ui";
import { ApiError, apiRequest } from "@/lib/api";

export default function ContactPage() {
  const { t, settings } = useLocale();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function update(key: keyof typeof form, value: string): void {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setSubmitting(true);
    setErrors({});
    setError(null);

    try {
      await apiRequest("/contact", {
        method: "POST",
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          subject: form.subject.trim(),
          message: form.message.trim(),
        },
      });
      setSent(true);
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
    } catch (caught) {
      if (caught instanceof ApiError) {
        const mapped: Record<string, string> = {};

        for (const [field, messages] of Object.entries(caught.fieldErrors)) {
          mapped[field] = messages[0] ?? t("common.error");
        }

        setErrors(mapped);
        setError(caught.message);
      } else {
        setError(t("common.error"));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-black tracking-tight text-zinc-900 sm:text-3xl">
        {t("contact.title")}
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-zinc-600">
        {t("contact.subtitle")}
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <form
          onSubmit={submit}
          className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
        >
          {sent ? (
            <p
              className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
              role="status"
            >
              {t("contact.sent")}
            </p>
          ) : null}
          {error ? (
            <p
              className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className={labelClass}>
                {t("contact.name")}
              </label>
              <input
                id="name"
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
                {t("contact.email")}
              </label>
              <input
                id="email"
                type="email"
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
                {t("contact.phone")}
              </label>
              <input
                id="phone"
                value={form.phone}
                onChange={(event) => update("phone", event.target.value)}
                className={`${inputClass} mt-1`}
              />
            </div>
            <div>
              <label htmlFor="subject" className={labelClass}>
                {t("contact.subject")}
              </label>
              <input
                id="subject"
                value={form.subject}
                onChange={(event) => update("subject", event.target.value)}
                className={`${inputClass} mt-1`}
                required
              />
              {errors.subject ? (
                <p className="mt-1 text-xs text-red-600">{errors.subject}</p>
              ) : null}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="message" className={labelClass}>
                {t("contact.message")}
              </label>
              <textarea
                id="message"
                rows={6}
                value={form.message}
                onChange={(event) => update("message", event.target.value)}
                className={`${inputClass} mt-1`}
                required
                maxLength={3000}
              />
              {errors.message ? (
                <p className="mt-1 text-xs text-red-600">{errors.message}</p>
              ) : null}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`${buttonPrimary} mt-4`}
          >
            {submitting ? t("common.loading") : t("contact.send")}
          </button>
        </form>

        <aside className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 text-sm shadow-sm">
          <h2 className="font-bold text-zinc-900">
            {settings?.store.name ?? "AngkorStore"}
          </h2>
          <p className="text-zinc-600">
            {settings?.store.address ?? "Phnom Penh, Cambodia"}
          </p>
          <p>
            <span className="block text-xs text-zinc-500">
              {t("contact.email")}
            </span>
            <a
              href={`mailto:${settings?.store.email ?? "support@angkorstore.test"}`}
              className="font-medium text-emerald-700 hover:underline"
            >
              {settings?.store.email ?? "support@angkorstore.test"}
            </a>
          </p>
          <p>
            <span className="block text-xs text-zinc-500">
              {t("contact.phone")}
            </span>
            <span className="font-medium text-zinc-900">
              {settings?.store.phone ?? "+855 12 345 678"}
            </span>
          </p>
          <p className="rounded-lg bg-stone-50 p-3 text-xs text-zinc-600">
            {t("home.trust.delivery_text")}
          </p>
        </aside>
      </div>
    </div>
  );
}
