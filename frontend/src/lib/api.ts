import {
  isApiFailure,
  isApiSuccess,
  type ApiFailure,
  type ApiSuccess,
  type HealthData,
} from "@/types/api";

/**
 * Base URL of the API.
 *
 * `API_URL` is used for server-side requests (for example inside Docker,
 * where the backend host is `backend`). `NEXT_PUBLIC_API_URL` is the browser
 * URL. When neither is set (for example on a Vercel demo without a Laravel
 * backend), requests fall back to the same-origin mock API route at
 * `/api/v1` so every feature works without a backend.
 */
export function getApiBaseUrl(): string {
  return process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";
}

/** Base URL that the browser uses. */
export function getPublicApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";
}

export class ApiError extends Error {
  readonly status: number;
  readonly body: ApiFailure | null;

  constructor(message: string, status: number, body: ApiFailure | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }

  /** Machine-readable error code from the API envelope. */
  get code(): string | null {
    return this.body?.error.code ?? null;
  }

  /** Extra error context such as validation messages or health checks. */
  get details(): ApiFailure["error"]["details"] {
    return this.body?.error.details ?? null;
  }

  /** Field errors keyed by name, when the API returned validation details. */
  get fieldErrors(): Record<string, string[]> {
    const details = this.details;

    if (
      details === null ||
      typeof details !== "object" ||
      Array.isArray(details)
    ) {
      return {};
    }

    const errors: Record<string, string[]> = {};

    for (const [field, messages] of Object.entries(details)) {
      if (
        Array.isArray(messages) &&
        messages.every((message) => typeof message === "string")
      ) {
        errors[field] = messages as string[];
      }
    }

    return errors;
  }
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string | null;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

/** Send a JSON request and return the success envelope. */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiSuccess<T>> {
  const url = `${getPublicApiBaseUrl()}${path}`;
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...options.headers,
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;

  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      `Cannot reach the API at ${url}. Is the backend running?`,
      0,
      null,
    );
  }

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const failure = isApiFailure(body) ? body : null;

    throw new ApiError(
      failure?.error.message ?? `The API returned HTTP ${response.status}.`,
      response.status,
      failure,
    );
  }

  if (!isApiSuccess<T>(body)) {
    throw new ApiError(
      "The API returned an unexpected response.",
      response.status,
      null,
    );
  }

  return body;
}

/** GET a JSON endpoint and return the success envelope. */
export async function apiGet<T>(path: string): Promise<ApiSuccess<T>> {
  const url = `${getApiBaseUrl()}${path}`;

  let response: Response;

  try {
    response = await fetch(url, {
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new ApiError(
      `Cannot reach the API at ${url}. Is the backend running?`,
      0,
      null,
    );
  }

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const failure = isApiFailure(body) ? body : null;

    throw new ApiError(
      failure?.error.message ?? `The API returned HTTP ${response.status}.`,
      response.status,
      failure,
    );
  }

  if (!isApiSuccess<T>(body)) {
    throw new ApiError(
      "The API returned an unexpected response.",
      response.status,
      null,
    );
  }

  return body;
}

export function getHealth(): Promise<ApiSuccess<HealthData>> {
  return apiGet<HealthData>("/health");
}

/** Build a query string, dropping empty values. */
export function toQuery(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (
      value === undefined ||
      value === null ||
      value === "" ||
      value === false
    ) {
      continue;
    }

    search.set(key, String(value));
  }

  const query = search.toString();

  return query === "" ? "" : `?${query}`;
}
