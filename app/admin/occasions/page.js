// app/admin/occasions/page.js — occasion management (DB-backed via Category kind=occasion)
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session-callbacks.js";
import { listCategories } from "@/lib/admin/categories.js";
import OccasionManager from "./_components/OccasionManager.js";

export const metadata = { title: "Admin occasions" };

export default async function AdminOccasionsPage() {
  const session = await requireAdmin();
  if (!session) return null;

  const occasions = await listCategories({ kind: "occasion" });
  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Occasions</h1>
      <p className="mb-6 text-sm text-zinc-500">
        Festivals &amp; events. Each occasion groups products tagged with it — manage them on the{" "}
        <Link href="/admin/products" className="underline">Products</Link> page.
      </p>
      <OccasionManager occasions={occasions} />
    </div>
  );
}
