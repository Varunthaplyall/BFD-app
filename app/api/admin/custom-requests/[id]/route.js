// app/api/admin/custom-requests/[id]/route.js
// PATCH /api/admin/custom-requests/[id] — update a custom request's status and
// admin fields (quotation, finalPrice, adminNotes). Admin only.

import { connectToDatabase } from "@/lib/db.js";
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import CustomRequest from "@/models/CustomRequest.js";

const STATUSES = [
  "New", "Reviewing", "Contacted", "QuotationSent", "Approved",
  "InProduction", "Ready", "Delivered", "Completed", "Cancelled",
];

export async function PATCH(request, { params }) {
  const admin = await requireAdminApi();
  if (admin.response) return admin.response;

  const { id } = await params;
  const body = await request.json();

  if (body.status !== undefined && !STATUSES.includes(body.status)) {
    return Response.json({ errors: ["invalid status"] }, { status: 400 });
  }

  await connectToDatabase();
  const doc = await CustomRequest.findById(id);
  if (!doc) {
    return Response.json({ message: "Not found" }, { status: 404 });
  }

  if (body.status !== undefined) doc.status = body.status;
  if (body.quotation !== undefined) doc.quotation = body.quotation;
  if (body.finalPrice !== undefined) doc.finalPrice = body.finalPrice;
  if (body.adminNotes !== undefined) doc.adminNotes = body.adminNotes;

  await doc.save();
  return Response.json({ status: doc.status, requestId: String(doc._id) });
}
