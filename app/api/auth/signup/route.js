import { NextResponse } from "next/server";
import { registerUser } from "@/lib/auth/signup.js";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
  }

  const result = await registerUser(body);
  if (!result.ok) {
    return NextResponse.json({ message: result.message, errors: result.errors }, { status: result.status });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
