/**
 * Base URL for uploaded files (images, banners, product photos).
 *
 * On a Vercel demo without a backend there is no origin at
 * `http://localhost:8001`. Product images are stored locally in
 * `public/images/products/` and served at their root path, so relative paths
 * starting with `/` are returned as-is.
 */
export const assetBase = "";

/** Resolve a stored image path to a browser-usable URL. */
export function imageUrl(path: string | null | undefined): string | null {
  if (!path) {
    return null;
  }

  // Absolute URLs (e.g. https://...) are returned as-is.
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  // Local paths stored in /public (e.g. /images/products/foo.svg) are served
  // at their root path on the same origin.
  if (path.startsWith("/")) {
    return path;
  }

  return `https://placehold.co/600x600/png/0f766e/ffffff?text=${encodeURIComponent(
    path.replace(/^\/+/, ""),
  )}`;
}
