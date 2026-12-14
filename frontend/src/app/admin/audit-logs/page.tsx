"use client";

import { useState } from "react";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import {
  EmptyState,
  ErrorState,
  inputClass,
  PageLoading,
  Pagination,
} from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { AuditLog } from "@/types/store";

export default function AdminAuditLogsPage() {
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);

  const params = new URLSearchParams({ per_page: "30", page: String(page) });

  if (action.trim() !== "") params.set("action", action.trim());

  const { data, meta, loading, error, reload } = useApi<AuditLog[]>(
    `/admin/audit-logs?${params.toString()}`,
  );
  const pagination = meta?.pagination;

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Audit log"
        description={`${pagination?.total ?? data?.length ?? 0} recorded actions`}
      />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          reload();
        }}
        className="flex flex-wrap gap-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm"
      >
        <input
          value={action}
          onChange={(event) => setAction(event.target.value)}
          placeholder="Filter by action, e.g. product or order…"
          aria-label="Filter by action"
          className={`${inputClass} max-w-xs`}
        />
        <button
          type="submit"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
        >
          Filter
        </button>
      </form>

      {error ? <ErrorState message={error} onRetry={reload} /> : null}
      {loading && !data ? <PageLoading /> : null}
      {!loading && data && data.length === 0 ? (
        <EmptyState
          title="No audit entries"
          hint="Actions performed by staff will appear here."
        />
      ) : null}

      {data && data.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs tracking-wide text-zinc-500 uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    When
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Actor
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Action
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Subject
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Changes
                  </th>
                  <th scope="col" className="px-4 py-3">
                    IP
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {data.map((log) => (
                  <tr key={log.id} className="align-top hover:bg-stone-50">
                    <td className="px-4 py-3 text-xs whitespace-nowrap text-zinc-500">
                      {formatDateTime(log.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      {log.user ? (
                        <>
                          <p className="font-medium text-zinc-900">
                            {log.user.name}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {log.user.email}
                          </p>
                        </>
                      ) : (
                        <span className="text-zinc-400">system</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-xs text-zinc-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">
                      {log.subject_type
                        ? `${log.subject_type.split("\\").pop()} #${log.subject_id ?? "—"}`
                        : "—"}
                    </td>
                    <td className="max-w-xs px-4 py-3">
                      {log.changes ? (
                        <pre className="overflow-x-auto rounded bg-stone-50 p-2 text-[10px] leading-tight text-zinc-600">
                          {JSON.stringify(log.changes, null, 2)}
                        </pre>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500">
                      {log.ip_address ?? "—"}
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
