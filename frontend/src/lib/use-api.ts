"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import type { ApiMeta, ApiSuccess } from "@/types/api";

export interface UseApiResult<T> {
  data: T | null;
  meta: ApiMeta | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
  setData: (data: T | null) => void;
}

/**
 * Fetch a JSON endpoint from a client component.
 *
 * The request waits until the auth provider has restored the stored session,
 * then re-runs whenever the path or token changes. Aborted requests never
 * write state, so rapidly changing filters cannot race.
 */
export function useApi<T>(
  path: string | null,
  options: { enabled?: boolean } = {},
): UseApiResult<T> {
  const { token, ready } = useAuth();
  const enabled = options.enabled ?? true;
  const [data, setData] = useState<T | null>(null);
  const [meta, setMeta] = useState<ApiMeta | null>(null);
  const [loading, setLoading] = useState<boolean>(path !== null && enabled);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (path === null || !enabled || !ready) {
      return;
    }

    const controller = new AbortController();

    setLoading(true);
    setError(null);

    apiRequest<T>(path, { token, signal: controller.signal })
      .then((response: ApiSuccess<T>) => {
        if (controller.signal.aborted) {
          return;
        }

        setData(response.data);
        setMeta(response.meta);
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setError(
          caught instanceof ApiError
            ? caught.message
            : "Something went wrong. Please try again.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [path, token, ready, enabled, version]);

  const reload = useCallback(() => {
    setVersion((current) => current + 1);
  }, []);

  return { data, meta, loading, error, reload, setData };
}

/** Debounce a fast-changing value such as a search box. */
export function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);

    return () => {
      window.clearTimeout(timer);
    };
  }, [value, delay]);

  return debounced;
}
