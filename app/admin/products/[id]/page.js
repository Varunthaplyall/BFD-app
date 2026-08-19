export const dynamic = "force-dynamic";

// app/admin/products/[id]/page.js
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session-callbacks.js";
import { getAdminProduct } from "@/lib/admin/products.js";
import { getOccasions } from "@/lib/catalog/categories.js";
import ProductForm from "../_components/ProductForm.js";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({ params }) {
  const session = await requireAdmin();
  if (!session) return null;

  const { id } = await params;
  const [product, occasions] = await Promise.all([getAdminProduct(id), getOccasions()]);
  if (!product) notFound();

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Edit product</h1>
      <ProductForm product={product} occasions={occasions} />
    </div>
  );
}
