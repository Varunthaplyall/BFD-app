// app/admin/categories/page.js — occasion (clothing-type) management
import { requireAdmin } from "@/lib/auth/session-callbacks.js";
import { listCategories } from "@/lib/admin/categories.js";
import CategoryManager from "./_components/CategoryManager.js";

export const metadata = { title: "Admin occasions" };

export default async function AdminCategoriesPage() {
  const session = await requireAdmin();
  if (!session) return null;

  const categories = await listCategories({ kind: "category" });
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Occasions</h1>
      <p className="mb-6 text-sm text-zinc-500">
        Clothing-type occasions (e.g. Jackets, Jeans). These are the product groupings shown in the store filters.
      </p>
      <CategoryManager categories={categories} />
    </div>
  );
}
