// lib/catalog/products.js
// Mongo-backed data-access layer. Pages call this stable API; the switch from
// mock to DB happened in Phase 4. Filter/sort/paginate stay in the pure
// query.js helpers over the fetched active set (the catalog is small).
import { connectToDatabase } from "../db.js";
import Product from "../../models/Product.js";
import { getCategories } from "./categories.js";
import { filterProducts, sortProducts, paginate } from "./query.js";
import { PAGE_SIZE } from "./constants.js";

async function getActiveProducts() {
  await connectToDatabase();
  const docs = await Product.find({ isActive: true }).populate("category", "slug").lean();
  return docs.map((p) => ({
    id: String(p._id),
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: p.price,
    ...(p.compareAtPrice ? { compareAtPrice: p.compareAtPrice } : {}),
    // category is a populated Category ref; expose its slug to match the
    // pre-DB product shape (filters compare against slug strings).
    category: p.category?.slug ?? null,
    variants: p.variants.map((v) => ({
      size: v.size,
      color: v.color,
      stock: v.stock,
      rentalStock: v.rentalStock ?? 0,
    })),
    sizes: p.sizes,
    colors: p.colors,
    images: p.images,
    isActive: p.isActive,
    createdAt: p.createdAt.toISOString(),
    // Phase 8: fulfillment + rental + fancy-dress facets.
    fulfillment: p.fulfillment ?? { sale: true, rental: false },
    ...(p.fulfillment?.rental
      ? {
          rentalPricePerDay: p.rentalPricePerDay,
          securityDeposit: p.securityDeposit,
        }
      : {}),
    customAvailable: p.customAvailable ?? false,
    characterType: p.characterType ?? null,
    occasion: p.occasion ?? [],
    gender: p.gender ?? null,
    ageGroup: p.ageGroup ?? [],
    material: p.material ?? null,
    includedItems: p.includedItems ?? [],
    tags: p.tags ?? [],
    badges: p.badges ?? [],
  }));
}

export async function getProducts({ category, size, color, minPrice, maxPrice, mode, characterType, occasion, gender, ageGroup, sort, page = 1 } = {}) {
  const active = await getActiveProducts();
  const filtered = filterProducts(active, { category, size, color, minPrice, maxPrice, mode, characterType, occasion, gender, ageGroup });
  const sorted = sortProducts(filtered, sort, mode);
  return paginate(sorted, page, PAGE_SIZE);
}

export async function getProductBySlug(slug) {
  const active = await getActiveProducts();
  return active.find((p) => p.slug === slug) ?? null;
}

export async function getFeaturedProducts(limit = 8) {
  const active = await getActiveProducts();
  return sortProducts(active, "newest").slice(0, limit);
}

export async function getFilterFacets() {
  const active = await getActiveProducts();
  const categorySlugs = new Set(active.map((p) => p.category));
  const categories = (await getCategories())
    .filter((c) => categorySlugs.has(c.slug))
    .map((c) => ({ slug: c.slug, name: c.name }));
  const sizes = [...new Set(active.flatMap((p) => p.sizes))];
  const colors = [...new Set(active.flatMap((p) => p.colors))];
  return { categories, sizes, colors };
}