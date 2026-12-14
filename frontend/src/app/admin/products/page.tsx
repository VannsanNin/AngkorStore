"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import {
  buttonPrimary,
  buttonSecondary,
  EmptyState,
  ErrorState,
  inputClass,
  Pagination,
  PageLoading,
  statusTone,
  Badge,
} from "@/components/ui";
import { downloadFile, uploadFile } from "@/lib/admin";
import { ApiError, apiRequest } from "@/lib/api";
import { imageUrl } from "@/lib/images";
import { useApi } from "@/lib/use-api";
import type { Product } from "@/types/store";

export default function AdminProductsPage() {
  const { token } = useAuth();
  const { push } = useToast();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);

  const params = new URLSearchParams({ per_page: "20", page: String(page) });

  if (query.trim() !== "") params.set("q", query.trim());
  if (status !== "") params.set("status", status);

  const { data, meta, loading, error, reload } = useApi<Product[]>(
    `/admin/products?${params.toString()}`,
  );
  const pagination = meta?.pagination;

  async function remove(product: Product): Promise<void> {
    if (!window.confirm(`Delete “${product.name}”? This cannot be undone.`)) {
      return;
    }

    try {
      await apiRequest(`/admin/products/${product.id}`, {
        method: "DELETE",
        token,
      });
      push("Product deleted");
      reload();
    } catch (caught) {
      push(
        caught instanceof Error ? caught.message : "Could not delete product",
        "error",
      );
    }
  }

  async function exportCsv(): Promise<void> {
    setBusy(true);

    try {
      await downloadFile("/admin/products/export", "products.csv", token);
    } catch (caught) {
      push(caught instanceof Error ? caught.message : "Export failed", "error");
    } finally {
      setBusy(false);
    }
  }

  async function importCsv(file: File): Promise<void> {
    setBusy(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await uploadFile<{ created: number; updated: number }>(
        "/admin/products/import",
        formData,
        token,
      );
      push(
        `Imported: ${response.data.created} created, ${response.data.updated} updated`,
      );
      reload();
    } catch (caught) {
      const message =
        caught instanceof ApiError ? caught.message : "Import failed";
      push(message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-zinc-900">
            Products
          </h1>
          <p className="text-sm text-zinc-600">
            {pagination?.total ?? data?.length ?? 0} products
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportCsv}
            disabled={busy}
            className={buttonSecondary}
          >
            Export CSV
          </button>
          <label className={`${buttonSecondary} cursor-pointer`}>
            Import CSV
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              disabled={busy}
              onChange={(event) => {
                const file = event.target.files?.[0];

                if (file) {
                  importCsv(file);
                }

                event.target.value = "";
              }}
            />
          </label>
          <Link href="/admin/products/new" className={buttonPrimary}>
            + New product
          </Link>
        </div>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          reload();
        }}
        className="flex flex-wrap gap-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm"
      >
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name…"
          aria-label="Search products"
          className={`${inputClass} max-w-xs`}
        />
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="Status"
          className={`${inputClass} w-auto`}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
        <button type="submit" className={buttonSecondary}>
          Search
        </button>
      </form>

      {error ? <ErrorState message={error} onRetry={reload} /> : null}
      {loading && !data ? <PageLoading /> : null}
      {!loading && data && data.length === 0 ? (
        <EmptyState
          title="No products found"
          hint="Adjust the filters or create a product."
        />
      ) : null}

      {data && data.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs tracking-wide text-zinc-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Product
                  </th>
                  <th scope="col" className="px-4 py-3">
                    SKU
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Price
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Stock
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {data.map((product) => (
                  <tr key={product.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-zinc-100">
                          {product.image ? (
                            <Image
                              src={imageUrl(product.image) ?? ""}
                              alt=""
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          ) : null}
                        </span>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${product.id}`}
                            className="line-clamp-1 font-semibold text-zinc-900 hover:text-emerald-700"
                          >
                            {product.name}
                          </Link>
                          <p className="text-xs text-zinc-500">
                            {product.category?.name ?? "—"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">
                      {product.variants?.[0]?.sku ?? "—"}
                    </td>
                    <td className="px-4 py-3">${product.price.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          product.stock <= 5
                            ? "font-semibold text-amber-700"
                            : ""
                        }
                      >
                        {product.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone(product.status)}>
                        {product.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-3">
                        <Link
                          href={`/admin/products/${product.id}`}
                          className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          Edit
                        </Link>
                        <Link
                          href={`/products/${product.slug}`}
                          className="text-xs font-semibold text-zinc-500 hover:underline"
                        >
                          View
                        </Link>
                        <button
                          type="button"
                          onClick={() => remove(product)}
                          className="text-xs font-semibold text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {pagination ? (
        <Pagination
          page={page}
          lastPage={pagination.last_page}
          onChange={setPage}
          label={(current, last) => `Page ${current} of ${last}`}
        />
      ) : null}
    </div>
  );
}
