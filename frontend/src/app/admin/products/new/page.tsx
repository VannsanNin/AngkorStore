"use client";

import Link from "next/link";
import { EMPTY_PRODUCT, ProductForm } from "@/components/admin/product-form";

export default function AdminNewProductPage() {
  return (
    <div className="space-y-4">
      <div>
        <Link
          href="/admin/products"
          className="text-sm font-medium text-emerald-700 hover:underline"
        >
          ← Products
        </Link>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-zinc-900">
          New product
        </h1>
      </div>

      <ProductForm initial={EMPTY_PRODUCT} />
    </div>
  );
}
