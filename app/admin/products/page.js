export const dynamic = "force-dynamic";

// app/admin/products/page.js — product list (server component)
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session-callbacks.js";
import { listAdminProducts } from "@/lib/admin/products.js";
import { getOccasions } from "@/lib/catalog/categories.js";
import { formatINR } from "@/lib/format.js";
import ProductTable from "./_components/ProductTable.js";

export const metadata = { title: "Admin products" };

export default async function AdminProductsPage() {
  const session = await requireAdmin();
  if (!session) return null;

  const [result, occasions] = await Promise.all([
    listAdminProducts({ page: 1, pageSize: 100 }),
    getOccasions(),
  ]);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Products</h1>
        <Link href="/admin/products/new" className="rounded-full bg-brand px-4 py-2 text-sm font-medium text-white">
          New product
        </Link>
      </div>
      <ProductTable products={result.items} occasions={occasions} />
    </div>
  );
}
