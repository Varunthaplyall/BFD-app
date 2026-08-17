// app/api/admin/categories/route.js
// GET — list all categories (admin only)
// POST — create (admin only)
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import { listCategories, createCategory } from "@/lib/admin/categories.js";

export async function GET() {
  const gate = await requireAdminApi();
  if (gate.response) return gate.response;
  const categories = await listCategories();
  return Response.json({ categories });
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

  const result = await createCategory(body);
  return Response.json(result.ok ? result : { ok: false, errors: result.errors }, { status: result.status });
}
