import type { ApiSuccess, HealthData } from "@/types/api";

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
  readonly body: unknown;

  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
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
  } catch (error) {
    throw new ApiError(
      `Cannot reach the API at ${url}. Is the backend running?`,
      0,
      error,
    );
  }

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      `The API returned HTTP ${response.status}.`,
      response.status,
      body,
    );
  }

  return body as ApiSuccess<T>;
}

export function getHealth(): Promise<ApiSuccess<HealthData>> {
  return apiGet<HealthData>("/health");
}
