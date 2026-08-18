import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db.js", () => ({ connectToDatabase: vi.fn(async () => {}) }));
vi.mock("../../models/Category.js", () => ({ default: { find: vi.fn() } }));

import { getCategories } from "./categories.js";
import Category from "../../models/Category.js";

describe("getCategories", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns all categories sorted by slug", async () => {
    Category.find.mockReturnValue({
      sort: () => ({
        lean: async () => [
          { slug: "jeans", name: "Jeans", description: "Denim." },
          { slug: "shirts", name: "Shirts", description: "Shirts." },
        ],
      }),
    });
    const cats = await getCategories();
    expect(Category.find).toHaveBeenCalledWith({});
    expect(cats).toEqual([
      { slug: "jeans", name: "Jeans", description: "Denim.", kind: "category", parent: null, image: null },
      { slug: "shirts", name: "Shirts", description: "Shirts.", kind: "category", parent: null, image: null },
    ]);
  });
});