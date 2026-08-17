// app/admin/page.js — dashboard
import { getDashboardStats } from "@/lib/admin/stats.js";
import { requireAdmin } from "@/lib/auth/session-callbacks.js";
import { formatINR } from "@/lib/format.js";

export const metadata = { title: "Admin dashboard" };

function StatCard({ label, value }) {
  return (
    <div className="rounded-lg border border-black/10 p-4 dark:border-white/15">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

export default async function AdminDashboardPage() {
  const session = await requireAdmin();
  if (!session) return null; // layout guards; this is a type-narrowing fallback

  const stats = await getDashboardStats();

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <StatCard label="Products" value={stats.totalProducts} />
        <StatCard label="Active" value={stats.activeProducts} />
        <StatCard label="Out of stock" value={stats.outOfStockProducts} />
        <StatCard label="Low stock (≤5)" value={stats.lowStockProducts} />
        <StatCard label="Orders" value={stats.totalOrders} />
        <StatCard label="Paid orders" value={stats.paidOrders} />
        <StatCard label="Pending payment" value={stats.pendingPaymentOrders} />
        <StatCard label="Revenue (paid)" value={formatINR(stats.totalRevenue)} />
      </div>
    </div>
  );
}
