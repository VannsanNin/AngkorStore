"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useAuth } from "@/components/auth-provider";
import { useCart } from "@/components/cart-provider";
import { useLocale } from "@/components/locale-provider";
import { useToast } from "@/components/toast-provider";
import { useWishlist } from "@/components/wishlist-provider";
import { localizedName } from "@/lib/i18n";
import { imageUrl } from "@/lib/images";
import type { Product } from "@/types/store";

export const inputClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:bg-zinc-100";

export const labelClass = "block text-sm font-medium text-zinc-700";

export const buttonPrimary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60";

export const buttonSecondary =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60";

export const buttonGhost =
  "inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100";

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      className={`animate-spin text-current ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
      />
    </svg>
  );
}

export function PageLoading({ label }: { label?: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 py-24 text-zinc-500"
      role="status"
      aria-live="polite"
    >
      <Spinner className="h-8 w-8 text-emerald-700" />
      <p className="text-sm">{label ?? "Loading…"}</p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  retryLabel = "Try again",
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-lg rounded-xl border border-red-200 bg-red-50 p-6 text-center"
    >
      <p className="text-sm font-medium text-red-800">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className={`${buttonSecondary} mt-4`}
        >
          {retryLabel}
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center">
      <h2 className="text-lg font-semibold text-zinc-800">{title}</h2>
      {hint ? <p className="mt-2 text-sm text-zinc-500">{hint}</p> : null}
      {children ? (
        <div className="mt-5 flex justify-center">{children}</div>
      ) : null}
    </div>
  );
}

export function Stars({
  rating,
  count,
  compact = false,
}: {
  rating: number;
  count?: number;
  compact?: boolean;
}) {
  const rounded = Math.round(rating * 2) / 2;

  return (
    <span className="inline-flex items-center gap-1 text-amber-500">
      <span aria-hidden="true" className="tracking-tight">
        {[1, 2, 3, 4, 5].map((star) => (
          <span key={star}>
            {rounded >= star ? "★" : rounded >= star - 0.5 ? "★" : "☆"}
          </span>
        ))}
      </span>
      <span className="sr-only">
        {rating.toFixed(1)} out of 5 stars
        {typeof count === "number" ? ` from ${count} reviews` : ""}
      </span>
      {!compact ? (
        <span className="text-xs text-zinc-500">
          {rating > 0 ? rating.toFixed(1) : "—"}
          {typeof count === "number" ? ` (${count})` : ""}
        </span>
      ) : null}
    </span>
  );
}

export function Price({
  amount,
  compareAt,
  className = "",
}: {
  amount: number;
  compareAt?: number | null;
  className?: string;
}) {
  const { money } = useLocale();

  return (
    <span className={`inline-flex flex-wrap items-baseline gap-2 ${className}`}>
      <span className="text-base font-bold text-zinc-900">{money(amount)}</span>
      {compareAt !== null && compareAt !== undefined && compareAt > amount ? (
        <span className="text-xs text-zinc-400 line-through">
          {money(compareAt)}
        </span>
      ) : null}
    </span>
  );
}

const badgeTones: Record<string, string> = {
  emerald: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-800",
  zinc: "bg-zinc-100 text-zinc-700",
  blue: "bg-sky-100 text-sky-800",
};

export function Badge({
  children,
  tone = "zinc",
}: {
  children: ReactNode;
  tone?: keyof typeof badgeTones;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeTones[tone] ?? badgeTones.zinc}`}
    >
      {children}
    </span>
  );
}

export function statusTone(status: string): keyof typeof badgeTones {
  switch (status) {
    case "delivered":
    case "confirmed":
    case "approved":
    case "active":
      return "emerald";
    case "pending":
    case "processing":
    case "picked_up":
    case "in_transit":
    case "out_for_delivery":
      return "amber";
    case "cancelled":
    case "failed":
    case "rejected":
    case "suspended":
      return "red";
    case "shipped":
      return "blue";
    default:
      return "zinc";
  }
}

export function SectionHeader({
  title,
  href,
  linkLabel,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 className="text-xl font-bold tracking-tight text-zinc-900 sm:text-2xl">
        {title}
      </h2>
      {href ? (
        <Link
          href={href}
          className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
        >
          {linkLabel ?? "View all"} →
        </Link>
      ) : null}
    </div>
  );
}

