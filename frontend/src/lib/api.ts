import {
  isApiFailure,
  isApiSuccess,
  type ApiFailure,
  type ApiSuccess,
  type HealthData,
} from "@/types/api";

/**
 * Base URL of the Laravel API.
 *
 * `API_URL` is used for server-side requests (for example inside Docker,
 * where the backend host is `backend`). `NEXT_PUBLIC_API_URL` is the browser
 * fallback.
 */
export function getApiBaseUrl(): string {
  return (
    process.env.API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:8000/api/v1"
  );
}

/** Base URL that the browser uses. */
export function getPublicApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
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
