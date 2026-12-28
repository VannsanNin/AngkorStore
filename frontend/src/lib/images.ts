/** Base URL for uploaded files (images, banners, product photos). */
export const assetBase = "http://localhost:8001";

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
