// lib/catalog/categories.js
import { connectToDatabase } from "../db.js";
import Category from "../../models/Category.js";
export async function getCategories({ kind } = {}) {
  await connectToDatabase();
  const filter = kind ? { kind } : {};
  const docs = await Category.find(filter).sort({ slug: 1 }).lean();
  // Return kind/parent too so the mega menu can build the occasion/character/category
  // tree (design-build plan §4.1) without a separate taxonomy source.
  return docs.map((c) => ({
    slug: c.slug,
    name: c.name,
    description: c.description,
    image: c.image ?? null,
    kind: c.kind ?? "category",
    parent: c.parent ?? null,
  }));
}

export async function getOccasions() {
  return getCategories({ kind: "occasion" });
}
