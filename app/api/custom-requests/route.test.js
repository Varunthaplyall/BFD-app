import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("@/lib/auth/session-callbacks.js", () => ({ getSessionUserId: vi.fn() }));
vi.mock("@/lib/custom/validation.js", () => ({ validateCustomRequest: vi.fn() }));
vi.mock("@/models/CustomRequest.js", () => ({
  default: {
    create: vi.fn(),
  },
}));

import { POST } from "./route.js";
import { getSessionUserId } from "@/lib/auth/session-callbacks.js";
import { validateCustomRequest } from "@/lib/custom/validation.js";
import CustomRequest from "@/models/CustomRequest.js";

function makeReq(body) {
  return { json: async () => body };
}

beforeEach(() => {
  vi.clearAllMocks();
  getSessionUserId.mockResolvedValue("u1");
});

describe("POST /api/custom-requests", () => {
  it("rejects unauthenticated users with 401", async () => {
    getSessionUserId.mockResolvedValue(null);
    const res = await POST(makeReq({}));
    expect(res.status).toBe(401);
  });

  it("returns 400 when validation fails", async () => {
    validateCustomRequest.mockReturnValue({ ok: false, errors: ["characterName is required"] });
    const res = await POST(makeReq({}));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.errors).toContain("characterName is required");
  });

  it("creates a request and returns 201 with the id", async () => {
    validateCustomRequest.mockReturnValue({ ok: true });
    CustomRequest.create.mockResolvedValue({ _id: "req1", characterName: "Krishna" });
    const res = await POST(makeReq({ characterName: "Krishna", eventType: "school", qty: 1 }));
    expect(res.status).toBe(201);
    expect(CustomRequest.create).toHaveBeenCalledWith(
      expect.objectContaining({ user: "u1", characterName: "Krishna", eventType: "school", qty: 1 })
    );
    const json = await res.json();
    expect(json.requestId).toBe("req1");
  });
});
