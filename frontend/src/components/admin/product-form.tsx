"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import {
  buttonPrimary,
  buttonSecondary,
  inputClass,
  labelClass,
} from "@/components/ui";
import { ApiError, apiRequest } from "@/lib/api";
import { uploadFile } from "@/lib/admin";
import { imageUrl } from "@/lib/images";
import { useApi } from "@/lib/use-api";
import type { Brand, Category, Product, ProductImage } from "@/types/store";

export interface VariantDraft {
  id?: number;
  sku: string;
  name: string;
  price: string;
  compare_at_price: string;
  stock: string;
  is_active: boolean;
}

export interface ProductDraft {
  name: string;
  name_km: string;
  slug: string;
  category_id: string;
  brand_id: string;
  short_description: string;
  short_description_km: string;
  description: string;
  description_km: string;
  status: string;
  is_featured: boolean;
  meta_title: string;
  meta_description: string;
  variants: VariantDraft[];
}

export const EMPTY_VARIANT: VariantDraft = {
  sku: "",
  name: "Default",
  price: "",
  compare_at_price: "",
  stock: "0",
  is_active: true,
};

export const EMPTY_PRODUCT: ProductDraft = {
  name: "",
  name_km: "",
  slug: "",
  category_id: "",
  brand_id: "",
  short_description: "",
  short_description_km: "",
  description: "",
  description_km: "",
  status: "draft",
  is_featured: false,
  meta_title: "",
  meta_description: "",
  variants: [{ ...EMPTY_VARIANT }],
};

export function draftFromProduct(product: Product): ProductDraft {
  return {
    name: product.name,
    name_km: product.name_km ?? "",
    slug: product.slug,
    category_id: product.category ? String(product.category.id) : "",
    brand_id: product.brand ? String(product.brand.id) : "",
    short_description: product.short_description ?? "",
    short_description_km: product.short_description_km ?? "",
    description: product.description ?? "",
    description_km: product.description_km ?? "",
    status: product.status,
    is_featured: product.is_featured,
    meta_title: product.meta_title ?? "",
    meta_description: product.meta_description ?? "",
    variants: (product.variants ?? []).map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      name: variant.name ?? "",
      price: String(variant.price),
      compare_at_price:
        variant.compare_at_price !== null
          ? String(variant.compare_at_price)
          : "",
      stock: String(variant.stock ?? 0),
      is_active: variant.is_active,
    })),
  };
}

