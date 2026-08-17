// app/api/admin/categories/[id]/route.js
// PUT — update (admin only)
// DELETE — remove (admin only; blocked if products reference it)
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import { updateCategory, deleteCategory } from "@/lib/admin/categories.js";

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

  const result = await updateCategory(id, body);
  return Response.json(result.ok ? result : { ok: false, errors: result.errors }, { status: result.status });
}

export async function DELETE(_req, { params }) {
  const gate = await requireAdminApi();
  if (gate.response) return gate.response;

  const { id } = await params;
  const result = await deleteCategory(id);
  return Response.json(result.ok ? result : { ok: false, errors: result.errors }, { status: result.status });
}
