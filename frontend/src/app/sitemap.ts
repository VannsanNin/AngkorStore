import type { MetadataRoute } from "next";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const API =
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:8000/api/v1";

interface ProductSummary {
  slug: string;
  published_at?: string | null;
}

interface CategorySummary {
  slug: string;
}

async function getProducts(): Promise<ProductSummary[]> {
  try {
    const response = await fetch(`${API}/products?per_page=60`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!response.ok) {
      return [];
    }

    const body = (await response.json()) as { data?: ProductSummary[] };

    return body.data ?? [];
  } catch {
    return [];
  }
}

async function getCategories(): Promise<CategorySummary[]> {
  try {
    const response = await fetch(`${API}/categories`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!response.ok) {
      return [];
    }

    const body = (await response.json()) as { data?: CategorySummary[] };

    return body.data ?? [];
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    "",
    "/products",
    "/cart",
    "/wishlist",
    "/track-order",
    "/about",
    "/contact",
    "/faq",
    "/shipping",
    "/returns",
    "/privacy",
    "/terms",
  ].map((route) => ({
    url: `${BASE}${route}`,
    lastModified: new Date(),
    changeFrequency:
      route === "" || route === "/products"
        ? ("daily" as const)
        : ("monthly" as const),
    priority: route === "" ? 1 : route === "/products" ? 0.9 : 0.5,
  }));

  const [products, categories] = await Promise.all([
    getProducts(),
    getCategories(),
  ]);

  const productRoutes = products.map((product) => ({
    url: `${BASE}/products/${product.slug}`,
    lastModified: product.published_at
      ? new Date(product.published_at)
      : new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const categoryRoutes = categories.map((category) => ({
    url: `${BASE}/products?category=${category.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
