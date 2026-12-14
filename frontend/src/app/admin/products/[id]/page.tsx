"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ProductForm, draftFromProduct } from "@/components/admin/product-form";
import { ErrorState, PageLoading } from "@/components/ui";
import { useApi } from "@/lib/use-api";
import type { Product } from "@/types/store";

export default function AdminEditProductPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const {
    data: product,
    loading,
    error,
    reload,
  } = useApi<Product>(Number.isFinite(id) ? `/admin/products/${id}` : null);

  if (loading && !product) {
    return <PageLoading />;
  }

  if (error || !product) {
    return (
      <ErrorState message={error ?? "Product not found."} onRetry={reload} />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link
            href="/admin/products"
            className="text-sm font-medium text-emerald-700 hover:underline"
          >
            ← Products
          </Link>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-zinc-900">
            {product.name}
          </h1>
        </div>
        <Link
          href={`/products/${product.slug}`}
          className="text-sm font-semibold text-zinc-600 hover:text-emerald-700"
        >
          View in store →
        </Link>
      </div>

      <ProductForm
        key={product.id}
        productId={product.id}
        initial={draftFromProduct(product)}
        images={product.images}
      />
    </div>
  );
}
