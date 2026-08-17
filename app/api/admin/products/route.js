// app/api/admin/products/route.js
// GET /api/admin/products — list (admin only, supports ?search=&page=&pageSize=)
// POST /api/admin/products — create (admin only)
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import { listAdminProducts, createProduct } from "@/lib/admin/products.js";

export async function GET(req) {
  const gate = await requireAdminApi();
  if (gate.response) return gate.response;

  const { searchParams } = new URL(req.url);
  const result = await listAdminProducts({
    search: searchParams.get("search") || "",
    page: Number(searchParams.get("page")) || 1,
    pageSize: Number(searchParams.get("pageSize")) || 20,
  });
  return Response.json(result);
}

export async function POST(req) {
  const gate = await requireAdminApi();
  if (gate.response) return gate.response;

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, errors: ["Invalid JSON"] }, { status: 400 });
  }

  const result = await createProduct(body);
  return Response.json(result.ok ? result : { ok: false, errors: result.errors }, { status: result.status });
}
