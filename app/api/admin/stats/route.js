// app/api/admin/stats/route.js
// GET — dashboard rollup (admin only)
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import { getDashboardStats } from "@/lib/admin/stats.js";

export async function GET() {
  const gate = await requireAdminApi();
  if (gate.response) return gate.response;
  const stats = await getDashboardStats();
  return Response.json({ stats });
}
