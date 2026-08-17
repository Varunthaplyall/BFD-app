// app/api/admin/products/[id]/route.js
// GET — fetch one product (admin only)
// PUT — update (admin only)
// DELETE — remove (admin only)
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import { getAdminProduct, updateProduct, deleteProduct, setProductActive } from "@/lib/admin/products.js";

export async function GET(_req, { params }) {
  const gate = await requireAdminApi();
  if (gate.response) return gate.response;

  const { id } = await params;
  const product = await getAdminProduct(id);
  if (!product) return Response.json({ ok: false, errors: ["Product not found"] }, { status: 404 });
  return Response.json({ product });
}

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

  // Lightweight active toggle: PUT /api/admin/products/:id with { isActive }
  if (body && "isActive" in body && !("name" in body)) {
    const result = await setProductActive(id, body.isActive);
    return Response.json(result.ok ? result : { ok: false, errors: result.errors }, { status: result.status });
  }

  const result = await updateProduct(id, body);
  return Response.json(result.ok ? result : { ok: false, errors: result.errors }, { status: result.status });
}

export async function DELETE(_req, { params }) {
  const gate = await requireAdminApi();
  if (gate.response) return gate.response;

  const { id } = await params;
  const result = await deleteProduct(id);
  return Response.json(result.ok ? result : { ok: false, errors: result.errors }, { status: result.status });
}
