"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiRequest } from "@/lib/api";
import { formatMoney, formatUsd } from "@/lib/format";
import { translate } from "@/lib/i18n";
import {
  getStoredCurrency,
  getStoredLocale,
  storeCurrency,
  storeLocale,
} from "@/lib/session";
import type { Currency, Locale, StoreSettings } from "@/types/store";

interface LocaleContextValue {
  locale: Locale;
  currency: Currency;
  khrRate: number;
  settings: StoreSettings | null;
  setLocale: (locale: Locale) => void;
  setCurrency: (currency: Currency) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  money: (value: number) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [currency, setCurrencyState] = useState<Currency>("USD");
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [khrRate, setKhrRate] = useState(4100);

  useEffect(() => {
    const storedLocale = getStoredLocale();
    const storedCurrency = getStoredCurrency();

    if (storedLocale === "en" || storedLocale === "km") {
      setLocaleState(storedLocale);
      document.documentElement.lang = storedLocale;
    }

    if (storedCurrency === "USD" || storedCurrency === "KHR") {
      setCurrencyState(storedCurrency);
    }
  }, []);

  useEffect(() => {
    let active = true;

    apiRequest<StoreSettings>("/settings")
      .then((response) => {
        if (!active) {
          return;
        }

        setSettings(response.data);

        if (response.data.currency?.khr_rate) {
          setKhrRate(response.data.currency.khr_rate);
        }
      })
      .catch(() => {
        // The storefront keeps working with defaults when this call fails.
      });

    return () => {
      active = false;
    };
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    storeLocale(next);
    document.documentElement.lang = next;
  }, []);

  const setCurrency = useCallback((next: Currency) => {
    setCurrencyState(next);
    storeCurrency(next);
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) =>
      translate(locale, key, vars),
    [locale],
  );

  const money = useCallback(
    (value: number) =>
      currency === "KHR"
        ? formatMoney(value, "KHR", khrRate)
        : formatUsd(value),
    [currency, khrRate],
  );

  const value = useMemo(
    () => ({
      locale,
      currency,
      khrRate,
      settings,
      setLocale,
      setCurrency,
      t,
      money,
    }),
    [locale, currency, khrRate, settings, setLocale, setCurrency, t, money],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const context = useContext(LocaleContext);

  if (context === null) {
    throw new Error("useLocale must be used inside LocaleProvider");
  }

  return context;
}
