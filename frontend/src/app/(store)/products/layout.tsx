import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shop all products",
  description:
    "Browse electronics, fashion, beauty, home and groceries from trusted brands. Filter by category, brand and price, with delivery across Cambodia.",
  alternates: { canonical: "/products" },
};

export default function ProductsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
