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
  "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-primary shadow-sm outline-none transition focus:border-accent focus:ring-1 focus:ring-accent/30 disabled:cursor-not-allowed disabled:bg-background disabled:text-muted disabled:border-border";

export const labelClass = "block text-sm font-medium text-primary";

export const buttonPrimary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-surface shadow-sm transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-accent";

export const buttonSecondary =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-background disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-surface";

export const buttonGhost =
  "inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-primary transition hover:bg-background disabled:cursor-not-allowed disabled:opacity-60";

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
      className="text-muted flex flex-col items-center justify-center gap-3 py-24"
      role="status"
      aria-live="polite"
    >
      <Spinner className="h-8 w-8 text-accent" />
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
      className="mx-auto max-w-lg rounded-xl border border-error/20 bg-error/10 p-6 text-center"
    >
      <p className="text-sm font-medium text-error">{message}</p>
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
    <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
      <h2 className="text-lg font-semibold text-primary">{title}</h2>
      {hint ? <p className="text-muted mt-2 text-sm">{hint}</p> : null}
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

  const getStarSvg = (full: boolean, half: boolean) => {
    if (full) {
      return (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.78 7-8 7A9.933 9.933 0 0 1 2 8.5C2 5.42 4.42 2 7.5 2 9.84 2 11.33 3.09 12 5.35z" />
        </svg>
      );
    }
    if (half) {
      return (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 12.28 2 8.5 2 8.5 7.5 7.5 7.5c0-1.12-.37-2.22-.95-3.07L8.5 5.84c-.18-.37-.45-.54-.78-.54-.33 0-.66.13-.78.54L5.4 8.42c-.37-.36-.93-.74-1.53-1.12L3.48 5c-.36-.37-.78-.7-1.13-1.07-.16-.16-.08-.41.02-.59l2.17-2.17c.29-.3.76-.3 1.06.02.3.33.51.7.57 1.07l2.1 2.1z" />
        </svg>
      );
    }
    return (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2.5C6.48 2.5 2 6.48 2 12.5s4.48 10 10 10 10-4.48 10-10S17.52 2.5 12 2.5zM12 6.82L6.7 2.5C6.16 2.2 5.5 2.5 5.5 3.05s.66.85.92 1.23l3.02 3.55L12 6.82zM12 14.8c2.17 0 4-1.08 4-3.86s-1.83-3.86-4-3.86S8 12.63 8 14.8c0 2.78 1.79 4.86 4 5.12z" />
      </svg>
    );
  };

  return (
    <span className="inline-flex items-center gap-1 text-accent">
      <span aria-hidden="true" className="tracking-tight">
        {[1, 2, 3, 4, 5].map((star) => {
          const isFull = rounded >= star;
          const isHalf = rounded >= star - 0.5 && !isFull;
          return (
            <span key={star}>
              {isFull
                ? getStarSvg(true, false)
                : isHalf
                  ? getStarSvg(false, true)
                  : getStarSvg(false, false)}
            </span>
          );
        })}
      </span>
      <span className="sr-only">
        {rating.toFixed(1)} out of 5 stars
        {typeof count === "number" ? ` from ${count} reviews` : ""}
      </span>
      {!compact ? (
        <span className="text-muted text-xs">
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
      <span className="text-base font-bold text-primary">{money(amount)}</span>
      {compareAt !== null && compareAt !== undefined && compareAt > amount ? (
        <span className="text-muted text-xs line-through">
          {money(compareAt)}
        </span>
      ) : null}
    </span>
  );
}

const badgeTones: Record<string, string> = {
  success: "bg-success/10 text-success",
  accent: "bg-accent/10 text-accent",
  error: "bg-error/10 text-error",
  muted: "bg-background text-muted",
  primary: "bg-background text-primary",
};

export function Badge({
  children,
  tone = "muted",
}: {
  children: ReactNode;
  tone?: keyof typeof badgeTones;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeTones[tone] ?? badgeTones.muted}`}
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
      return "success";
    case "pending":
    case "processing":
    case "picked_up":
    case "in_transit":
    case "out_for_delivery":
    case "shipped":
      return "accent";
    case "cancelled":
    case "failed":
    case "rejected":
    case "suspended":
      return "error";
    default:
      return "muted";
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
      <h2 className="text-xl font-bold tracking-tight text-primary sm:text-2xl">
        {title}
      </h2>
      {href ? (
        <Link
          href={href}
          className="text-sm font-semibold text-accent hover:text-accent-hover"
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
      <span className="text-muted text-sm">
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
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[3/4] overflow-hidden bg-background">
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
            <span className="text-muted flex h-full items-center justify-center text-sm">
              {name}
            </span>
          )}
        </Link>
        {discount > 0 ? (
          <span className="absolute top-2 left-2 rounded-full bg-error px-2 py-0.5 text-xs font-bold text-surface">
            -{discount}%
          </span>
        ) : null}
        {product.compare_at_price &&
          product.compare_at_price > product.price && (
            <span className="absolute top-2 right-2 rounded-full bg-accent/90 px-2 py-0.5 text-xs font-bold text-accent">
              Deal
            </span>
          )}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={t("nav.wishlist")}
          aria-pressed={saved}
          className="text-muted absolute top-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-surface/90 shadow-sm transition hover:text-error"
        >
          <span aria-hidden="true">{saved ? "♥" : "♡"}</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="text-muted text-xs">{product.category?.name ?? " "}</p>
        <h3 className="line-clamp-2 text-sm font-semibold text-primary">
          <Link
            href={`/products/${product.slug}`}
            className="hover:text-accent-hover"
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
              className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-surface transition hover:bg-accent-hover disabled:opacity-60"
            >
              {adding ? "…" : t("product.add_to_cart")}
            </button>
          ) : (
            <span className="text-xs font-medium text-error">
              {t("product.out_of_stock")}
            </span>
          )}
        </div>
        {available && (variant?.stock ?? 0) <= 5 ? (
          <p className="text-xs font-medium text-accent">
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
    <div className="animate-pulse overflow-hidden rounded-xl border border-border bg-surface">
      <div className="aspect-square bg-background" />
      <div className="space-y-2 p-3">
        <div className="h-3 w-1/3 rounded bg-background" />
        <div className="h-4 w-full rounded bg-background" />
        <div className="h-5 w-1/2 rounded bg-background" />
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
    <nav aria-label="Breadcrumb" className="text-muted mb-4 text-sm">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((item, index) => (
          <li
            key={`${item.label}-${index}`}
            className="flex items-center gap-1"
          >
            {index > 0 ? <span aria-hidden="true">/</span> : null}
            {item.href ? (
              <Link href={item.href} className="hover:text-accent-hover">
                {item.label}
              </Link>
            ) : (
              <span className="text-primary">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
