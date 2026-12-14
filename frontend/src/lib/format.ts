import type { Currency, Locale } from "@/types/store";

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});

const integerFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

export function formatUsd(value: number): string {
  return usdFormatter.format(Number.isFinite(value) ? value : 0);
}

export function formatKhr(value: number): string {
  return `${integerFormatter.format(Math.round(Number.isFinite(value) ? value : 0))} ៛`;
}

export function convertUsdToKhr(value: number, rate: number): number {
  return Math.round(value * (rate > 0 ? rate : 4100));
}

export function formatMoney(
  value: number,
  currency: Currency,
  khrRate: number,
): string {
  return currency === "KHR"
    ? formatKhr(convertUsdToKhr(value, khrRate))
    : formatUsd(value);
}

export function formatDate(
  value: string | null | undefined,
  locale: Locale = "en",
): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(locale === "km" ? "km-KH" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(
  value: string | null | undefined,
  locale: Locale = "en",
): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(locale === "km" ? "km-KH" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}
