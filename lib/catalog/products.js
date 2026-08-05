// lib/catalog/products.js
import { mockProducts } from "./mock-data.js";
import { filterProducts, sortProducts, paginate } from "./query.js";
import { PAGE_SIZE } from "./constants.js";
import { getCategories } from "./categories.js";

const activeProducts = () => mockProducts.filter((p) => p.isActive);

export function getProducts({ category, size, color, minPrice, maxPrice, sort, page = 1 } = {}) {
  const filtered = filterProducts(activeProducts(), { category, size, color, minPrice, maxPrice });
  const sorted = sortProducts(filtered, sort);
  return paginate(sorted, page, PAGE_SIZE);
}

export function getProductBySlug(slug) {
  return activeProducts().find((p) => p.slug === slug) ?? null;
}

export function getFeaturedProducts(limit = 8) {
  return sortProducts(activeProducts(), "newest").slice(0, limit);
}

export function getFilterFacets() {
  const active = activeProducts();
  const categorySlugs = new Set(active.map((p) => p.category));
  const categories = getCategories().filter((c) => categorySlugs.has(c.slug)).map((c) => ({ slug: c.slug, name: c.name }));
  const sizes = [...new Set(active.flatMap((p) => p.sizes))];
  const colors = [...new Set(active.flatMap((p) => p.colors))];
  return { categories, sizes, colors };
}
