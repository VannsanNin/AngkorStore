"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useLocale } from "@/components/locale-provider";
import {
  Breadcrumbs,
  buttonPrimary,
  buttonSecondary,
  EmptyState,
  ErrorState,
  GridSkeleton,
  inputClass,
  labelClass,
  Pagination,
  ProductGrid,
} from "@/components/ui";
import { localizedName } from "@/lib/i18n";
import { useApi } from "@/lib/use-api";
import type { Brand, Category, Product } from "@/types/store";

interface Filters {
  q: string;
  category: string;
  brand: string;
  min_price: string;
  max_price: string;
  in_stock: boolean;
  rating: string;
  sort: string;
}

const SORTS = [
  "newest",
  "price_asc",
  "price_desc",
  "rating",
  "popular",
] as const;

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10">
          <GridSkeleton count={9} />
        </div>
      }
    >
      <ProductsBrowser />
    </Suspense>
  );
}

function ProductsBrowser() {
  const { t, locale } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<Filters>(() =>
    readFilters(searchParams),
  );
  const [showFilters, setShowFilters] = useState(false);
  const [deals, setDeals] = useState<Record<string, boolean> | null>(null);

  const query = useMemo(() => buildQuery(searchParams), [searchParams]);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  // Categories and brands use useApi (these seem to work)
  const { data: categories } = useApi<Category[]>("/categories", {
    enabled: true,
  });
  const { data: brands } = useApi<Brand[]>("/brands", { enabled: true });

  // Products use direct fetch to avoid auth state blocking
  const [products, setProducts] = useState<Product[] | null>(null);
  const [productsMeta, setProductsMeta] = useState<{
    pagination: { total: number; last_page: number };
  } | null>(null);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);

  useEffect(() => {
    const abortController = new AbortController();

    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";
    fetch(`${apiUrl}/products${query}`, {
      signal: abortController.signal,
      cache: "no-store",
    })
      .then((res) => res.json())
      .then((json) => {
        if (abortController.signal.aborted) return;
        setProducts(json.data ?? []);
        setProductsMeta(json.meta ?? null);
        setProductsLoading(false);

        // Filter deals (products on sale - compare_at_price > price)
        const deals: Record<string, boolean> = {};
        (json.data ?? []).forEach((product: Product) => {
          const hasDiscount =
            product.compare_at_price &&
            product.compare_at_price > product.price;
          if (hasDiscount) {
            deals[product.slug] = true;
          }
        });
        setDeals(deals);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setProductsError(
          err instanceof Error ? err.message : "Failed to load products",
        );
        setProductsLoading(false);
      });

    return () => abortController.abort();
  }, [query]);

  useEffect(() => {
    setFilters(readFilters(searchParams));
  }, [searchParams]);

  const pagination = productsMeta?.pagination;
  const total = pagination?.total ?? (products ?? []).length ?? 0;

  function push(
    next: Record<string, string | undefined>,
    resetPage = true,
  ): void {
    const params = new URLSearchParams(searchParams.toString());

    for (const [key, value] of Object.entries(next)) {
      if (value === undefined || value === "") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }

    if (resetPage) {
      params.delete("page");
    }

    const string = params.toString();
    router.push(string === "" ? "/products" : `/products?${string}`);
  }

  function applyFilters(event: React.FormEvent): void {
    event.preventDefault();
    push({
      q: filters.q.trim() || undefined,
      category: filters.category || undefined,
      brand: filters.brand || undefined,
      min_price: filters.min_price || undefined,
      max_price: filters.max_price || undefined,
      in_stock: filters.in_stock ? "1" : undefined,
      rating: filters.rating || undefined,
      sort: filters.sort,
    });
    setShowFilters(false);
  }

  function resetFilters(): void {
    router.push("/products");
  }

  const activeFilters = [
    searchParams.get("q") ? searchParams.get("q") : null,
    searchParams.get("category"),
    searchParams.get("brand"),
    searchParams.get("in_stock") ? t("products.in_stock") : null,
  ].filter(Boolean) as string[];

  function reloadProducts(): void {
    setProducts(null);
    setProductsMeta(null);
    setProductsLoading(true);
    setProductsError(null);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <Breadcrumbs
        items={[
          { label: t("nav.home"), href: "/" },
          { label: t("products.title") },
        ]}
      />

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-primary sm:text-3xl">
            {searchParams.get("q")
              ? searchParams.get("q")
              : t("products.title")}
          </h1>
          <p className="text-muted mt-1 text-sm">
            {t("products.results", { count: total })}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className={`${buttonSecondary} lg:hidden`}
            onClick={() => setShowFilters((open) => !open)}
            aria-expanded={showFilters}
          >
            {t("products.filters")}{" "}
            {activeFilters.length > 0 ? `(${activeFilters.length})` : ""}
          </button>
          <button
            type="button"
            className="relative -bottom-1 rounded-lg bg-surface px-3 py-1.5 text-sm font-medium text-primary after:absolute after:-top-1 after:right-1 after:text-xs after:content-['🔥'] hover:bg-accent/10"
            onClick={() => setDeals((prev) => (prev === null ? {} : !prev))}
            aria-label="Show deals"
          >
            {t("products.deals")}
            {deals ? `(${Object.keys(deals).length})` : ""}
          </button>

          <label htmlFor="sort" className="sr-only">
            {t("products.sort")}
          </label>
          <select
            id="sort"
            value={filters.sort}
            onChange={(event) => {
              setFilters((current) => ({
                ...current,
                sort: event.target.value,
              }));
              push({ sort: event.target.value });
            }}
            className={`${inputClass} w-auto`}
          >
            {SORTS.map((sort) => (
              <option key={sort} value={sort}>
                {t(`products.sort.${sort}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {activeFilters.length > 0 ? (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {activeFilters.map((label) => (
            <span
              key={label}
              className="rounded-full bg-accent/10 px-3 py-1 text-xs font-medium text-accent"
            >
              {label}
            </span>
          ))}
          <button
            type="button"
            onClick={resetFilters}
            className="text-muted text-xs font-semibold underline"
          >
            {t("products.reset")}
          </button>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside
          className={`${showFilters ? "block" : "hidden"} lg:block`}
          aria-label={t("products.filters")}
        >
          <form
            onSubmit={applyFilters}
            className="space-y-5 rounded-xl border border-border bg-surface p-4 shadow-sm"
          >
            <div>
              <label htmlFor="filter-q" className={labelClass}>
                {t("products.search")}
              </label>
              <input
                id="filter-q"
                type="search"
                value={filters.q}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    q: event.target.value,
                  }))
                }
                className={`${inputClass} mt-1`}
                placeholder={t("search.placeholder")}
              />
            </div>

            <div>
              <label htmlFor="filter-category" className={labelClass}>
                {t("products.category")}
              </label>
              <select
                id="filter-category"
                value={filters.category}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    category: event.target.value,
                  }))
                }
                className={`${inputClass} mt-1`}
              >
                <option value="">{t("products.title")}</option>
                {(categories ?? []).map((category) => (
                  <option key={category.id} value={category.slug}>
                    {localizedName(category, locale)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-brand" className={labelClass}>
                {t("products.brand")}
              </label>
              <select
                id="filter-brand"
                value={filters.brand}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    brand: event.target.value,
                  }))
                }
                className={`${inputClass} mt-1`}
              >
                <option value="">{t("home.view_all")}</option>
                {(brands ?? []).map((brand) => (
                  <option key={brand.id} value={brand.slug}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className={labelClass}>{t("products.price")}</span>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  aria-label={t("products.min")}
                  placeholder={t("products.min")}
                  value={filters.min_price}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      min_price: event.target.value,
                    }))
                  }
                  className={`${inputClass}`}
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  aria-label={t("products.max")}
                  placeholder={t("products.max")}
                  value={filters.max_price}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      max_price: event.target.value,
                    }))
                  }
                  className={`${inputClass}`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="filter-rating" className={labelClass}>
                {t("products.rating")}
              </label>
              <select
                id="filter-rating"
                value={filters.rating}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    rating: event.target.value,
                  }))
                }
                className={`${inputClass} mt-1`}
              >
                <option value="">{t("home.view_all")}</option>
                <option value="4">★★★★ 4+</option>
                <option value="3">★★★ 3+</option>
                <option value="2">★★ 2+</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={filters.in_stock}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    in_stock: event.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-zinc-300 text-accent-hover focus:ring-accent/50"
              />
              {t("products.in_stock")}
            </label>

            <div className="flex gap-2">
              <button type="submit" className={`${buttonPrimary} flex-1`}>
                {t("products.apply")}
              </button>
              <button
                type="button"
                onClick={resetFilters}
                className={buttonSecondary}
              >
                {t("products.reset")}
              </button>
            </div>
          </form>
        </aside>

        <section aria-live="polite">
          {productsError ? (
            <ErrorState
              message={productsError}
              onRetry={reloadProducts}
              retryLabel={t("common.retry")}
            />
          ) : null}

          {productsLoading && !products ? <GridSkeleton count={9} /> : null}

          {!productsLoading &&
          !productsError &&
          products &&
          products.length === 0 ? (
            <EmptyState
              title={t("products.empty")}
              hint={t("products.empty_hint")}
            >
              <Link href="/products" className={buttonPrimary}>
                {t("products.reset")}
              </Link>
            </EmptyState>
          ) : null}

          {products && products.length > 0 ? (
            <ProductGrid products={products} />
          ) : null}

          {pagination ? (
            <Pagination
              page={page}
              lastPage={pagination.last_page}
              onChange={(nextPage) => {
                push({ page: String(nextPage) }, false);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              label={(current, last) =>
                t("common.page", { page: current, total: last })
              }
            />
          ) : null}
        </section>
      </div>
    </div>
  );
}

function readFilters(
  params: URLSearchParams | ReadonlyURLSearchParams,
): Filters {
  return {
    q: params.get("q") ?? "",
    category: params.get("category") ?? "",
    brand: params.get("brand") ?? "",
    min_price: params.get("min_price") ?? "",
    max_price: params.get("max_price") ?? "",
    in_stock:
      params.get("in_stock") === "1" || params.get("in_stock") === "true",
    rating: params.get("rating") ?? "",
    sort: params.get("sort") ?? "newest",
  };
}

type ReadonlyURLSearchParams = ReturnType<typeof useSearchParams>;

function buildQuery(params: URLSearchParams | ReadonlyURLSearchParams): string {
  const allowed = [
    "q",
    "category",
    "brand",
    "min_price",
    "max_price",
    "in_stock",
    "rating",
    "sort",
    "page",
    "per_page",
  ];
  const search = new URLSearchParams();

  for (const key of allowed) {
    const value = params.get(key);

    if (value !== null && value !== "") {
      search.set(key, value);
    }
  }

  if (!search.has("per_page")) {
    search.set("per_page", "12");
  }

  const string = search.toString();

  return string === "" ? "" : `?${string}`;
}
