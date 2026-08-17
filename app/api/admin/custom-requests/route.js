// app/api/admin/custom-requests/route.js
// GET /api/admin/custom-requests — list all custom requests (admin only).
// Phase 14 will add filtering/pagination; for now return newest-first.

import { connectToDatabase } from "@/lib/db.js";
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import CustomRequest from "@/models/CustomRequest.js";

export async function GET() {
  const admin = await requireAdminApi();
  if (admin.response) return admin.response;

  await connectToDatabase();
  const requests = await CustomRequest.find({}).sort({ createdAt: -1 }).lean();
  return Response.json({ requests });
}