export function Pagination({
  page,
  lastPage,
  onChange,
  label,
}: {
  page: number;
  lastPage: number;
  onChange: (page: number) => void;
  label?: (page: number, lastPage: number) => string;
}) {
  if (lastPage <= 1) {
    return null;
  }

  return (
    <nav
      className="mt-8 flex items-center justify-center gap-3"
      aria-label="Pagination"
    >
      <button
        type="button"
        className={buttonSecondary}
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
      >
        Previous
      </button>
      <span className="text-sm text-zinc-600">
        {label ? label(page, lastPage) : `Page ${page} of ${lastPage}`}
      </span>
      <button
        type="button"
        className={buttonSecondary}
        onClick={() => onChange(page + 1)}
        disabled={page >= lastPage}
      >
        Next
      </button>
    </nav>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const { locale, t } = useLocale();
  const { user } = useAuth();
  const { addItem, mutating } = useCart();
  const { ids, toggle } = useWishlist();
  const { push } = useToast();
  const router = useRouter();
  const [adding, setAdding] = useState(false);

  const name = localizedName(product, locale);
  const variant =
    product.variants?.find((item) => item.is_active && (item.stock ?? 0) > 0) ??
    product.variants?.find((item) => item.is_active);
  const available = (variant?.stock ?? product.stock) > 0;
  const saved = ids.has(product.id);
  const discount =
    product.compare_at_price && product.compare_at_price > product.price
      ? Math.round(
          ((product.compare_at_price - product.price) /
            product.compare_at_price) *
            100,
        )
      : 0;

  async function handleAdd(): Promise<void> {
    if (!variant) {
      return;
    }

    setAdding(true);

    try {
      await addItem(variant.id, 1);
      push(t("product.added"));
    } catch (error) {
      push(error instanceof Error ? error.message : t("common.error"), "error");
    } finally {
      setAdding(false);
    }
  }

  async function handleWishlist(): Promise<void> {
    if (!user) {
      router.push("/login?next=/wishlist");

      return;
    }

    try {
      const inWishlist = await toggle(product.id);
      push(
        inWishlist
          ? `${t("nav.wishlist")}: ${name}`
          : `${t("wishlist.remove")}: ${name}`,
        "info",
      );
    } catch {
      push(t("common.error"), "error");
    }
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-square overflow-hidden bg-zinc-100">
        <Link href={`/products/${product.slug}`} aria-label={name}>
          {product.image ? (
            <Image
              src={imageUrl(product.image) ?? ""}
              alt={name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-sm text-zinc-400">
              {name}
            </span>
          )}
        </Link>
        {discount > 0 ? (
          <span className="absolute top-2 left-2 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
            -{discount}%
          </span>
        ) : null}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={t("nav.wishlist")}
          aria-pressed={saved}
          className="absolute top-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-zinc-600 shadow-sm transition hover:text-red-600"
        >
          <span aria-hidden="true">{saved ? "♥" : "♡"}</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="text-xs text-zinc-500">{product.category?.name ?? " "}</p>
        <h3 className="line-clamp-2 text-sm font-semibold text-zinc-900">
          <Link
            href={`/products/${product.slug}`}
            className="hover:text-emerald-700"
          >
            {name}
          </Link>
        </h3>
        <Stars
          rating={product.rating ?? 0}
          count={product.review_count ?? 0}
          compact
        />
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <Price amount={product.price} compareAt={product.compare_at_price} />
          {available ? (
            <button
              type="button"
              onClick={handleAdd}
              disabled={adding || mutating}
              className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
            >
              {adding ? "…" : t("product.add_to_cart")}
            </button>
          ) : (
            <span className="text-xs font-medium text-red-600">
              {t("product.out_of_stock")}
            </span>
          )}
        </div>
        {available && (variant?.stock ?? 0) <= 5 ? (
          <p className="text-xs font-medium text-amber-600">
            {t("product.low_stock", { count: variant?.stock ?? 0 })}
          </p>
        ) : null}
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <div className="aspect-square bg-zinc-200" />
      <div className="space-y-2 p-3">
        <div className="h-3 w-1/3 rounded bg-zinc-200" />
        <div className="h-4 w-full rounded bg-zinc-200" />
        <div className="h-5 w-1/2 rounded bg-zinc-200" />
      </div>
    </div>
  );
}

export function GridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm text-zinc-500">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((item, index) => (
          <li
            key={`${item.label}-${index}`}
            className="flex items-center gap-1"
          >
            {index > 0 ? <span aria-hidden="true">/</span> : null}
            {item.href ? (
              <Link href={item.href} className="hover:text-emerald-700">
                {item.label}
              </Link>
            ) : (
              <span className="text-zinc-700">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
