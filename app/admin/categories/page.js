// app/admin/categories/page.js — category management
import { requireAdmin } from "@/lib/auth/session-callbacks.js";
import { listCategories } from "@/lib/admin/categories.js";
import CategoryManager from "./_components/CategoryManager.js";

export const metadata = { title: "Admin categories" };

export default async function AdminCategoriesPage() {
  const session = await requireAdmin();
  if (!session) return null;

  const categories = await listCategories({ kind: "category" });
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Categories</h1>
      <CategoryManager categories={categories} />
    </div>
  );
}