export function ProductForm({
  productId = null,
  initial,
  images = [],
}: {
  productId?: number | null;
  initial: ProductDraft;
  images?: ProductImage[];
}) {
  const { token } = useAuth();
  const { push } = useToast();
  const router = useRouter();
  const { data: categories } = useApi<Category[]>("/categories");
  const { data: brands } = useApi<Brand[]>("/brands");
  const [draft, setDraft] = useState<ProductDraft>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [gallery, setGallery] = useState<ProductImage[]>(images);
  const [uploading, setUploading] = useState(false);

  function update<K extends keyof ProductDraft>(
    key: K,
    value: ProductDraft[K],
  ): void {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateVariant(
    index: number,
    key: keyof VariantDraft,
    value: string | boolean,
  ): void {
    setDraft((current) => ({
      ...current,
      variants: current.variants.map((variant, position) =>
        position === index ? { ...variant, [key]: value } : variant,
      ),
    }));
  }

  async function save(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setSaving(true);
    setErrors({});

    const payload = {
      name: draft.name.trim(),
      name_km: draft.name_km.trim() || null,
      slug: draft.slug.trim() || null,
      category_id: draft.category_id ? Number(draft.category_id) : null,
      brand_id: draft.brand_id ? Number(draft.brand_id) : null,
      short_description: draft.short_description.trim() || null,
      short_description_km: draft.short_description_km.trim() || null,
      description: draft.description.trim() || null,
      description_km: draft.description_km.trim() || null,
      status: draft.status,
      is_featured: draft.is_featured,
      meta_title: draft.meta_title.trim() || null,
      meta_description: draft.meta_description.trim() || null,
      variants: draft.variants.map((variant) => ({
        id: variant.id,
        sku: variant.sku.trim(),
        name: variant.name.trim() || null,
        price: Number(variant.price),
        compare_at_price:
          variant.compare_at_price === ""
            ? null
            : Number(variant.compare_at_price),
        stock: Number(variant.stock || 0),
        is_active: variant.is_active,
      })),
    };

    try {
      if (productId === null) {
        const response = await apiRequest<Product>("/admin/products", {
          method: "POST",
          token,
          body: payload,
        });
        push("Product created");
        router.push(`/admin/products/${response.data.id}`);
      } else {
        await apiRequest(`/admin/products/${productId}`, {
          method: "PUT",
          token,
          body: payload,
        });
        push("Product saved");
        router.refresh();
      }
    } catch (caught) {
      if (caught instanceof ApiError) {
        const mapped: Record<string, string> = {};

        for (const [field, messages] of Object.entries(caught.fieldErrors)) {
          mapped[field] = messages[0] ?? "Invalid value";
        }

        setErrors(mapped);
      }

      push(
        caught instanceof Error ? caught.message : "Could not save product",
        "error",
      );
    } finally {
      setSaving(false);
    }
  }

  async function upload(
    event: React.ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const file = event.target.files?.[0];

    if (!file || productId === null) {
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("image", file);
    formData.append("alt", draft.name);

    try {
      const response = await uploadFile<{ id: number; path: string }>(
        `/admin/products/${productId}/images`,
        formData,
        token,
      );
      setGallery((current) => [
        ...current,
        {
          id: response.data.id,
          path: response.data.path,
          alt: draft.name,
          position: current.length,
        },
      ]);
      push("Image uploaded");
    } catch (caught) {
      push(caught instanceof Error ? caught.message : "Upload failed", "error");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function deleteImage(id: number): Promise<void> {
    try {
      await apiRequest(`/admin/images/${id}`, { method: "DELETE", token });
      setGallery((current) => current.filter((image) => image.id !== id));
      push("Image removed");
    } catch (caught) {
      push(
        caught instanceof Error ? caught.message : "Could not remove image",
        "error",
      );
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={save} className="space-y-5">
        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-zinc-900">Product details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className={labelClass}>
                Name *
              </label>
              <input
                id="name"
                value={draft.name}
                onChange={(event) => update("name", event.target.value)}
                className={`${inputClass} mt-1`}
                required
              />
              {errors.name ? (
                <p className="mt-1 text-xs text-red-600">{errors.name}</p>
              ) : null}
            </div>
            <div>
              <label htmlFor="name_km" className={labelClass}>
                Name (Khmer)
              </label>
              <input
                id="name_km"
                value={draft.name_km}
                onChange={(event) => update("name_km", event.target.value)}
                className={`${inputClass} mt-1`}
              />
            </div>
            <div>
              <label htmlFor="slug" className={labelClass}>
                Slug
              </label>
              <input
                id="slug"
                value={draft.slug}
                onChange={(event) => update("slug", event.target.value)}
                className={`${inputClass} mt-1`}
                placeholder="auto-generated"
              />
              {errors.slug ? (
                <p className="mt-1 text-xs text-red-600">{errors.slug}</p>
              ) : null}
            </div>
            <div>
              <label htmlFor="status" className={labelClass}>
                Status
              </label>
              <select
                id="status"
                value={draft.status}
                onChange={(event) => update("status", event.target.value)}
                className={`${inputClass} mt-1`}
              >
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label htmlFor="category_id" className={labelClass}>
                Category
              </label>
              <select
                id="category_id"
                value={draft.category_id}
                onChange={(event) => update("category_id", event.target.value)}
                className={`${inputClass} mt-1`}
              >
                <option value="">—</option>
                {(categories ?? []).map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="brand_id" className={labelClass}>
                Brand
              </label>
              <select
                id="brand_id"
                value={draft.brand_id}
                onChange={(event) => update("brand_id", event.target.value)}
                className={`${inputClass} mt-1`}
              >
                <option value="">—</option>
                {(brands ?? []).map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="short_description" className={labelClass}>
                Short description
              </label>
              <textarea
                id="short_description"
                rows={2}
                value={draft.short_description}
                onChange={(event) =>
                  update("short_description", event.target.value)
                }
                className={`${inputClass} mt-1`}
                maxLength={500}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="description" className={labelClass}>
                Description
              </label>
              <textarea
                id="description"
                rows={6}
                value={draft.description}
                onChange={(event) => update("description", event.target.value)}
                className={`${inputClass} mt-1`}
              />
            </div>
            <div>
              <label htmlFor="meta_title" className={labelClass}>
                Meta title
              </label>
              <input
                id="meta_title"
                value={draft.meta_title}
                onChange={(event) => update("meta_title", event.target.value)}
                className={`${inputClass} mt-1`}
                maxLength={190}
              />
            </div>
            <div>
              <label htmlFor="meta_description" className={labelClass}>
                Meta description
              </label>
              <input
                id="meta_description"
                value={draft.meta_description}
                onChange={(event) =>
                  update("meta_description", event.target.value)
                }
                className={`${inputClass} mt-1`}
                maxLength={300}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={draft.is_featured}
                onChange={(event) =>
                  update("is_featured", event.target.checked)
                }
                className="h-4 w-4 rounded border-zinc-300 text-emerald-700"
              />
              Featured product
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-zinc-900">Variants</h2>
            <button
              type="button"
              onClick={() =>
                update("variants", [
                  ...draft.variants,
                  { ...EMPTY_VARIANT, sku: "" },
                ])
              }
              className={buttonSecondary}
            >
              + Add variant
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {draft.variants.map((variant, index) => (
              <div
                key={index}
                className="rounded-lg border border-zinc-200 p-3"
              >
                <div className="grid gap-3 sm:grid-cols-6">
                  <div className="sm:col-span-2">
                    <label htmlFor={`sku-${index}`} className={labelClass}>
                      SKU *
                    </label>
                    <input
                      id={`sku-${index}`}
                      value={variant.sku}
                      onChange={(event) =>
                        updateVariant(index, "sku", event.target.value)
                      }
                      className={`${inputClass} mt-1`}
                      required
                    />
                    {errors[`variants.${index}.sku`] ? (
                      <p className="mt-1 text-xs text-red-600">
                        {errors[`variants.${index}.sku`]}
                      </p>
                    ) : null}
                  </div>
                  <div>
                    <label
                      htmlFor={`variant-name-${index}`}
                      className={labelClass}
                    >
                      Name
                    </label>
                    <input
                      id={`variant-name-${index}`}
                      value={variant.name}
                      onChange={(event) =>
                        updateVariant(index, "name", event.target.value)
                      }
                      className={`${inputClass} mt-1`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`price-${index}`} className={labelClass}>
                      Price *
                    </label>
                    <input
                      id={`price-${index}`}
                      type="number"
                      step="0.01"
                      min="0"
                      value={variant.price}
                      onChange={(event) =>
                        updateVariant(index, "price", event.target.value)
                      }
                      className={`${inputClass} mt-1`}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor={`compare-${index}`} className={labelClass}>
                      Compare at
                    </label>
                    <input
                      id={`compare-${index}`}
                      type="number"
                      step="0.01"
                      min="0"
                      value={variant.compare_at_price}
                      onChange={(event) =>
                        updateVariant(
                          index,
                          "compare_at_price",
                          event.target.value,
                        )
                      }
                      className={`${inputClass} mt-1`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`stock-${index}`} className={labelClass}>
                      Stock
                    </label>
                    <input
                      id={`stock-${index}`}
                      type="number"
                      min="0"
                      value={variant.stock}
                      onChange={(event) =>
                        updateVariant(index, "stock", event.target.value)
                      }
                      className={`${inputClass} mt-1`}
                    />
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs text-zinc-600">
                    <input
                      type="checkbox"
                      checked={variant.is_active}
                      onChange={(event) =>
                        updateVariant(index, "is_active", event.target.checked)
                      }
                      className="h-4 w-4 rounded border-zinc-300 text-emerald-700"
                    />
                    Active
                  </label>
                  {draft.variants.length > 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        update(
                          "variants",
                          draft.variants.filter(
                            (_, position) => position !== index,
                          ),
                        )
                      }
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="flex gap-2">
          <button type="submit" disabled={saving} className={buttonPrimary}>
            {saving
              ? "Saving…"
              : productId === null
                ? "Create product"
                : "Save changes"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/admin/products")}
            className={buttonSecondary}
          >
            Cancel
          </button>
        </div>
      </form>

      {productId !== null ? (
        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-zinc-900">Images</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {gallery.map((image) => (
              <div
                key={image.id}
                className="relative h-24 w-24 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50"
              >
                <Image
                  src={imageUrl(image.path) ?? ""}
                  alt={image.alt ?? draft.name}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
                <button
                  type="button"
                  onClick={() => deleteImage(image.id)}
                  className="absolute top-1 right-1 grid h-6 w-6 place-items-center rounded-full bg-red-600 text-xs text-white"
                  aria-label="Delete image"
                >
                  ✕
                </button>
              </div>
            ))}
            {gallery.length === 0 ? (
              <p className="text-sm text-zinc-500">No images yet.</p>
            ) : null}
          </div>

          <label className={`${buttonSecondary} mt-3 cursor-pointer`}>
            {uploading ? "Uploading…" : "Upload image"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={upload}
              disabled={uploading}
              className="sr-only"
            />
          </label>
        </section>
      ) : null}
    </div>
  );
}
