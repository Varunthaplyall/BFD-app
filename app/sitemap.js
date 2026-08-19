export const dynamic = "force-dynamic";

// app/sitemap.js
// Dynamic sitemap: home, shop, category pages, and every active product.
// Admin/account/cart/checkout are intentionally excluded (noindex).
import { getProducts, getFilterFacets } from "@/lib/catalog/products.js";
import { getCategories } from "@/lib/catalog/categories.js";
import { SITE_URL } from "@/lib/site.js";

export default async function sitemap() {
  const categories = await getCategories();
  const { items: products } = await getProducts({ page: 1, pageSize: 1000 });

  const staticRoutes = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/products`, changeFrequency: "daily", priority: 0.8 },
  ];

  const categoryRoutes = categories.map((c) => ({
    url: `${SITE_URL}/products?category=${c.slug}`,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const productRoutes = products.map((p) => ({
    url: `${SITE_URL}/products/${p.slug}`,
    lastModified: p.createdAt,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
