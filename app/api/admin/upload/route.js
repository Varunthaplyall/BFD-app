// app/api/admin/upload/route.js
// POST /api/admin/upload — admin-only image upload.
// Accepts multipart/form-data with one or more `files` (File) fields, writes
// them to public/uploads/<uuid>.<ext>, and returns the public URLs.
// Returns { ok, urls: string[], errors?: string[] }.
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

// Keep uploads out of the prerender/runtime cache; this is a dynamic mutation.
export const dynamic = "force-dynamic";

const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"]);
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB per file
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

export async function POST(req) {
  const gate = await requireAdminApi();
  if (gate.response) return gate.response;

  let form;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ ok: false, errors: ["Expected multipart/form-data"] }, { status: 400 });
  }

  // Collect every File passed under "files" (or a single "file").
  const entries = form.getAll("files");
  if (entries.length === 0 && form.get("file")) entries.push(form.get("file"));
  if (entries.length === 0) {
    return Response.json({ ok: false, errors: ["No files provided"] }, { status: 400 });
  }

  const errors = [];
  const urls = [];
  for (const file of entries) {
    if (typeof file === "string") {
      errors.push("Field 'files' must contain file data");
      continue;
    }
    if (!ALLOWED.has(file.type)) {
      errors.push(`Unsupported type: ${file.type || "unknown"}`);
      continue;
    }
    if (file.size > MAX_BYTES) {
      errors.push(`File too large (${(file.size / 1024 / 1024).toFixed(1)}MB, max 8MB)`);
      continue;
    }
    const ext = extFromType(file.type) || extFromName(file.name) || "bin";
    const filename = `${randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(path.join(UPLOAD_DIR, filename), buffer);
    urls.push(`/uploads/${filename}`);
  }

  if (urls.length === 0) {
    return Response.json({ ok: false, errors }, { status: 400 });
  }
  return Response.json({ ok: true, urls, errors });
}

// Prefer the MIME type (reliable through multipart); fall back to the filename.
const MIME_EXT = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};
function extFromType(type = "") {
  return MIME_EXT[type.toLowerCase()] || "";
}
function extFromName(name = "") {
  const e = name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8);
  return e && e !== "bin" ? e : "";
}
