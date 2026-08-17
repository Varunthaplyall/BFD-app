// app/api/custom-requests/route.js
// POST /api/custom-requests — submit a custom costume request (authenticated).
// Validates client input, then persists. The admin board (Phase 14) reads these.

import { connectToDatabase } from "@/lib/db.js";
import { getSessionUserId } from "@/lib/auth/session-callbacks.js";
import { validateCustomRequest } from "@/lib/custom/validation.js";
import CustomRequest from "@/models/CustomRequest.js";

export async function POST(request) {
  const userId = await getSessionUserId(request);
  if (!userId) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const validation = validateCustomRequest(body);
  if (!validation.ok) {
    return Response.json({ errors: validation.errors }, { status: 400 });
  }

  await connectToDatabase();

  const created = await CustomRequest.create({
    user: userId,
    characterName: body.characterName,
    description: body.description,
    eventType: body.eventType,
    eventDate: body.eventDate ? new Date(body.eventDate) : undefined,
    qty: body.qty,
    ageGroup: body.ageGroup,
    sizeOrMeasurements: body.sizeOrMeasurements,
    budget: body.budget,
    deliveryRequirement: body.deliveryRequirement || "store",
  });

  return Response.json({ requestId: String(created._id) }, { status: 201 });
}
