// app/api/admin/orders/route.js
// GET — list orders (admin only); ?status=&page=&pageSize=&sort=
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import { listOrders } from "@/lib/admin/orders.js";

export async function GET(req) {
  const gate = await requireAdminApi();
  if (gate.response) return gate.response;

  const { searchParams } = new URL(req.url);
  const result = await listOrders({
    status: searchParams.get("status") || "all",
    page: Number(searchParams.get("page")) || 1,
    pageSize: Number(searchParams.get("pageSize")) || 20,
    sort: searchParams.get("sort") || "newest",
  });
  return Response.json(result);
}
