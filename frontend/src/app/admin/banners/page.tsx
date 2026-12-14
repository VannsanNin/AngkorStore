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
import type { Banner } from "@/types/store";

interface Draft {
  id: number | null;
  title: string;
  title_km: string;
  subtitle: string;
  subtitle_km: string;
  link_url: string;
  position: string;
  sort_order: string;
  is_active: boolean;
  image: File | null;
}

const EMPTY: Draft = {
  id: null,
  title: "",
  title_km: "",
  subtitle: "",
  subtitle_km: "",
  link_url: "",
  position: "home",
  sort_order: "0",
  is_active: true,
  image: null,
};

export default function AdminBannersPage() {
  const { token } = useAuth();
  const { push } = useToast();
  const { data, loading, error, reload } = useApi<Banner[]>("/admin/banners");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function edit(banner: Banner): void {
    setErrors({});
    setDraft({
      id: banner.id,
      title: banner.title,
      title_km: banner.title_km ?? "",
      subtitle: banner.subtitle ?? "",
      subtitle_km: banner.subtitle_km ?? "",
      link_url: banner.link_url ?? "",
      position: banner.position,
      sort_order: String(banner.sort_order),
      is_active: banner.is_active,
      image: null,
    });
  }

  async function save(event: React.FormEvent): Promise<void> {
    event.preventDefault();

    if (!draft) {
      return;
    }

    if (draft.title.trim() === "") {
      setErrors({ title: "Title is required." });

      return;
    }

    setSaving(true);
    setErrors({});

    const formData = new FormData();
    formData.append("title", draft.title.trim());
    if (draft.title_km.trim())
      formData.append("title_km", draft.title_km.trim());
    if (draft.subtitle.trim())
      formData.append("subtitle", draft.subtitle.trim());
    if (draft.subtitle_km.trim())
      formData.append("subtitle_km", draft.subtitle_km.trim());
    if (draft.link_url.trim())
      formData.append("link_url", draft.link_url.trim());
    formData.append("position", draft.position.trim() || "home");
    formData.append("sort_order", String(Number(draft.sort_order || 0)));
    formData.append("is_active", draft.is_active ? "1" : "0");
    if (draft.image) formData.append("image", draft.image);

    try {
      await uploadFile(
        draft.id === null ? "/admin/banners" : `/admin/banners/${draft.id}`,
        formData,
        token,
        "POST",
      );
      push("Banner saved");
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
        caught instanceof Error ? caught.message : "Could not save banner",
        "error",
      );
    } finally {
      setSaving(false);
    }
  }

  async function remove(banner: Banner): Promise<void> {
    if (!window.confirm(`Delete banner “${banner.title}”?`)) {
      return;
    }

    try {
      await apiRequest(`/admin/banners/${banner.id}`, {
        method: "DELETE",
        token,
      });
      push("Banner deleted");
      reload();
    } catch (caught) {
      push(
        caught instanceof Error ? caught.message : "Could not delete banner",
        "error",
      );
    }
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Banners"
        description={`${data?.length ?? 0} banners`}
        actions={
          <button
            type="button"
            onClick={() => {
              setErrors({});
              setDraft({ ...EMPTY });
            }}
            className={buttonPrimary}
          >
            + New banner
          </button>
        }
      />

      {error ? <ErrorState message={error} onRetry={reload} /> : null}
      {loading && !data ? <PageLoading /> : null}

      {draft ? (
        <AdminPanel title={draft.id === null ? "New banner" : "Edit banner"}>
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <AdminField
              label="Title"
              htmlFor="banner-title"
              required
              error={errors.title}
            >
              <input
                id="banner-title"
                value={draft.title}
                onChange={(event) =>
                  setDraft({ ...draft, title: event.target.value })
                }
                className={inputClass}
                required
              />
            </AdminField>
            <AdminField label="Title (Khmer)" htmlFor="banner-title-km">
              <input
                id="banner-title-km"
                value={draft.title_km}
                onChange={(event) =>
                  setDraft({ ...draft, title_km: event.target.value })
                }
                className={inputClass}
              />
            </AdminField>
            <AdminField label="Subtitle" htmlFor="banner-subtitle">
              <input
                id="banner-subtitle"
                value={draft.subtitle}
                onChange={(event) =>
                  setDraft({ ...draft, subtitle: event.target.value })
                }
                className={inputClass}
              />
            </AdminField>
            <AdminField label="Subtitle (Khmer)" htmlFor="banner-subtitle-km">
              <input
                id="banner-subtitle-km"
                value={draft.subtitle_km}
                onChange={(event) =>
                  setDraft({ ...draft, subtitle_km: event.target.value })
                }
                className={inputClass}
              />
            </AdminField>
            <AdminField label="Link URL" htmlFor="banner-link">
              <input
                id="banner-link"
                value={draft.link_url}
                onChange={(event) =>
                  setDraft({ ...draft, link_url: event.target.value })
                }
                className={inputClass}
                placeholder="/products?sort=newest"
              />
            </AdminField>
            <AdminField label="Position" htmlFor="banner-position">
              <input
                id="banner-position"
                value={draft.position}
                onChange={(event) =>
                  setDraft({ ...draft, position: event.target.value })
                }
                className={inputClass}
                placeholder="home"
              />
            </AdminField>
            <AdminField label="Sort order" htmlFor="banner-sort">
              <input
                id="banner-sort"
                type="number"
                min="0"
                value={draft.sort_order}
                onChange={(event) =>
                  setDraft({ ...draft, sort_order: event.target.value })
                }
                className={inputClass}
              />
            </AdminField>
            <AdminField
              label="Image"
              htmlFor="banner-image"
              hint="max 4 MB"
              error={errors.image}
            >
              <input
                id="banner-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) =>
                  setDraft({ ...draft, image: event.target.files?.[0] ?? null })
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
                {saving ? "Saving…" : "Save banner"}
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
          {data.map((banner) => (
            <article
              key={banner.id}
              className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm"
            >
              <div className="relative aspect-[16/7] bg-zinc-100">
                {banner.image_path ? (
                  <Image
                    src={imageUrl(banner.image_path) ?? ""}
                    alt={banner.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover"
                  />
                ) : (
                  <span className="grid h-full place-items-center text-xs text-zinc-400">
                    No image
                  </span>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-semibold text-zinc-900">
                    {banner.title}
                  </p>
                  <Badge tone={banner.is_active ? "emerald" : "zinc"}>
                    {banner.is_active ? "active" : "hidden"}
                  </Badge>
                </div>
                {banner.subtitle ? (
                  <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500">
                    {banner.subtitle}
                  </p>
                ) : null}
                <div className="mt-3 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => edit(banner)}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(banner)}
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
