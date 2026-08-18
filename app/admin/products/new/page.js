// app/admin/products/new/page.js
import { requireAdmin } from "@/lib/auth/session-callbacks.js";
import { getCategories, getOccasions } from "@/lib/catalog/categories.js";
import ProductForm from "../_components/ProductForm.js";

export const metadata = { title: "New product" };

export default async function NewProductPage() {
  const session = await requireAdmin();
  if (!session) return null;
  const [categories, occasions] = await Promise.all([getCategories({ kind: "category" }), getOccasions()]);
  if (categories.length === 0) {
    return <p className="text-sm text-zinc-500">Create an occasion (clothing type) first before adding products.</p>;
  }
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">New product</h1>
      <ProductForm categories={categories} occasions={occasions} />
    </div>
  );
}
