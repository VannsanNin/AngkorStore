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
          <div className="relative aspect-square overflow-hidden rounded-2xl border border-zinc-200 bg-white">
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
              <span className="flex h-full items-center justify-center text-zinc-400">
                {name}
              </span>
            )}
            {compareAt && compareAt > price ? (
              <span className="absolute top-3 left-3 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">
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
                  className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-white ${
                    index === activeImage
                      ? "border-emerald-600"
                      : "border-zinc-200"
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
              className="text-xs font-semibold tracking-wide text-emerald-700 uppercase hover:underline"
            >
              {product.brand.name}
            </Link>
          ) : null}

          <h1 className="mt-1 text-2xl leading-tight font-black tracking-tight text-zinc-900 sm:text-3xl">
            {name}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Stars
              rating={product.rating ?? 0}
              count={product.review_count ?? 0}
            />
            <span className="text-xs text-zinc-500">
              {t("product.sku")}: {variant?.sku ?? "—"}
            </span>
          </div>

          <div className="mt-4 rounded-xl bg-white p-4 ring-1 ring-zinc-200">
            <Price amount={price} compareAt={compareAt} className="text-2xl" />
            <p className="mt-1 text-xs text-zinc-500">
              {money(price)} · {product.currency}
            </p>
            <p
              className={`mt-3 text-sm font-medium ${available ? (stock <= 5 ? "text-amber-600" : "text-emerald-700") : "text-red-600"}`}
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
              <legend className="text-sm font-semibold text-zinc-800">
                {t("product.variant")}
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {variants.map((item) => {
                  const selected = item.id === variant?.id;
                  const label =
                    item.name ??
                    Object.values(item.option_values ?? {}).join(" / ") ??
                    item.sku;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setVariantId(item.id);
                        setQuantity(1);
                      }}
                      aria-pressed={selected}
                      disabled={(item.stock ?? 0) <= 0}
                      className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                        selected
                          ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                          : "border-zinc-300 bg-white text-zinc-700 hover:border-emerald-400"
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <label
              htmlFor="quantity"
              className="text-sm font-medium text-zinc-700"
            >
              {t("product.quantity")}
            </label>
            <div className="flex items-center rounded-lg border border-zinc-300 bg-white">
              <button
                type="button"
                className="px-3 py-2 text-lg text-zinc-600 hover:text-emerald-700"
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
                className="px-3 py-2 text-lg text-zinc-600 hover:text-emerald-700"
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
              🛒 {t("product.add_to_cart")}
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
              className={`${buttonSecondary} ${saved ? "text-red-600" : ""}`}
            >
              {saved ? "♥" : "♡"} {t("nav.wishlist")}
            </button>
          </div>

          <dl className="mt-6 grid gap-2 rounded-xl bg-stone-50 p-4 text-sm ring-1 ring-zinc-200">
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">{t("product.category")}</dt>
              <dd className="font-medium text-zinc-800">
                {product.category ? (
                  <Link
                    href={`/products?category=${product.category.slug}`}
                    className="hover:text-emerald-700"
                  >
                    {localizedName(product.category, locale)}
                  </Link>
                ) : (
                  "—"
                )}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">{t("product.brand")}</dt>
              <dd className="font-medium text-zinc-800">
                {product.brand?.name ?? "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">{t("footer.shipping")}</dt>
              <dd className="font-medium text-zinc-800">
                {t("home.trust.delivery_text")}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">{t("checkout.payment")}</dt>
              <dd className="font-medium text-zinc-800">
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
            className="text-lg font-bold text-zinc-900"
          >
            {t("product.description")}
          </h2>
          <div className="prose prose-sm mt-3 max-w-none whitespace-pre-line text-zinc-700">
            {locale === "km" && product.description_km
              ? product.description_km
              : (product.description ??
                product.short_description ??
                product.name)}
          </div>
        </section>

        <section
          aria-labelledby="product-reviews"
          className="rounded-xl border border-zinc-200 bg-white p-5"
        >
          <div className="flex items-center justify-between">
            <h2
              id="product-reviews"
              className="text-lg font-bold text-zinc-900"
            >
              {t("product.reviews")}
            </h2>
            <Badge tone="amber">
              {product.rating ? product.rating.toFixed(1) : "—"} ★
            </Badge>
          </div>

          {data && data.reviews.length > 0 ? (
            <ul className="mt-4 space-y-4">
              {data.reviews.map((review) => (
                <li
                  key={review.id}
                  className="border-t border-zinc-100 pt-4 first:border-0 first:pt-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Stars rating={review.rating} compact />
                    <span className="text-xs text-zinc-400">
                      {formatDate(review.created_at, locale)}
                    </span>
                  </div>
                  {review.title ? (
                    <p className="mt-1 text-sm font-semibold text-zinc-900">
                      {review.title}
                    </p>
                  ) : null}
                  {review.body ? (
                    <p className="mt-1 text-sm text-zinc-600">{review.body}</p>
                  ) : null}
                  <p className="mt-1 text-xs text-zinc-500">
                    {review.user?.name ?? "Customer"}
                    {review.is_verified_purchase
                      ? ` · ${t("product.verified")}`
                      : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-zinc-500">
              {t("product.no_reviews")}
            </p>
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
    </div>
  );
}
