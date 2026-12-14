"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart-provider";
import { useLocale } from "@/components/locale-provider";
import { useToast } from "@/components/toast-provider";
import { useWishlist } from "@/components/wishlist-provider";
import {
  buttonPrimary,
  buttonSecondary,
  EmptyState,
  PageLoading,
  ProductGrid,
} from "@/components/ui";
import { useAuth } from "@/components/auth-provider";

export default function WishlistPage() {
  const { t } = useLocale();
  const { user, ready } = useAuth();
  const { entries, loading, remove } = useWishlist();
  const { addItem } = useCart();
  const { push } = useToast();
  const router = useRouter();

  if (!ready) {
    return <PageLoading label={t("common.loading")} />;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState title={t("wishlist.empty")} hint={t("checkout.login_hint")}>
          <div className="flex gap-2">
            <Link href="/login?next=/wishlist" className={buttonPrimary}>
              {t("nav.login")}
            </Link>
            <Link href="/register" className={buttonSecondary}>
              {t("nav.register")}
            </Link>
          </div>
        </EmptyState>
      </div>
    );
  }

  if (loading && entries.length === 0) {
    return <PageLoading label={t("common.loading")} />;
  }

  const products = entries
    .map((entry) => entry.product)
    .filter((product) => product !== null);

  if (products.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="mb-6 text-2xl font-black tracking-tight text-zinc-900">
          {t("wishlist.title")}
        </h1>
        <EmptyState title={t("wishlist.empty")} hint={t("wishlist.empty_hint")}>
          <Link href="/products" className={buttonPrimary}>
            {t("cart.continue")}
          </Link>
        </EmptyState>
      </div>
    );
  }

  async function moveToCart(productId: number): Promise<void> {
    const entry = entries.find((item) => item.product?.id === productId);
    const variant =
      entry?.product?.variants?.find(
        (item) => item.is_active && (item.stock ?? 0) > 0,
      ) ??
      entry?.product?.variants?.find((item) => item.is_active) ??
      null;

    if (!variant) {
      push(t("product.out_of_stock"), "error");

      return;
    }

    try {
      await addItem(variant.id, 1);
      await remove(productId);
      push(t("product.added"));
      router.push("/cart");
    } catch (caught) {
      push(
        caught instanceof Error ? caught.message : t("common.error"),
        "error",
      );
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="text-2xl font-black tracking-tight text-zinc-900 sm:text-3xl">
        {t("wishlist.title")}
      </h1>
      <p className="mt-1 text-sm text-zinc-600">{products.length}</p>

      <div className="mt-6">
        <ProductGrid products={products} />
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {entries.map((entry) =>
          entry.product ? (
            <button
              key={entry.id}
              type="button"
              onClick={() => moveToCart(entry.product!.id)}
              className={buttonSecondary}
            >
              {entry.product.name}: {t("wishlist.move")}
            </button>
          ) : null,
        )}
      </div>
    </div>
  );
}
