// lib/admin/categories.js
// Admin category data-access. Categories are referenced by Product.category,
// so deleting a category that still has products is rejected (referential
// guard) rather than silently orphaning products.

import { connectToDatabase } from "../db.js";
import Category from "../../models/Category.js";
import Product from "../../models/Product.js";

export function validateCategoryInput(input = {}) {
  const errors = [];
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (!name) errors.push("Name is required");
  const slug = typeof input.slug === "string" && input.slug.trim()
    ? input.slug.trim().toLowerCase()
    : name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const description = typeof input.description === "string" ? input.description.trim() : "";
  const image = typeof input.image === "string" ? input.image.trim() : "";
  const VALID_KINDS = ["category", "character", "occasion"];
  const kind = VALID_KINDS.includes(input.kind) ? input.kind : "category";

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data: { name, slug, description, image, kind } };
}

export async function listCategories({ kind } = {}) {
  await connectToDatabase();
  const filter = kind ? { kind } : {};
  const docs = await Category.find(filter).sort({ slug: 1 }).lean();
  return docs.map(serializeCategory);
}

export async function getCategory(id) {
  await connectToDatabase();
  const doc = await Category.findById(id).lean();
  return doc ? serializeCategory(doc) : null;
}

export async function createCategory(input) {
  const validation = validateCategoryInput(input);
  if (!validation.ok) return { ok: false, status: 400, errors: validation.errors };
  await connectToDatabase();
  const exists = await Category.findOne({ slug: validation.data.slug });
  if (exists) {
    return { ok: false, status: 409, errors: [`A category with slug "${validation.data.slug}" already exists`] };
  }
  try {
    const created = await Category.create(validation.data);
    return { ok: true, status: 201, category: serializeCategory(created.toObject()) };
  } catch (error) {
    return { ok: false, status: 400, errors: [error.message] };
  }
}

export async function updateCategory(id, input) {
  const validation = validateCategoryInput(input);
  if (!validation.ok) return { ok: false, status: 400, errors: validation.errors };
  await connectToDatabase();
  const duplicate = await Category.findOne({ slug: validation.data.slug, _id: { $ne: id } });
  if (duplicate) {
    return { ok: false, status: 409, errors: [`A category with slug "${validation.data.slug}" already exists`] };
  }
  const updated = await Category.findByIdAndUpdate(id, validation.data, { new: true, runValidators: true });
  if (!updated) return { ok: false, status: 404, errors: ["Category not found"] };
  return { ok: true, status: 200, category: serializeCategory(updated.toObject()) };
}

export async function deleteCategory(id) {
  await connectToDatabase();
  const productCount = await Product.countDocuments({ category: id });
  if (productCount > 0) {
    return {
      ok: false,
      status: 409,
      errors: [`Cannot delete category: ${productCount} product(s) still reference it`],
    };
  }
  const deleted = await Category.findByIdAndDelete(id);
  if (!deleted) return { ok: false, status: 404, errors: ["Category not found"] };
  return { ok: true, status: 200, category: serializeCategory(deleted.toObject()) };
}

export function serializeCategory(doc) {
  return {
    id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    description: doc.description ?? "",
    image: doc.image ?? "",
  };
}
