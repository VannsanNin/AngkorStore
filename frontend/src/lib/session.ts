import type { User } from "@/types/store";

const TOKEN_KEY = "angkorstore.token";
const USER_KEY = "angkorstore.user";
const CART_SESSION_KEY = "angkorstore.cart-session";
const LOCALE_KEY = "angkorstore.locale";
const CURRENCY_KEY = "angkorstore.currency";

function read(key: string): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Storage can be unavailable in private mode; the app still works.
  }
}

export function getStoredToken(): string | null {
  return read(TOKEN_KEY);
}

export function getStoredUser(): User | null {
  const raw = read(USER_KEY);

  if (raw === null) {
    return null;
  }

  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function storeSession(token: string, user: User): void {
  write(TOKEN_KEY, token);
  write(USER_KEY, JSON.stringify(user));
}

export function clearSession(): void {
  write(TOKEN_KEY, null);
  write(USER_KEY, null);
}

export function getCartSessionId(): string {
  let sessionId = read(CART_SESSION_KEY);

  if (sessionId === null || sessionId === "") {
    sessionId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    write(CART_SESSION_KEY, sessionId);
  }

  return sessionId;
}

export function getStoredLocale(): string | null {
  return read(LOCALE_KEY);
}

export function storeLocale(locale: string): void {
  write(LOCALE_KEY, locale);
}

export function getStoredCurrency(): string | null {
  return read(CURRENCY_KEY);
}

export function storeCurrency(currency: string): void {
  write(CURRENCY_KEY, currency);
}
