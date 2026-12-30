"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/components/auth-provider";
import { PageLoading } from "@/components/ui";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: "▦" },
  { href: "/admin/products", label: "Products", icon: "🛍" },
  { href: "/admin/orders", label: "Orders", icon: "🧾" },
  { href: "/admin/customers", label: "Customers", icon: "👥" },
  { href: "/admin/categories", label: "Categories", icon: "🗂" },
  { href: "/admin/brands", label: "Brands", icon: "🏷" },
  { href: "/admin/coupons", label: "Coupons", icon: "🎟" },
  { href: "/admin/reviews", label: "Reviews", icon: "★" },
  { href: "/admin/banners", label: "Banners", icon: "🖼" },
  { href: "/admin/settings", label: "Settings", icon: "⚙" },
  { href: "/admin/messages", label: "Messages", icon: "✉" },
  { href: "/admin/audit-logs", label: "Audit log", icon: "🕘" },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const { user, ready, isAdmin, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (ready && user === null) {
      router.replace("/login?next=/admin");
    } else if (ready && user !== null && !isAdmin) {
      router.replace("/account");
    }
  }, [ready, user, isAdmin, router]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  if (!ready || user === null || !isAdmin) {
    return <PageLoading label="Checking access…" />;
  }

  return (
    <div className="flex min-h-screen bg-background">
      <aside
        className={`text-muted fixed inset-y-0 left-0 z-40 w-60 overflow-y-auto bg-primary transition-transform lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2 px-4 py-4">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-lg font-black text-surface">
            A
          </span>
          <div>
            <p className="text-sm font-bold text-surface">AngkorStore</p>
            <p className="text-muted text-[11px] tracking-wide uppercase">
              Administration
            </p>
          </div>
        </div>

        <nav aria-label="Admin" className="px-2 pb-4">
          {NAV.map((item) => {
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`mt-0.5 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-accent text-surface"
                    : "hover:bg-primary/50 hover:text-surface"
                }`}
              >
                <span aria-hidden="true">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-primary/20 px-4 py-3 text-xs">
          <p className="truncate font-medium text-surface">{user.name}</p>
          <p className="text-muted truncate">{user.email}</p>
          <Link
            href="/"
            className="mt-2 block rounded bg-primary/50 px-2 py-1.5 text-center font-medium text-surface hover:bg-primary/70"
          >
            ← Storefront
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/");
            }}
            className="mt-2 w-full rounded bg-primary/50 px-2 py-1.5 font-medium text-surface hover:bg-primary/70"
          >
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOpen((current) => !current)}
              className="rounded-lg border border-border px-3 py-1.5 text-sm lg:hidden"
              aria-label="Toggle admin navigation"
              aria-expanded={open}
            >
              ☰
            </button>
            <p className="text-sm font-semibold text-primary">Admin console</p>
          </div>
          <div className="text-muted flex items-center gap-2 text-xs">
            <span className="hidden sm:inline">{user.roles?.join(", ")}</span>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-accent/10 font-bold text-accent">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
