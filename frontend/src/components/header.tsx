"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth-provider";
import { useCart } from "@/components/cart-provider";
import { useLocale } from "@/components/locale-provider";
import { useWishlist } from "@/components/wishlist-provider";
import { localizedName } from "@/lib/i18n";
import { useApi, useDebounced } from "@/lib/use-api";
import type { Category } from "@/types/store";

interface Suggestion {
  id: number;
  name: string;
  name_km: string | null;
  slug: string;
  image: string | null;
}

export function Header() {
  const { locale, currency, setLocale, setCurrency, t, settings } = useLocale();
  const { user, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const { entries } = useWishlist();
  const pathname = usePathname();
  const router = useRouter();

  const [term, setTerm] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const debouncedTerm = useDebounced(term.trim(), 250);
  const boxRef = useRef<HTMLDivElement | null>(null);

  const { data: categories } = useApi<Category[]>("/categories");
  const { data: suggestions, loading: suggesting } = useApi<Suggestion[]>(
    debouncedTerm.length >= 2
      ? `/products/suggest?q=${encodeURIComponent(debouncedTerm)}`
      : null,
    { enabled: debouncedTerm.length >= 2 },
  );

  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
    setShowSuggestions(false);
  }, [pathname]);

  useEffect(() => {
    function handleClick(event: MouseEvent): void {
      if (
        boxRef.current !== null &&
        !boxRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
        setAccountOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClick);

    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function submitSearch(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setShowSuggestions(false);
    router.push(
      term.trim() === ""
        ? "/products"
        : `/products?q=${encodeURIComponent(term.trim())}`,
    );
  }

  async function handleLogout(): Promise<void> {
    await logout();
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="bg-emerald-800 text-emerald-50">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5 text-xs">
          <p className="truncate">
            🚚 {t("home.trust.delivery")} ·{" "}
            {settings?.store.phone ?? "+855 12 345 678"}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <div
              role="group"
              aria-label={t("language.label")}
              className="flex overflow-hidden rounded border border-emerald-600"
            >
              {(["en", "km"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLocale(code)}
                  aria-pressed={locale === code}
                  className={`px-2 py-0.5 text-[11px] font-semibold transition ${
                    locale === code
                      ? "bg-emerald-50 text-emerald-900"
                      : "hover:bg-emerald-700"
                  }`}
                >
                  {code === "en" ? "EN" : "ខ្មែរ"}
                </button>
              ))}
            </div>
            <div
              role="group"
              aria-label={t("currency.label")}
              className="flex overflow-hidden rounded border border-emerald-600"
            >
              {(["USD", "KHR"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setCurrency(code)}
                  aria-pressed={currency === code}
                  className={`px-2 py-0.5 text-[11px] font-semibold transition ${
                    currency === code
                      ? "bg-emerald-50 text-emerald-900"
                      : "hover:bg-emerald-700"
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4">
        <div className="flex items-center gap-3 py-3">
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-lg border border-zinc-200 text-zinc-700 lg:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label="Toggle navigation"
          >
            <span aria-hidden="true" className="text-lg">
              {menuOpen ? "✕" : "☰"}
            </span>
          </button>

          <Link
            href="/"
            className="flex shrink-0 items-center gap-2"
            aria-label="AngkorStore home"
          >
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-700 text-lg font-black text-white">
              A
            </span>
            <span className="hidden text-lg font-black tracking-tight text-zinc-900 sm:block">
              Angkor<span className="text-emerald-700">Store</span>
            </span>
          </Link>

          <div ref={boxRef} className="relative flex-1">
            <form onSubmit={submitSearch} role="search" className="flex">
              <label htmlFor="site-search" className="sr-only">
                {t("search.placeholder")}
              </label>
              <input
                id="site-search"
                type="search"
                value={term}
                onChange={(event) => {
                  setTerm(event.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                placeholder={t("search.placeholder")}
                autoComplete="off"
                className="min-w-0 flex-1 rounded-l-lg border border-r-0 border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-600"
              />
              <button
                type="submit"
                className="rounded-r-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                {t("search.button")}
              </button>
            </form>

            {showSuggestions && debouncedTerm.length >= 2 ? (
              <div className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-xl">
                {suggesting ? (
                  <p className="px-4 py-3 text-sm text-zinc-500">
                    {t("common.searching")}
                  </p>
                ) : suggestions && suggestions.length > 0 ? (
                  <ul>
                    {suggestions.map((suggestion) => (
                      <li key={suggestion.id}>
                        <Link
                          href={`/products/${suggestion.slug}`}
                          onClick={() => setShowSuggestions(false)}
                          className="flex items-center gap-3 px-4 py-2 text-sm hover:bg-emerald-50"
                        >
                          <span className="line-clamp-1 font-medium text-zinc-800">
                            {localizedName(suggestion, locale)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-4 py-3 text-sm text-zinc-500">
                    {t("search.no_results")}
                  </p>
                )}
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-1">
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((open) => !open)}
                aria-expanded={accountOpen}
                className="hidden items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 sm:flex"
              >
                <span aria-hidden="true" className="text-lg">
                  👤
                </span>
                <span className="hidden md:inline">
                  {user ? user.name.split(" ")[0] : t("nav.account")}
                </span>
              </button>
              {accountOpen ? (
                <div className="absolute top-full right-0 z-50 mt-1 w-56 rounded-lg border border-zinc-200 bg-white p-2 shadow-xl">
                  {user ? (
                    <>
                      <p className="px-3 pt-1 pb-2 text-xs text-zinc-500">
                        {user.email}
                      </p>
                      <MenuLink href="/account" label={t("account.title")} />
                      <MenuLink
                        href="/account/orders"
                        label={t("nav.orders")}
                      />
                      <MenuLink
                        href="/account/addresses"
                        label={t("account.addresses")}
                      />
                      <MenuLink
                        href="/account/reviews"
                        label={t("account.reviews")}
                      />
                      {isAdmin ? (
                        <MenuLink href="/admin" label={t("nav.admin")} />
                      ) : null}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="mt-1 w-full rounded-md px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50"
                      >
                        {t("nav.logout")}
                      </button>
                    </>
                  ) : (
                    <>
                      <MenuLink href="/login" label={t("nav.login")} />
                      <MenuLink href="/register" label={t("nav.register")} />
                      <MenuLink href="/track-order" label={t("order.track")} />
                    </>
                  )}
                </div>
              ) : null}
            </div>

            <Link
              href="/wishlist"
              className="relative grid h-10 w-10 place-items-center rounded-lg text-zinc-700 hover:bg-zinc-100"
              aria-label={`${t("nav.wishlist")} (${entries.length})`}
            >
              <span aria-hidden="true" className="text-lg">
                ♡
              </span>
              {entries.length > 0 ? (
                <BadgeCount value={entries.length} />
              ) : null}
            </Link>

            <Link
              href="/cart"
              className="relative grid h-10 w-10 place-items-center rounded-lg text-zinc-700 hover:bg-zinc-100"
              aria-label={`${t("nav.cart")} (${itemCount})`}
            >
              <span aria-hidden="true" className="text-lg">
                🛒
              </span>
              {itemCount > 0 ? <BadgeCount value={itemCount} /> : null}
            </Link>
          </div>
        </div>

        <nav
          aria-label="Main"
          className="hidden items-center gap-1 pb-2 lg:flex"
        >
          <NavLink href="/" label={t("nav.home")} active={pathname === "/"} />
          <NavLink
            href="/products"
            label={t("nav.shop")}
            active={pathname.startsWith("/products")}
          />
          <div className="group relative">
            <button
              type="button"
              className="flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
              aria-haspopup="true"
            >
              {t("nav.categories")} <span aria-hidden="true">▾</span>
            </button>
            <div className="invisible absolute top-full left-0 z-50 w-64 rounded-lg border border-zinc-200 bg-white p-2 opacity-0 shadow-xl transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              {(categories ?? []).map((category) => (
                <Link
                  key={category.id}
                  href={`/products?category=${category.slug}`}
                  className="flex items-center justify-between rounded-md px-3 py-2 text-sm text-zinc-700 hover:bg-emerald-50"
                >
                  <span>{localizedName(category, locale)}</span>
                  {typeof category.products_count === "number" ? (
                    <span className="text-xs text-zinc-400">
                      {category.products_count}
                    </span>
                  ) : null}
                </Link>
              ))}
            </div>
          </div>
          <NavLink
            href="/products?sort=popular"
            label={t("nav.deals")}
            active={false}
          />
          <NavLink
            href="/about"
            label={t("nav.about")}
            active={pathname === "/about"}
          />
          <NavLink
            href="/contact"
            label={t("nav.contact")}
            active={pathname === "/contact"}
          />
          <NavLink
            href="/track-order"
            label={t("order.track")}
            active={pathname === "/track-order"}
          />
        </nav>

        {menuOpen ? (
          <nav
            id="mobile-nav"
            aria-label="Mobile"
            className="border-t border-zinc-200 py-2 lg:hidden"
          >
            <div className="grid gap-1">
              <MobileLink href="/" label={t("nav.home")} />
              <MobileLink href="/products" label={t("nav.shop")} />
              <MobileLink href="/wishlist" label={t("nav.wishlist")} />
              <MobileLink href="/cart" label={t("nav.cart")} />
              <MobileLink href="/account" label={t("nav.account")} />
              <MobileLink href="/track-order" label={t("order.track")} />
              <MobileLink href="/about" label={t("nav.about")} />
              <MobileLink href="/contact" label={t("nav.contact")} />
              {(categories ?? []).map((category) => (
                <MobileLink
                  key={category.id}
                  href={`/products?category=${category.slug}`}
                  label={localizedName(category, locale)}
                />
              ))}
            </div>
          </nav>
        ) : null}
      </div>
    </header>
  );
}

function MenuLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="block rounded-md px-3 py-2 text-sm text-zinc-700 hover:bg-emerald-50"
    >
      {label}
    </Link>
  );
}

function NavLink({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`rounded-md px-3 py-2 text-sm font-medium transition ${
        active
          ? "bg-emerald-50 text-emerald-800"
          : "text-zinc-700 hover:bg-zinc-100"
      }`}
    >
      {label}
    </Link>
  );
}

function MobileLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="rounded-md px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100"
    >
      {label}
    </Link>
  );
}

function BadgeCount({ value }: { value: number }) {
  return (
    <span className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-emerald-700 px-1 text-[10px] font-bold text-white">
      {value > 99 ? "99+" : value}
    </span>
  );
}
