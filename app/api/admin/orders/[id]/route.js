// app/api/admin/orders/[id]/route.js
// PUT — update order status (admin only)
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import { updateOrderStatus } from "@/lib/admin/orders.js";

export async function PUT(req, { params }) {
  const gate = await requireAdminApi();
  if (gate.response) return gate.response;

  const { id } = await params;
  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, errors: ["Invalid JSON"] }, { status: 400 });
  }

  const result = await updateOrderStatus(id, body?.status);
  return Response.json(result.ok ? result : { ok: false, errors: result.errors }, { status: result.status });
}
