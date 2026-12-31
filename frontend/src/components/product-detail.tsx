"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useCart } from "@/components/cart-provider";
import { useLocale } from "@/components/locale-provider";
import { useToast } from "@/components/toast-provider";
import { useWishlist } from "@/components/wishlist-provider";
import {
  Badge,
  Breadcrumbs,
  buttonPrimary,
  buttonSecondary,
  ErrorState,
  PageLoading,
  Price,
  ProductGrid,
  SectionHeader,
  Stars,
} from "@/components/ui";
import { formatDate } from "@/lib/format";
import { localizedName } from "@/lib/i18n";
import { imageUrl } from "@/lib/images";
import { useApi } from "@/lib/use-api";
import type { Product, Review } from "@/types/store";

interface ProductPayload {
  product: Product;
  reviews: Review[];
  related: Product[];
}

export function ProductDetail({ slug }: { slug: string }) {
  const { t, locale, money } = useLocale();
  const { user } = useAuth();
  const { addItem, mutating } = useCart();
  const { ids, toggle } = useWishlist();
  const { push } = useToast();
  const router = useRouter();
  const { data, loading, error, reload } = useApi<ProductPayload>(
    `/products/${slug}`,
  );

  const [variantId, setVariantId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);

  const product = data?.product ?? null;
  const variants = useMemo(
    () => (product?.variants ?? []).filter((variant) => variant.is_active),
    [product],
  );
  const variant =
    variants.find((item) => item.id === variantId) ??
    variants.find((item) => (item.stock ?? 0) > 0) ??
    variants[0] ??
    null;
  const images = product?.images ?? [];
  const mainImage = images[activeImage] ?? images[0] ?? null;
  const saved = product ? ids.has(product.id) : false;

  if (loading && !product) {
    return <PageLoading label={t("common.loading")} />;
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorState
          message={error ?? t("common.error")}
          onRetry={reload}
          retryLabel={t("common.retry")}
        />
      </div>
    );
  }

  const price = variant?.price ?? product.price;
  const compareAt = variant?.compare_at_price ?? product.compare_at_price;
  const stock = variant?.stock ?? product.stock;
  const available = stock > 0;
  const name = localizedName(product, locale);
  const productId = product.id;
  const productSlug = product.slug;

  async function handleAdd(goToCheckout = false): Promise<void> {
    if (variant === null) {
      return;
    }

    try {
      await addItem(variant.id, quantity);
      push(t("product.added"));

      if (goToCheckout) {
        router.push("/checkout");
      }
    } catch (caught) {
      push(
        caught instanceof Error ? caught.message : t("common.error"),
        "error",
      );
    }
  }

  async function handleWishlist(): Promise<void> {
    if (!user) {
      router.push(`/login?next=/products/${productSlug}`);

      return;
    }

    try {
      const inWishlist = await toggle(productId);
      push(inWishlist ? t("nav.wishlist") : t("wishlist.remove"), "info");
    } catch {
      push(t("common.error"), "error");
    }
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description:
      product.short_description ?? product.meta_description ?? undefined,
    sku: variant?.sku ?? undefined,
    image: images.map((image) => imageUrl(image.path)).filter(Boolean),
    brand: product.brand
      ? { "@type": "Brand", name: product.brand.name }
      : undefined,
    aggregateRating:
      product.review_count && product.review_count > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: product.rating ?? 0,
            reviewCount: product.review_count,
          }
        : undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "USD",
      price: price.toFixed(2),
      availability: available
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `/products/${product.slug}`,
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Breadcrumbs
        items={[
          { label: t("nav.home"), href: "/" },
          { label: t("products.title"), href: "/products" },
          ...(product.category
            ? [
                {
                  label: localizedName(product.category, locale),
                  href: `/products?category=${product.category.slug}`,
                },
              ]
            : []),
          { label: name },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-border bg-surface">
            {mainImage ? (
              <Image
                src={imageUrl(mainImage.path) ?? ""}
                alt={mainImage.alt ?? name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-contain p-4"
              />
            ) : (
              <span className="text-muted flex h-full items-center justify-center">
                {name}
              </span>
            )}
            {compareAt && compareAt > price ? (
              <span className="absolute top-3 left-3 rounded-full bg-error px-3 py-1 text-xs font-bold text-surface">
                -{Math.round(((compareAt - price) / compareAt) * 100)}%
              </span>
            ) : null}
          </div>

          {images.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {images.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  aria-label={`View image ${index + 1}`}
                  aria-pressed={index === activeImage}
                  className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-surface ${
                    index === activeImage ? "border-accent" : "border-border"
                  }`}
                >
                  <Image
                    src={imageUrl(image.path) ?? ""}
                    alt={image.alt ?? name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div>
          {product.brand ? (
            <Link
              href={`/products?brand=${product.brand.slug}`}
              className="text-xs font-semibold tracking-wide text-accent uppercase hover:underline"
            >
              {product.brand.name}
            </Link>
          ) : null}

          <h1 className="mt-1 text-2xl leading-tight font-black tracking-tight text-primary sm:text-3xl">
            {name}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Stars
              rating={product.rating ?? 0}
              count={product.review_count ?? 0}
            />
            <span className="text-muted text-xs">
              {t("product.sku")}: {variant?.sku ?? "—"}
            </span>
          </div>

          <div className="mt-4 rounded-xl bg-surface p-4 ring-1 ring-border">
            <Price amount={price} compareAt={compareAt} className="text-2xl" />
            <p className="text-muted mt-1 text-xs">
              {money(price)} · {product.currency}
            </p>
            <p
              className={`mt-3 text-sm font-medium ${available ? (stock <= 5 ? "text-accent" : "text-accent") : "text-error"}`}
            >
              {available
                ? stock <= 5
                  ? t("product.low_stock", { count: stock })
                  : t("product.in_stock")
                : t("product.out_of_stock")}
            </p>
          </div>

          {variants.length > 1 ? (
            <fieldset className="mt-5">
              <legend className="text-sm font-semibold text-primary">
                {t("product.variant")}
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {variants.map((item) => {
                  const selected = item.id === variant?.id;
                  const optionValues = item.option_values ?? {};
                  const color = optionValues.color ?? null;
                  const size = optionValues.size ?? null;

                  return (
                    <div
                      key={item.id}
                      className="group flex items-center gap-2"
                    >
                      {/* Color swatch */}
                      {color ? (
                        <button
                          type="button"
                          onClick={() => {
                            setVariantId(item.id);
                            setQuantity(1);
                          }}
                          disabled={(item.stock ?? 0) <= 0}
                          className={
                            selected &&
                            color === (variant?.option_values?.color ?? "")
                              ? "h-6 w-6 rounded-full border-surface bg-accent"
                              : "h-6 w-6 flex-shrink-0 rounded-full border-border"
                          }
                          aria-pressed={selected}
                        >
                          <span
                            className={
                              selected
                                ? "h-3 w-3 rounded-full opacity-100"
                                : "h-3 w-3 rounded-full opacity-50"
                            }
                            style={{ backgroundColor: color }}
                          />
                        </button>
                      ) : null}

                      {/* Size selector */}
                      {size ? (
                        <button
                          type="button"
                          onClick={() => {
                            setVariantId(item.id);
                            setQuantity(1);
                          }}
                          disabled={(item.stock ?? 0) <= 0}
                          className={`rounded-lg px-3 py-1 text-sm font-medium transition ${selected ? "bg-accent/10 text-accent" : "bg-surface text-primary hover:bg-accent"} disabled:cursor-not-allowed disabled:opacity-60`}
                        >
                          {size}
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </fieldset>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <label
              htmlFor="quantity"
              className="text-sm font-medium text-primary"
            >
              {t("product.quantity")}
            </label>
            <div className="flex items-center rounded-lg border border-zinc-300 bg-white">
              <button
                type="button"
                className="text-muted px-3 py-2 text-lg hover:text-accent"
                onClick={() =>
                  setQuantity((current) => Math.max(1, current - 1))
                }
                aria-label="Decrease quantity"
              >
                −
              </button>
              <input
                id="quantity"
                type="number"
                min={1}
                max={Math.max(1, stock)}
                value={quantity}
                onChange={(event) =>
                  setQuantity(
                    Math.max(
                      1,
                      Math.min(stock || 1, Number(event.target.value) || 1),
                    ),
                  )
                }
                className="w-14 border-0 bg-transparent py-2 text-center text-sm outline-none"
              />
              <button
                type="button"
                className="text-muted px-3 py-2 text-lg hover:text-accent"
                onClick={() =>
                  setQuantity((current) => Math.min(stock || 1, current + 1))
                }
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleAdd(false)}
              disabled={!available || mutating}
              className={`${buttonPrimary} flex-1 sm:flex-none`}
            >
              <svg
                className="mr-2 h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M22 2L11 13M2 7l10 5 10-5-10-5z" />
              </svg>
              {t("product.add_to_cart")}
            </button>
            <button
              type="button"
              onClick={() => handleAdd(true)}
              disabled={!available || mutating}
              className={`${buttonSecondary} flex-1 sm:flex-none`}
            >
              {t("product.buy_now")}
            </button>
            <button
              type="button"
              onClick={handleWishlist}
              aria-pressed={saved}
              aria-label={t("nav.wishlist")}
              className={`${buttonSecondary} ${saved ? "text-error" : ""}`}
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.78 7-8 7A9.933 9.933 0 0 1 2 8.5C2 5.42 4.42 2 7.5 2 9.84 2 11.33 3.09 12 5.35z" />
                <path d="M12 4.5c1.38 0 2.62.97 3.57 2.43C17.43 7.07 20 9.46 20 12.5 20 15.53 17.58 14.5 12 18S9 15.53 9 12.5S6.57 7.07 7.93 4.5z" />
              </svg>
              {saved ? "♥" : "♡"} {t("nav.wishlist")}
            </button>
          </div>

          <dl className="mt-6 grid gap-2 rounded-xl bg-background p-4 text-sm ring-1 ring-border">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">{t("product.category")}</dt>
              <dd className="font-medium text-primary">
                {product.category ? (
                  <Link
                    href={`/products?category=${product.category.slug}`}
                    className="hover:text-accent-hover"
                  >
                    {localizedName(product.category, locale)}
                  </Link>
                ) : (
                  "—"
                )}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">{t("product.brand")}</dt>
              <dd className="font-medium text-primary">
                {product.brand?.name ?? "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">{t("footer.shipping")}</dt>
              <dd className="font-medium text-primary">
                {t("home.trust.delivery_text")}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">{t("checkout.payment")}</dt>
              <dd className="font-medium text-primary">
                COD · KHQR · ABA · Wing
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_360px]">
        <section aria-labelledby="product-description">
          <h2
            id="product-description"
            className="text-lg font-bold text-primary"
          >
            {t("product.description")}
          </h2>
          <div className="prose prose-sm text-muted mt-3 max-w-none whitespace-pre-line">
            {locale === "km" && product.description_km
              ? product.description_km
              : (product.description ??
                product.short_description ??
                product.name)}
          </div>
        </section>

        <section
          aria-labelledby="product-reviews"
          className="rounded-xl border border-border bg-surface p-5"
        >
          <div className="flex items-center justify-between">
            <h2 id="product-reviews" className="text-lg font-bold text-primary">
              {t("product.reviews")}
            </h2>
            <Badge tone="accent">
              {product.rating ? product.rating.toFixed(1) : "—"} ★
            </Badge>
          </div>

          {data && data.reviews.length > 0 ? (
            <ul className="mt-4 space-y-4">
              {data.reviews.map((review) => (
                <li
                  key={review.id}
                  className="border-t border-border pt-4 first:border-0 first:pt-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Stars rating={review.rating} compact />
                    <span className="text-muted text-xs">
                      {formatDate(review.created_at, locale)}
                    </span>
                  </div>
                  {review.title ? (
                    <p className="mt-1 text-sm font-semibold text-primary">
                      {review.title}
                    </p>
                  ) : null}
                  {review.body ? (
                    <p className="text-muted mt-1 text-sm">{review.body}</p>
                  ) : null}
                  <p className="text-muted mt-1 text-xs">
                    {review.user?.name ?? "Customer"}
                    {review.is_verified_purchase
                      ? ` · ${t("product.verified")}`
                      : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted mt-4 text-sm">{t("product.no_reviews")}</p>
          )}
        </section>
      </div>

      {data && data.related.length > 0 ? (
        <section className="mt-12">
          <SectionHeader
            title={t("product.related")}
            href="/products"
            linkLabel={t("home.view_all")}
          />
          <ProductGrid products={data.related.slice(0, 4)} />
        </section>
      ) : null}
      <footer className="mt-8 sm:mt-0 sm:hidden">
        <div className="sticky bottom-0 border-t border-border bg-surface p-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleAdd(false)}
              disabled={!available || mutating}
              className={`${buttonPrimary} flex-1`}
            >
              {t("product.add_to_cart")}
            </button>
            <span className="font-medium text-accent">{quantity}×</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
