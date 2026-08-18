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
    .map((c) => ({ slug: c.slug, name: c.name, kind: c.kind }));

  // Derive facet groups from the actual catalog so the UI never shows an empty
  // filter (design-build plan §6.1). Only facets that have at least one product
  // are surfaced.
  const unique = (arr) => [...new Set(arr.filter(Boolean))];
  const modes = unique(active.map((p) => (p.fulfillment?.rental ? "rental" : null)).filter(Boolean));
  if (active.some((p) => p.fulfillment?.sale)) modes.push("sale");
  const occasions = unique(active.flatMap((p) => p.occasion || []));
  const characterTypes = unique(active.map((p) => p.characterType).filter(Boolean));
  const genders = unique(active.map((p) => p.gender).filter(Boolean));
  const ageGroups = unique(active.flatMap((p) => p.ageGroup || []));

  return {
    categories,
    sizes: unique(active.flatMap((p) => p.sizes)),
    colors: unique(active.flatMap((p) => p.colors)),
    modes,
    occasions,
    characterTypes,
    genders,
    ageGroups,
  };
}

// Simple substring search across name / characterType / tags / occasion (Phase 18
// search, design-build plan §4.3). Kept dependency-free; ranks name matches first.
export async function searchProducts(term = "") {
  const active = await getActiveProducts();
  const q = term.trim().toLowerCase();
  if (!q) return [];
  const scored = active
    .map((p) => {
      const hay = [
        p.name,
        p.characterType || "",
        (p.occasion || []).join(" "),
        (p.tags || []).join(" "),
      ]
        .join(" ")
        .toLowerCase();
      const nameHit = p.name.toLowerCase().includes(q);
      return { p, score: nameHit ? 2 : hay.includes(q) ? 1 : 0 };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p);
  return scored;
}