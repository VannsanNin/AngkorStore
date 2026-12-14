"use client";

import { useState } from "react";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/toast-provider";
import {
  Badge,
  buttonSecondary,
  EmptyState,
  ErrorState,
  inputClass,
  PageLoading,
  Pagination,
  statusTone,
} from "@/components/ui";
import { ApiError, apiRequest } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { ContactMessage } from "@/types/store";

const STATUSES = ["new", "read", "replied", "closed"] as const;

export default function AdminMessagesPage() {
  const { token } = useAuth();
  const { push } = useToast();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<number | null>(null);

  const params = new URLSearchParams({ per_page: "20", page: String(page) });

  if (status !== "") params.set("status", status);

  const { data, meta, loading, error, reload } = useApi<ContactMessage[]>(
    `/admin/messages?${params.toString()}`,
  );
  const pagination = meta?.pagination;

  async function setMessageStatus(
    message: ContactMessage,
    next: string,
  ): Promise<void> {
    setBusyId(message.id);

    try {
      await apiRequest(`/admin/messages/${message.id}`, {
        method: "PATCH",
        token,
        body: { status: next },
      });
      push(`Message marked ${next}`);
      reload();
    } catch (caught) {
      push(
        caught instanceof ApiError
          ? caught.message
          : "Could not update message",
        "error",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Messages"
        description={`${pagination?.total ?? data?.length ?? 0} contact messages`}
      />

      <div className="flex flex-wrap gap-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm">
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          aria-label="Filter by status"
          className={`${inputClass} w-auto`}
        >
          <option value="">All statuses</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>

      {error ? <ErrorState message={error} onRetry={reload} /> : null}
      {loading && !data ? <PageLoading /> : null}
      {!loading && data && data.length === 0 ? (
        <EmptyState title="No messages" hint="Nothing matches this filter." />
      ) : null}

      {data && data.length > 0 ? (
        <ul className="space-y-3">
          {data.map((message) => (
            <li
              key={message.id}
              className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-zinc-900">
                    {message.subject}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {message.name} · {message.email}
                    {message.phone ? ` · ${message.phone}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={statusTone(message.status)}>
                    {message.status}
                  </Badge>
                  <span className="text-xs text-zinc-400">
                    {formatDateTime(message.created_at)}
                  </span>
                </div>
              </div>

              <p className="mt-2 text-sm whitespace-pre-line text-zinc-700">
                {message.message}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}
                  className={buttonSecondary}
                >
                  Reply by email
                </a>
                {STATUSES.filter((value) => value !== message.status).map(
                  (value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setMessageStatus(message, value)}
                      disabled={busyId === message.id}
                      className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                    >
                      Mark {value}
                    </button>
                  ),
                )}
              </div>
            </li>
          ))}
        </ul>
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
