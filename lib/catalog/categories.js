// lib/catalog/categories.js
import { connectToDatabase } from "../db.js";
import Category from "../../models/Category.js";

export async function getCategories() {
  await connectToDatabase();
  const docs = await Category.find({}).sort({ slug: 1 }).lean();
  // Return kind/parent too so the mega menu can build the occasion/character/category
  // tree (design-build plan §4.1) without a separate taxonomy source.
  return docs.map((c) => ({
    slug: c.slug,
    name: c.name,
    description: c.description,
    kind: c.kind ?? "category",
    parent: c.parent ?? null,
  }));
}
