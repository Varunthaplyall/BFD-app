// lib/admin/products.js
// Admin product data-access. Returns the raw DB documents with ids as strings,
// ready for forms/serialization. Reuses the Product model and its pre-validate
// hook (which derives sizes[]/colors[] from variants[]), so callers only ever
// write variants[]. All functions are pure wrappers around Mongoose.

import { connectToDatabase } from "../db.js";
import Product from "../../models/Product.js";
import Category from "../../models/Category.js";

const DEFAULT_PAGE_SIZE = 20;

export function slugify(name) {
  return String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Validate and normalize raw admin input. Returns { ok, errors, data }.
// `data` is what gets persisted; `slug` is auto-derived when absent.
export function validateProductInput(input = {}) {
  const errors = [];
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (!name) errors.push("Name is required");

  const price = Number(input.price);
  if (!Number.isFinite(price) || price < 0) errors.push("Price must be a non-negative number");

  const compareAtPrice = input.compareAtPrice === "" || input.compareAtPrice == null
    ? undefined
    : Number(input.compareAtPrice);
  if (compareAtPrice != null && (!Number.isFinite(compareAtPrice) || compareAtPrice < 0)) {
    errors.push("Compare-at price must be a non-negative number");
  }

  const categoryRaw = typeof input.category === "string" ? input.category.trim() : "";
  // Empty string (e.g. when the form omits the field) must become undefined so
  // Mongoose doesn't try to cast "" to an ObjectId and throw a BSONError.
  const category = categoryRaw || undefined;

  const variants = Array.isArray(input.variants) ? input.variants : [];
  if (variants.length === 0) {
    errors.push("At least one variant (size/color/stock) is required");
  }
  const normalizedVariants = [];
  for (const [index, v] of variants.entries()) {
    const size = typeof v?.size === "string" ? v.size.trim() : "";
    const color = typeof v?.color === "string" ? v.color.trim() : "";
    const stock = Number(v?.stock);
    if (!size) errors.push(`Variant #${index + 1}: size is required`);
    if (!color) errors.push(`Variant #${index + 1}: color is required`);
    if (!Number.isFinite(stock) || stock < 0) {
      errors.push(`Variant #${index + 1}: stock must be a non-negative number`);
    }
    normalizedVariants.push({ size, color, stock: Number.isFinite(stock) ? stock : 0 });
  }
  // Reject duplicate size+color combinations within the same product.
  const seen = new Set();
  for (const v of normalizedVariants) {
    if (!v.size || !v.color) continue;
    const key = `${v.size}|${v.color}`;
    if (seen.has(key)) errors.push(`Duplicate variant: ${v.size}/${v.color}`);
    seen.add(key);
  }

  const images = Array.isArray(input.images)
    ? input.images.map((i) => String(i).trim()).filter(Boolean)
    : [];

  // Occasions: array of occasion slugs (Category kind:"occasion"). Products are
  // "grouped inside" an occasion by carrying its slug here; the storefront
  // filters by it. Accepts string[] or comma/space separated string.
  let occasion = [];
  if (Array.isArray(input.occasion)) {
    occasion = input.occasion.map((s) => String(s).trim()).filter(Boolean);
  } else if (typeof input.occasion === "string" && input.occasion.trim()) {
    occasion = input.occasion.split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
  }

  const isActive = input.isActive !== false;

  if (errors.length > 0) return { ok: false, errors };

  const slug = typeof input.slug === "string" && input.slug.trim()
    ? input.slug.trim().toLowerCase()
    : slugify(name);

  return {
    ok: true,
    data: {
      name,
      slug,
      description: typeof input.description === "string" ? input.description.trim() : "",
      price,
      ...(compareAtPrice != null ? { compareAtPrice } : {}),
      ...(category ? { category } : {}),
      variants: normalizedVariants,
      images,
      occasion,
      isActive,
    },
  };
}

export async function listAdminProducts({ search = "", page = 1, pageSize = DEFAULT_PAGE_SIZE } = {}) {
  await connectToDatabase();
  const query = {};
  if (search && search.trim()) {
    query.name = { $regex: search.trim(), $options: "i" };
  }
  const safePage = Math.max(1, Number(page) || 1);
  const safeSize = Math.max(1, Number(pageSize) || DEFAULT_PAGE_SIZE);
  const [docs, total] = await Promise.all([
    Product.find(query).sort({ createdAt: -1 }).skip((safePage - 1) * safeSize).limit(safeSize).lean(),
    Product.countDocuments(query),
  ]);
  const items = docs.map(serializeProduct);
  return { items, total, page: safePage, pageSize: safeSize, totalPages: Math.ceil(total / safeSize) };
}

export async function getAdminProduct(id) {
  await connectToDatabase();
  const doc = await Product.findById(id).lean();
  return doc ? serializeProduct(doc) : null;
}

export async function createProduct(input) {
  const validation = validateProductInput(input);
  if (!validation.ok) return { ok: false, status: 400, errors: validation.errors };

  await connectToDatabase();
  const exists = await Product.findOne({ slug: validation.data.slug });
  if (exists) {
    return { ok: false, status: 409, errors: [`A product with slug "${validation.data.slug}" already exists`] };
  }
  // category is optional; when present it must be a valid Category id.
  if (validation.data.category) {
    const categoryDoc = await Category.findById(validation.data.category);
    if (!categoryDoc) return { ok: false, status: 400, errors: ["Selected category does not exist"] };
  }

  try {
    const created = await Product.create(validation.data);
    return { ok: true, status: 201, product: serializeProduct(created.toObject()) };
  } catch (error) {
    return { ok: false, status: 400, errors: [error.message] };
  }
}

export async function updateProduct(id, input) {
  const validation = validateProductInput(input);
  if (!validation.ok) return { ok: false, status: 400, errors: validation.errors };

  await connectToDatabase();
  const duplicate = await Product.findOne({ slug: validation.data.slug, _id: { $ne: id } });
  if (duplicate) {
    return { ok: false, status: 409, errors: [`A product with slug "${validation.data.slug}" already exists`] };
  }
  // category is optional; when present it must be a valid Category id.
  if (validation.data.category) {
    const categoryDoc = await Category.findById(validation.data.category);
    if (!categoryDoc) return { ok: false, status: 400, errors: ["Selected category does not exist"] };
  }

  const updated = await Product.findByIdAndUpdate(id, validation.data, { new: true, runValidators: true });
  if (!updated) return { ok: false, status: 404, errors: ["Product not found"] };
  return { ok: true, status: 200, product: serializeProduct(updated.toObject()) };
}

export async function deleteProduct(id) {
  await connectToDatabase();
  const deleted = await Product.findByIdAndDelete(id);
  if (!deleted) return { ok: false, status: 404, errors: ["Product not found"] };
  return { ok: true, status: 200, product: serializeProduct(deleted.toObject()) };
}

export async function setProductActive(id, isActive) {
  await connectToDatabase();
  const updated = await Product.findByIdAndUpdate(id, { isActive: Boolean(isActive) }, { new: true });
  if (!updated) return { ok: false, status: 404, errors: ["Product not found"] };
  return { ok: true, status: 200, product: serializeProduct(updated.toObject()) };
}

// Serialize a Mongoose doc/lean object to a plain, client-safe shape.
export function serializeProduct(doc) {
  return {
    id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    description: doc.description ?? "",
    price: doc.price,
    ...(doc.compareAtPrice != null ? { compareAtPrice: doc.compareAtPrice } : {}),
    category: doc.category ? String(doc.category) : null,
    variants: (doc.variants || []).map((v) => ({ size: v.size, color: v.color, stock: v.stock })),
    sizes: doc.sizes || [],
    colors: doc.colors || [],
    images: doc.images || [],
    occasion: Array.isArray(doc.occasion) ? doc.occasion.map(String) : [],
    isActive: doc.isActive !== false,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  };
}
