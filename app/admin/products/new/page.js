export const dynamic = "force-dynamic";

// app/admin/products/new/page.js
import { requireAdmin } from "@/lib/auth/session-callbacks.js";
import { getOccasions } from "@/lib/catalog/categories.js";
import ProductForm from "../_components/ProductForm.js";

export const metadata = { title: "New product" };

export default async function NewProductPage() {
  const session = await requireAdmin();
  if (!session) return null;
  const occasions = await getOccasions();
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">New product</h1>
      <ProductForm occasions={occasions} />
    </div>
  );
}
