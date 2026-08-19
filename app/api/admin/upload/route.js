// app/api/admin/upload/route.js
// POST /api/admin/upload — admin-only image upload.
// Uploads each image to Cloudinary (persistent cloud storage, survives Vercel
// redeploys) and returns the public HTTPS URLs. When Cloudinary credentials
// are NOT configured (e.g. local dev without env vars), it falls back to
// writing the file to public/uploads/<uuid>.<ext> so the app still works.
// Returns { ok, urls: string[], errors?: string[] }.
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";

// Keep uploads out of the prerender/runtime cache; this is a dynamic mutation.
export const dynamic = "force-dynamic";

const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"]);
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB per file
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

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

// True only when all three Cloudinary env vars are present.
function cloudinaryConfigured() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) return false;
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });
  return true;
}

// Upload an in-memory buffer to Cloudinary, resolve with the secure URL.
function uploadToCloudinary(buffer, ext) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "bfd-app", format: ext, resource_type: "image" },
      (err, result) => {
        if (err) return reject(err);
        if (!result || !result.secure_url) return reject(new Error("Cloudinary returned no URL"));
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}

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

  const useCloud = cloudinaryConfigured();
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
    const buffer = Buffer.from(await file.arrayBuffer());

    try {
      if (useCloud) {
        const url = await uploadToCloudinary(buffer, ext);
        urls.push(url);
      } else {
        // Fallback: local disk (dev only — not persistent on serverless).
        const filename = `${randomUUID()}.${ext}`;
        await mkdir(UPLOAD_DIR, { recursive: true });
        await writeFile(path.join(UPLOAD_DIR, filename), buffer);
        urls.push(`/uploads/${filename}`);
      }
    } catch (err) {
      errors.push(`Upload failed: ${err.message || "unknown error"}`);
    }
  }

  if (urls.length === 0) {
    return Response.json({ ok: false, errors }, { status: 400 });
  }
  return Response.json({ ok: true, urls, errors });
}
