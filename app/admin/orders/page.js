// app/admin/orders/page.js — order management
import { requireAdmin } from "@/lib/auth/session-callbacks.js";
import { listOrders } from "@/lib/admin/orders.js";
import { formatINR } from "@/lib/format.js";
import OrderList from "./_components/OrderList.js";

export const metadata = { title: "Admin orders" };

const STATUS_OPTIONS = ["placed", "processing", "shipped", "delivered", "cancelled"];

export default async function AdminOrdersPage() {
  const session = await requireAdmin();
  if (!session) return null;

  const result = await listOrders({ status: "all", page: 1, pageSize: 100 });
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Orders</h1>
      <OrderList orders={result.items} statusOptions={STATUS_OPTIONS} formatINR={formatINR} />
    </div>
  );
}
