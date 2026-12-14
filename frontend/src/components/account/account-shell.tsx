"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/components/auth-provider";
import { useLocale } from "@/components/locale-provider";
import { PageLoading } from "@/components/ui";

const LINKS = [
  { href: "/account", key: "account.dashboard" },
  { href: "/account/orders", key: "account.orders" },
  { href: "/account/addresses", key: "account.addresses" },
  { href: "/account/reviews", key: "account.reviews" },
  { href: "/wishlist", key: "account.wishlist" },
];

export function AccountShell({ children }: { children: ReactNode }) {
  const { t } = useLocale();
  const { user, ready, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (ready && user === null) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [ready, user, router, pathname]);

  if (!ready || user === null) {
    return <PageLoading label={t("common.loading")} />;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside>
          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
              {t("account.title")}
            </p>
            <p className="mt-1 truncate text-sm font-bold text-zinc-900">
              {user.name}
            </p>
            <p className="truncate text-xs text-zinc-500">{user.email}</p>

            <nav aria-label={t("account.title")} className="mt-4 grid gap-1">
              {LINKS.map((link) => {
                const active =
                  link.href === "/account"
                    ? pathname === "/account"
                    : pathname.startsWith(link.href);
                const external = link.href === "/wishlist";

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                      active
                        ? "bg-emerald-50 text-emerald-800"
                        : "text-zinc-700 hover:bg-zinc-100"
                    }`}
                  >
                    {t(link.key)}
                    {external ? " ↗" : ""}
                  </Link>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push("/");
              }}
              className="mt-4 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              {t("account.signout")}
            </button>
          </div>
        </aside>

        <div>{children}</div>
      </div>
    </div>
  );
}
