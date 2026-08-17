import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth/session-callbacks.js", () => ({
  requireAdminApi: vi.fn(),
}));
vi.mock("@/lib/admin/products.js", () => ({
  listAdminProducts: vi.fn(),
  createProduct: vi.fn(),
  getAdminProduct: vi.fn(),
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
  setProductActive: vi.fn(),
}));

import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import * as products from "@/lib/admin/products.js";
import { GET as listProducts, POST as createProductRoute } from "./route.js";
import {
  GET as getProduct,
  PUT as updateProductRoute,
  DELETE as deleteProductRoute,
} from "./[id]/route.js";

const adminGate = { user: { id: "a1", role: "admin" }, response: null };
const forbidden = { user: null, response: Response.json({ message: "Forbidden" }, { status: 403 }) };

describe("GET /api/admin/products", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 403 when not admin", async () => {
    requireAdminApi.mockResolvedValue(forbidden);
    const res = await listProducts(new Request("http://localhost/api/admin/products"));
    expect(res.status).toBe(403);
  });

  it("lists products with parsed query", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    products.listAdminProducts.mockResolvedValue({ items: [], total: 0 });
    const res = await listProducts(new Request("http://localhost/api/admin/products?search=tee&page=2"));
    expect(res.status).toBe(200);
    expect(products.listAdminProducts).toHaveBeenCalledWith({ search: "tee", page: 2, pageSize: 20 });
  });
});

describe("POST /api/admin/products", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 403 when not admin", async () => {
    requireAdminApi.mockResolvedValue(forbidden);
    const res = await createProductRoute(new Request("http://localhost/api/admin/products", { method: "POST", body: "{}" }));
    expect(res.status).toBe(403);
  });

  it("returns 400 on bad JSON", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    const res = await createProductRoute(new Request("http://localhost/api/admin/products", { method: "POST", body: "not json" }));
    expect(res.status).toBe(400);
  });

  it("creates with mapped status", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    products.createProduct.mockResolvedValue({ ok: true, status: 201, product: { id: "p1" } });
    const res = await createProductRoute(new Request("http://localhost/api/admin/products", { method: "POST", body: JSON.stringify({ name: "X" }) }));
    expect(res.status).toBe(201);
  });
});

describe("GET /api/admin/products/[id]", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 404 when missing", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    products.getAdminProduct.mockResolvedValue(null);
    const res = await getProduct(new Request("http://localhost/x"), { params: Promise.resolve({ id: "p1" }) });
    expect(res.status).toBe(404);
  });

  it("returns product when found", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    products.getAdminProduct.mockResolvedValue({ id: "p1" });
    const res = await getProduct(new Request("http://localhost/x"), { params: Promise.resolve({ id: "p1" }) });
    expect(res.status).toBe(200);
  });
});

describe("PUT /api/admin/products/[id]", () => {
  beforeEach(() => vi.clearAllMocks());

  it("toggles isActive via setProductActive", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    products.setProductActive.mockResolvedValue({ ok: true, status: 200, product: { id: "p1", isActive: false } });
    const res = await updateProductRoute(new Request("http://localhost/x", { method: "PUT", body: JSON.stringify({ isActive: false }) }), { params: Promise.resolve({ id: "p1" }) });
    expect(res.status).toBe(200);
    expect(products.setProductActive).toHaveBeenCalledWith("p1", false);
  });

  it("updates full product otherwise", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    products.updateProduct.mockResolvedValue({ ok: true, status: 200, product: { id: "p1" } });
    const res = await updateProductRoute(new Request("http://localhost/x", { method: "PUT", body: JSON.stringify({ name: "New" }) }), { params: Promise.resolve({ id: "p1" }) });
    expect(res.status).toBe(200);
    expect(products.updateProduct).toHaveBeenCalled();
  });
});

describe("DELETE /api/admin/products/[id]", () => {
  beforeEach(() => vi.clearAllMocks());

  it("deletes and maps status", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    products.deleteProduct.mockResolvedValue({ ok: true, status: 200 });
    const res = await deleteProductRoute(new Request("http://localhost/x"), { params: Promise.resolve({ id: "p1" }) });
    expect(res.status).toBe(200);
  });
});
