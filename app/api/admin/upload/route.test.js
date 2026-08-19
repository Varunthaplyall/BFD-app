import { describe, it, expect, vi, beforeEach } from "vitest";
import { rm } from "node:fs/promises";
import path from "node:path";

vi.mock("@/lib/auth/session-callbacks.js", () => ({
  requireAdminApi: vi.fn(),
}));

import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import { POST } from "./route.js";

const adminGate = { user: { id: "a1", role: "admin" }, response: null };
const forbidden = { user: null, response: Response.json({ message: "Forbidden" }, { status: 403 }) };
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

// Local-disk fallback URLs look like /uploads/<uuid>.<ext>; Cloudinary URLs
// look like https://res.cloudinary.com/.../image/upload/...
const URL_RE = /^(\/uploads\/[0-9a-f-]+\.[a-z0-9]+|https:\/\/res\.cloudinary\.com\/.+)$/;

function fileRequest(files) {
  const fd = new FormData();
  for (const f of files) fd.append("files", f);
  return new Request("http://localhost/api/admin/upload", { method: "POST", body: fd });
}

describe("POST /api/admin/upload", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 403 when not admin", async () => {
    requireAdminApi.mockResolvedValue(forbidden);
    const res = await POST(new Request("http://localhost/api/admin/upload", { method: "POST" }));
    expect(res.status).toBe(403);
  });

  it("rejects when no files are provided", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    const res = await POST(new Request("http://localhost/api/admin/upload", { method: "POST", body: new FormData() }));
    expect(res.status).toBe(400);
  });

  it("writes a valid image and returns its public URL", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    const png = new Blob([Buffer.from([0x89, 0x50, 0x4e, 0x47])], { type: "image/png" });
    const file = new File([png], "costume.png", { type: "image/png" });

    const res = await POST(fileRequest([file]));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.urls).toHaveLength(1);
    expect(data.urls[0]).toMatch(URL_RE);

    // Best-effort cleanup of the local fallback file (no-op on Cloudinary path).
    if (data.urls[0].startsWith("/uploads/")) {
      await rm(path.join(UPLOAD_DIR, path.basename(data.urls[0])), { force: true });
    }
  });
});
