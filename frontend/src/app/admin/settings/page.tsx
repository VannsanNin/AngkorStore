"use client";

import { useEffect, useState } from "react";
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
import { ApiError, apiRequest } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import type { DeliveryZone } from "@/types/store";

interface SettingRow {
  key: string;
  value: string | null;
  group: string;
}

interface SettingsPayload {
  settings: SettingRow[];
  delivery_zones: DeliveryZone[];
}

const LABELS: Record<string, string> = {
  store_name: "Store name",
  store_name_km: "Store name (Khmer)",
  store_email: "Support email",
  store_phone: "Support phone",
  store_address: "Store address",
  base_currency: "Base currency",
  khr_rate: "KHR per USD",
  tax_rate: "Tax rate (%)",
  free_shipping_threshold: "Free shipping over",
  default_shipping_fee: "Default shipping fee",
  low_stock_threshold: "Low stock threshold",
  social_facebook: "Facebook URL",
  social_instagram: "Instagram URL",
};

interface ZoneDraft {
  id: number | null;
  name: string;
  province: string;
  fee: string;
  estimated_days: string;
  is_active: boolean;
}

const EMPTY_ZONE: ZoneDraft = {
  id: null,
  name: "",
  province: "",
  fee: "0",
  estimated_days: "1",
  is_active: true,
};

