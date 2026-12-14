import { cacheLife } from "next/cache";
import { getApiBaseUrl } from "@/lib/api";
import type { Product, Review } from "@/types/store";

interface ProductPayload {
  product: Product;
  reviews: Review[];
  related: Product[];
}

/**
 * Load a product for SEO metadata. Cached for an hour; failures return null so
 * a backend outage never breaks page rendering.
 */
export async function fetchProductSeo(
  slug: string,
): Promise<ProductPayload | null> {
  "use cache";
  cacheLife("hours");

  try {
    const response = await fetch(
      `${getApiBaseUrl()}/products/${encodeURIComponent(slug)}`,
      { headers: { Accept: "application/json" } },
    );

    if (!response.ok) {
      return null;
    }

    const body = (await response.json()) as { data?: ProductPayload };

    return body.data ?? null;
  } catch {
    return null;
  }
}
