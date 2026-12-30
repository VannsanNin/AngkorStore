/**
 * Base URL for uploaded files (images, banners, product photos).
 *
 * On a Vercel demo without a backend there is no origin at
 * `http://localhost:8001`, so relative paths fall back to a placeholder image
 * instead of breaking the page.
 */
export const assetBase = "";

/** Resolve a stored image path to a browser-usable URL. */
export function imageUrl(path: string | null | undefined): string | null {
  if (!path) {
    return null;
  }

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return `https://placehold.co/600x600/png/0f766e/ffffff?text=${encodeURIComponent(path.replace(/^\/+/, ""))}`;
}