export default function AdminSettingsPage() {
  const { token } = useAuth();
  const { push } = useToast();
  const { data, loading, error, reload } =
    useApi<SettingsPayload>("/admin/settings");
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [zone, setZone] = useState<ZoneDraft | null>(null);
  const [zoneBusy, setZoneBusy] = useState(false);

  useEffect(() => {
    if (!data) {
      return;
    }

    const next: Record<string, string> = {};

    for (const setting of data.settings) {
      next[setting.key] = setting.value ?? "";
    }

    setValues(next);
  }, [data]);

  async function saveSettings(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setSaving(true);

    try {
      await apiRequest("/admin/settings", {
        method: "PUT",
        token,
        body: { settings: values },
      });
      push("Settings saved");
      reload();
    } catch (caught) {
      push(
        caught instanceof ApiError ? caught.message : "Could not save settings",
        "error",
      );
    } finally {
      setSaving(false);
    }
  }

  async function saveZone(event: React.FormEvent): Promise<void> {
    event.preventDefault();

    if (!zone) {
      return;
    }

    setZoneBusy(true);

    const payload = {
      name: zone.name.trim(),
      province: zone.province.trim() || null,
      fee: Number(zone.fee || 0),
      estimated_days: Number(zone.estimated_days || 0),
      is_active: zone.is_active,
    };

    try {
      if (zone.id === null) {
        await apiRequest("/admin/settings/zones", {
          method: "POST",
          token,
          body: payload,
        });
      } else {
        await apiRequest(`/admin/settings/zones/${zone.id}`, {
          method: "PUT",
          token,
          body: payload,
        });
      }

      push("Delivery zone saved");
      setZone(null);
      reload();
    } catch (caught) {
      push(
        caught instanceof ApiError ? caught.message : "Could not save zone",
        "error",
      );
    } finally {
      setZoneBusy(false);
    }
  }

  async function removeZone(target: DeliveryZone): Promise<void> {
    if (!window.confirm(`Delete delivery zone “${target.name}”?`)) {
      return;
    }

    try {
      await apiRequest(`/admin/settings/zones/${target.id}`, {
        method: "DELETE",
        token,
      });
      push("Delivery zone deleted");
      reload();
    } catch (caught) {
      push(
        caught instanceof ApiError ? caught.message : "Could not delete zone",
        "error",
      );
    }
  }

  if (loading && !data) {
    return <PageLoading />;
  }

  if (error || !data) {
    return (
      <ErrorState message={error ?? "Settings unavailable."} onRetry={reload} />
    );
  }

  const groups = data.settings.reduce<Record<string, SettingRow[]>>(
    (accumulator, setting) => {
      accumulator[setting.group] = [
        ...(accumulator[setting.group] ?? []),
        setting,
      ];

      return accumulator;
    },
    {},
  );

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Settings"
        description="Store profile, commerce rules and delivery zones."
      />

      <form onSubmit={saveSettings} className="space-y-5">
        {Object.entries(groups).map(([group, rows]) => (
          <AdminPanel
            key={group}
            title={group.charAt(0).toUpperCase() + group.slice(1)}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {rows.map((setting) => (
                <AdminField
                  key={setting.key}
                  label={LABELS[setting.key] ?? setting.key}
                  htmlFor={`setting-${setting.key}`}
                >
                  <input
                    id={`setting-${setting.key}`}
                    value={values[setting.key] ?? ""}
                    onChange={(event) =>
                      setValues((current) => ({
                        ...current,
                        [setting.key]: event.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </AdminField>
              ))}
            </div>
          </AdminPanel>
        ))}

        <button type="submit" disabled={saving} className={buttonPrimary}>
          {saving ? "Saving…" : "Save settings"}
        </button>
      </form>

      <AdminPanel
        title="Delivery zones"
        actions={
          <button
            type="button"
            onClick={() => setZone({ ...EMPTY_ZONE })}
            className={buttonSecondary}
          >
            + New zone
          </button>
        }
      >
        {zone ? (
          <form
            onSubmit={saveZone}
            className="mb-5 grid gap-3 rounded-lg border border-zinc-200 p-4 sm:grid-cols-5"
          >
            <AdminField label="Name" htmlFor="zone-name" required>
              <input
                id="zone-name"
                value={zone.name}
                onChange={(event) =>
                  setZone({ ...zone, name: event.target.value })
                }
                className={inputClass}
                required
              />
            </AdminField>
            <AdminField label="Province" htmlFor="zone-province">
              <input
                id="zone-province"
                value={zone.province}
                onChange={(event) =>
                  setZone({ ...zone, province: event.target.value })
                }
                className={inputClass}
              />
            </AdminField>
            <AdminField label="Fee" htmlFor="zone-fee">
              <input
                id="zone-fee"
                type="number"
                step="0.01"
                min="0"
                value={zone.fee}
                onChange={(event) =>
                  setZone({ ...zone, fee: event.target.value })
                }
                className={inputClass}
              />
            </AdminField>
            <AdminField label="Days" htmlFor="zone-days">
              <input
                id="zone-days"
                type="number"
                min="0"
                value={zone.estimated_days}
                onChange={(event) =>
                  setZone({ ...zone, estimated_days: event.target.value })
                }
                className={inputClass}
              />
            </AdminField>
            <div className="flex items-end gap-2">
              <label className="flex items-center gap-2 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  checked={zone.is_active}
                  onChange={(event) =>
                    setZone({ ...zone, is_active: event.target.checked })
                  }
                  className="h-4 w-4 rounded border-zinc-300 text-emerald-700"
                />
                Active
              </label>
            </div>
            <div className="flex gap-2 sm:col-span-5">
              <button
                type="submit"
                disabled={zoneBusy}
                className={buttonPrimary}
              >
                {zoneBusy ? "Saving…" : "Save zone"}
              </button>
              <button
                type="button"
                onClick={() => setZone(null)}
                className={buttonSecondary}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-stone-50 text-xs tracking-wide text-zinc-500 uppercase">
              <tr>
                <th scope="col" className="px-3 py-2">
                  Name
                </th>
                <th scope="col" className="px-3 py-2">
                  Province
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Fee
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Days
                </th>
                <th scope="col" className="px-3 py-2">
                  Status
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {data.delivery_zones.map((item) => (
                <tr key={item.id}>
                  <td className="px-3 py-2 font-medium text-zinc-900">
                    {item.name}
                  </td>
                  <td className="px-3 py-2 text-zinc-600">
                    {item.province ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-right">
                    ${item.fee.toFixed(2)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {item.estimated_days}
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={item.is_active ? "emerald" : "zinc"}>
                      {item.is_active ? "active" : "hidden"}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <div className="flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setZone({
                            id: item.id,
                            name: item.name,
                            province: item.province ?? "",
                            fee: String(item.fee),
                            estimated_days: String(item.estimated_days),
                            is_active: item.is_active,
                          })
                        }
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => removeZone(item)}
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
      </AdminPanel>
    </div>
  );
}
