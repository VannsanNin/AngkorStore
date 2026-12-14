import { getPublicApiBaseUrl, ApiError } from "@/lib/api";
import { isApiFailure, isApiSuccess } from "@/types/api";
import type { ApiSuccess } from "@/types/api";

/** Fetch an authenticated binary response (CSV, PDF) and save it locally. */
export async function downloadFile(
  path: string,
  filename: string,
  token: string | null,
): Promise<void> {
  const response = await fetch(`${getPublicApiBaseUrl()}${path}`, {
    headers: {
      Accept: "*/*",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!response.ok) {
    throw new ApiError(
      `Download failed (HTTP ${response.status}).`,
      response.status,
    );
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/** Upload multipart form data to an authenticated admin endpoint. */
export async function uploadFile<T>(
  path: string,
  formData: FormData,
  token: string | null,
  method: "POST" | "PUT" | "PATCH" = "POST",
): Promise<ApiSuccess<T>> {
  const response = await fetch(`${getPublicApiBaseUrl()}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const failure = isApiFailure(body) ? body : null;

    throw new ApiError(
      failure?.error.message ?? `Upload failed (HTTP ${response.status}).`,
      response.status,
      failure,
    );
  }

  if (!isApiSuccess<T>(body)) {
    throw new ApiError("Unexpected upload response.", response.status);
  }

  return body;
}
