"use client";

import { useState } from "react";
import {
  AdminField,
  AdminPageHeader,
  AdminPanel,
  nullable,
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
import { ApiError, apiRequest } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import type { Category } from "@/types/store";

interface Draft {
  id: number | null;
  name: string;
  name_km: string;
  slug: string;
  parent_id: string;
  description: string;
  position: string;
  is_active: boolean;
}

const EMPTY: Draft = {
  id: null,
  name: "",
  name_km: "",
  slug: "",
  parent_id: "",
  description: "",
  position: "0",
  is_active: true,
};

export default function AdminCategoriesPage() {
  const { token } = useAuth();
  const { push } = useToast();
  const { data, loading, error, reload } =
    useApi<Category[]>("/admin/categories");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function edit(category: Category): void {
    setErrors({});
    setDraft({
      id: category.id,
      name: category.name,
      name_km: category.name_km ?? "",
      slug: category.slug,
      parent_id: category.parent_id ? String(category.parent_id) : "",
      description: category.description ?? "",
      position: String(category.position),
      is_active: category.is_active,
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

    const payload = {
      name: draft.name.trim(),
      name_km: nullable(draft.name_km),
      slug: nullable(draft.slug),
      parent_id: draft.parent_id ? Number(draft.parent_id) : null,
      description: nullable(draft.description),
      position: Number(draft.position || 0),
      is_active: draft.is_active,
    };

    try {
      if (draft.id === null) {
        await apiRequest("/admin/categories", {
          method: "POST",
          token,
          body: payload,
        });
      } else {
        await apiRequest(`/admin/categories/${draft.id}`, {
          method: "PUT",
          token,
          body: payload,
        });
      }

      push("Category saved");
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
        caught instanceof Error ? caught.message : "Could not save category",
        "error",
      );
    } finally {
      setSaving(false);
    }
  }

  async function remove(category: Category): Promise<void> {
    if (!window.confirm(`Delete “${category.name}”?`)) {
      return;
    }

    try {
      await apiRequest(`/admin/categories/${category.id}`, {
        method: "DELETE",
        token,
      });
      push("Category deleted");
      reload();
    } catch (caught) {
      push(
        caught instanceof Error ? caught.message : "Could not delete category",
        "error",
      );
    }
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Categories"
        description={`${data?.length ?? 0} categories`}
        actions={
          <button
            type="button"
            onClick={() => {
              setErrors({});
              setDraft({ ...EMPTY });
            }}
            className={buttonPrimary}
          >
            + New category
          </button>
        }
      />

      {error ? <ErrorState message={error} onRetry={reload} /> : null}
      {loading && !data ? <PageLoading /> : null}

      {draft ? (
        <AdminPanel
          title={draft.id === null ? "New category" : "Edit category"}
        >
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <AdminField
              label="Name"
              htmlFor="cat-name"
              required
              error={errors.name}
            >
              <input
                id="cat-name"
                value={draft.name}
                onChange={(event) =>
                  setDraft({ ...draft, name: event.target.value })
                }
                className={inputClass}
                required
              />
            </AdminField>
            <AdminField label="Name (Khmer)" htmlFor="cat-name-km">
              <input
                id="cat-name-km"
                value={draft.name_km}
                onChange={(event) =>
                  setDraft({ ...draft, name_km: event.target.value })
                }
                className={inputClass}
              />
            </AdminField>
            <AdminField
              label="Slug"
              htmlFor="cat-slug"
              hint="auto"
              error={errors.slug}
            >
              <input
                id="cat-slug"
                value={draft.slug}
                onChange={(event) =>
                  setDraft({ ...draft, slug: event.target.value })
                }
                className={inputClass}
              />
            </AdminField>
            <AdminField label="Parent" htmlFor="cat-parent">
              <select
                id="cat-parent"
                value={draft.parent_id}
                onChange={(event) =>
                  setDraft({ ...draft, parent_id: event.target.value })
                }
                className={inputClass}
              >
                <option value="">Top level</option>
                {(data ?? [])
                  .filter((category) => category.id !== draft.id)
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
              </select>
            </AdminField>
            <AdminField label="Position" htmlFor="cat-position">
              <input
                id="cat-position"
                type="number"
                min="0"
                value={draft.position}
                onChange={(event) =>
                  setDraft({ ...draft, position: event.target.value })
                }
                className={inputClass}
              />
            </AdminField>
            <div className="sm:col-span-2">
              <AdminField label="Description" htmlFor="cat-description">
                <textarea
                  id="cat-description"
                  rows={3}
                  value={draft.description}
                  onChange={(event) =>
                    setDraft({ ...draft, description: event.target.value })
                  }
                  className={inputClass}
                />
              </AdminField>
            </div>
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
                {saving ? "Saving…" : "Save category"}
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
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs tracking-wide text-zinc-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Name
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Slug
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Products
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Position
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
                {data.map((category) => (
                  <tr key={category.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-zinc-900">
                        {category.name}
                      </p>
                      {category.name_km ? (
                        <p className="text-xs text-zinc-500">
                          {category.name_km}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">
                      {category.slug}
                    </td>
                    <td className="px-4 py-3 text-zinc-700">
                      {category.products_count ?? 0}
                    </td>
                    <td className="px-4 py-3 text-zinc-700">
                      {category.position}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={category.is_active ? "emerald" : "zinc"}>
                        {category.is_active ? "active" : "hidden"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => edit(category)}
                          className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(category)}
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
    </div>
  );
}
