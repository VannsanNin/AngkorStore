const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

/** Origin that serves uploaded files, derived from the API URL. */
export const assetBase = API_BASE.replace(/\/api\/v1\/?$/, "").replace(
  /\/$/,
  "",
);

/** Resolve a stored image path to a browser-usable URL. */
export function imageUrl(path: string | null | undefined): string | null {
  if (!path) {
    return null;
  }

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return `${assetBase}/${path.replace(/^\/+/, "")}`;
}
