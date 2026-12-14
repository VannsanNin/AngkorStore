import type { Metadata } from "next";
import { ProductDetail } from "@/components/product-detail";
import { fetchProductSeo } from "@/lib/server-api";

interface PageProps {
  params: Promise<{ slug: string }>;
}

// Product pages depend on the live catalog and a dynamic slug, so allow the
// route to block while the product metadata is resolved.
export const instant = false;

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const payload = await fetchProductSeo(slug);

  if (payload === null) {
    return { title: "Product" };
  }

  const { product } = payload;
  const title = product.meta_title ?? product.name;
  const description =
    product.meta_description ??
    product.short_description ??
    `Buy ${product.name} online in Cambodia with fast delivery.`;

  return {
    title,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      type: "website",
      title,
      description,
      url: `/products/${product.slug}`,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;

  return <ProductDetail slug={slug} />;
}
