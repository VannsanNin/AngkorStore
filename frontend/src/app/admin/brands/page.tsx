"use client";

import Image from "next/image";
import { useState } from "react";
import {
  AdminField,
  AdminPageHeader,
  AdminPanel,
} from "@/components/admin/admin-ui";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import {
  Badge,
  buttonPrimary,
  buttonSecondary,
  ErrorState,
  inputClass,
  PageLoading,
} from "@/components/ui";
import { uploadFile } from "@/lib/admin";
import { ApiError, apiRequest } from "@/lib/api";
import { imageUrl } from "@/lib/images";
import { useApi } from "@/lib/use-api";
import type { Brand } from "@/types/store";

interface Draft {
  id: number | null;
  name: string;
  slug: string;
  is_active: boolean;
  logo: File | null;
}

const EMPTY: Draft = {
  id: null,
  name: "",
  slug: "",
  is_active: true,
  logo: null,
};

export default function AdminBrandsPage() {
  const { token } = useAuth();
  const { push } = useToast();
  const { data, loading, error, reload } = useApi<Brand[]>("/admin/brands");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function edit(brand: Brand): void {
    setErrors({});
    setDraft({
      id: brand.id,
      name: brand.name,
      slug: brand.slug,
      is_active: brand.is_active,
      logo: null,
    });
  }

  async function save(event: React.FormEvent): Promise<void> {
    event.preventDefault();

    if (!draft) {
      return;
    }

    if (draft.name.trim() === "") {
      setErrors({ name: "Name is required." });

      return;
    }

    setSaving(true);
    setErrors({});

    const formData = new FormData();
    formData.append("name", draft.name.trim());
    formData.append("slug", draft.slug.trim());
    formData.append("is_active", draft.is_active ? "1" : "0");

    if (draft.logo) {
      formData.append("logo", draft.logo);
    }

    if (draft.id !== null) {
      formData.append("_method", "PUT");
    }

    try {
      await uploadFile(
        draft.id === null ? "/admin/brands" : `/admin/brands/${draft.id}`,
        formData,
        token,
        "POST",
      );
      push("Brand saved");
      setDraft(null);
      reload();
    } catch (caught) {
      if (caught instanceof ApiError) {
        const mapped: Record<string, string> = {};

        for (const [field, messages] of Object.entries(caught.fieldErrors)) {
          mapped[field] = messages[0] ?? "Invalid value";
        }

        setErrors(mapped);
      }

      push(
        caught instanceof Error ? caught.message : "Could not save brand",
        "error",
      );
    } finally {
      setSaving(false);
    }
  }

  async function remove(brand: Brand): Promise<void> {
    if (!window.confirm(`Delete “${brand.name}”?`)) {
      return;
    }

    try {
      await apiRequest(`/admin/brands/${brand.id}`, {
        method: "DELETE",
        token,
      });
      push("Brand deleted");
      reload();
    } catch (caught) {
      push(
        caught instanceof Error ? caught.message : "Could not delete brand",
        "error",
      );
    }
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Brands"
        description={`${data?.length ?? 0} brands`}
        actions={
          <button
            type="button"
            onClick={() => {
              setErrors({});
              setDraft({ ...EMPTY });
            }}
            className={buttonPrimary}
          >
            + New brand
          </button>
        }
      />

      {error ? <ErrorState message={error} onRetry={reload} /> : null}
      {loading && !data ? <PageLoading /> : null}

      {draft ? (
        <AdminPanel title={draft.id === null ? "New brand" : "Edit brand"}>
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <AdminField
              label="Name"
              htmlFor="brand-name"
              required
              error={errors.name}
            >
              <input
                id="brand-name"
                value={draft.name}
                onChange={(event) =>
                  setDraft({ ...draft, name: event.target.value })
                }
                className={inputClass}
                required
              />
            </AdminField>
            <AdminField
              label="Slug"
              htmlFor="brand-slug"
              hint="auto"
              error={errors.slug}
            >
              <input
                id="brand-slug"
                value={draft.slug}
                onChange={(event) =>
                  setDraft({ ...draft, slug: event.target.value })
                }
                className={inputClass}
              />
            </AdminField>
            <AdminField
              label="Logo"
              htmlFor="brand-logo"
              hint="max 2 MB"
              error={errors.logo}
            >
              <input
                id="brand-logo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) =>
                  setDraft({ ...draft, logo: event.target.files?.[0] ?? null })
                }
                className="block w-full text-sm text-zinc-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-700 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
              />
            </AdminField>
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                checked={draft.is_active}
                onChange={(event) =>
                  setDraft({ ...draft, is_active: event.target.checked })
                }
                className="h-4 w-4 rounded border-zinc-300 text-emerald-700"
              />
              Active
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" disabled={saving} className={buttonPrimary}>
                {saving ? "Saving…" : "Save brand"}
              </button>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className={buttonSecondary}
              >
                Cancel
              </button>
            </div>
          </form>
        </AdminPanel>
      ) : null}

      {data && data.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((brand) => (
            <article
              key={brand.id}
              className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
            >
              <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                {brand.logo_path ? (
                  <Image
                    src={imageUrl(brand.logo_path) ?? ""}
                    alt={brand.name}
                    fill
                    sizes="48px"
                    className="object-contain p-1"
                  />
                ) : (
                  <span className="grid h-full place-items-center text-xs font-bold text-zinc-400">
                    {brand.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-zinc-900">
                  {brand.name}
                </p>
                <p className="text-xs text-zinc-500">
                  {brand.products_count ?? 0} products
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Badge tone={brand.is_active ? "emerald" : "zinc"}>
                  {brand.is_active ? "active" : "hidden"}
                </Badge>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => edit(brand)}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(brand)}
                    className="text-xs font-semibold text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}
