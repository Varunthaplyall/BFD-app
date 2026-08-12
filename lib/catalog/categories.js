// lib/catalog/categories.js
import { connectToDatabase } from "../db.js";
import Category from "../../models/Category.js";

export async function getCategories() {
  await connectToDatabase();
  const docs = await Category.find({}).sort({ slug: 1 }).lean();
  return docs.map((c) => ({ slug: c.slug, name: c.name, description: c.description }));
}