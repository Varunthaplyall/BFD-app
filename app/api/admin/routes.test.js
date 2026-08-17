import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/auth/session-callbacks.js", () => ({ requireAdminApi: vi.fn() }));
vi.mock("@/lib/admin/categories.js", () => ({
  listCategories: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
}));
vi.mock("@/lib/admin/orders.js", () => ({
  listOrders: vi.fn(),
  updateOrderStatus: vi.fn(),
}));
vi.mock("@/lib/admin/stats.js", () => ({ getDashboardStats: vi.fn() }));

import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import * as categories from "@/lib/admin/categories.js";
import * as orders from "@/lib/admin/orders.js";
import { getDashboardStats } from "@/lib/admin/stats.js";
import { GET as listCategories, POST as createCategoryRoute } from "./categories/route.js";
import { PUT as updateCategoryRoute, DELETE as deleteCategoryRoute } from "./categories/[id]/route.js";
import { GET as listOrdersRoute } from "./orders/route.js";
import { PUT as updateOrderRoute } from "./orders/[id]/route.js";
import { GET as getStats } from "./stats/route.js";

const adminGate = { user: { id: "a1", role: "admin" }, response: null };
const forbidden = { user: null, response: Response.json({ message: "Forbidden" }, { status: 403 }) };

describe("categories routes", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists categories (admin)", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    categories.listCategories.mockResolvedValue([{ id: "c1" }]);
    const res = await listCategories(new Request("http://localhost/x"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.categories).toHaveLength(1);
  });

  it("creates category, 403 when not admin", async () => {
    requireAdminApi.mockResolvedValue(forbidden);
    const res = await createCategoryRoute(new Request("http://localhost/x", { method: "POST", body: "{}" }));
    expect(res.status).toBe(403);
  });

  it("updates category", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    categories.updateCategory.mockResolvedValue({ ok: true, status: 200 });
    const res = await updateCategoryRoute(new Request("http://localhost/x", { method: "PUT", body: "{}" }), { params: Promise.resolve({ id: "c1" }) });
    expect(res.status).toBe(200);
  });

  it("deletes category and maps 409", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    categories.deleteCategory.mockResolvedValue({ ok: false, status: 409, errors: ["blocked"] });
    const res = await deleteCategoryRoute(new Request("http://localhost/x"), { params: Promise.resolve({ id: "c1" }) });
    expect(res.status).toBe(409);
  });
});

describe("orders routes", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists orders with status filter", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    orders.listOrders.mockResolvedValue({ items: [], total: 0 });
    const res = await listOrdersRoute(new Request("http://localhost/api/admin/orders?status=placed"));
    expect(res.status).toBe(200);
    expect(orders.listOrders).toHaveBeenCalledWith({ status: "placed", page: 1, pageSize: 20, sort: "newest" });
  });

  it("updates order status", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    orders.updateOrderStatus.mockResolvedValue({ ok: true, status: 200 });
    const res = await updateOrderRoute(new Request("http://localhost/x", { method: "PUT", body: JSON.stringify({ status: "shipped" }) }), { params: Promise.resolve({ id: "o1" }) });
    expect(res.status).toBe(200);
    expect(orders.updateOrderStatus).toHaveBeenCalledWith("o1", "shipped");
  });
});

describe("stats route", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns dashboard stats", async () => {
    requireAdminApi.mockResolvedValue(adminGate);
    getDashboardStats.mockResolvedValue({ totalProducts: 1 });
    const res = await getStats(new Request("http://localhost/x"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.stats.totalProducts).toBe(1);
  });
});
