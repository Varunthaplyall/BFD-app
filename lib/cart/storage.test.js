import { describe, it, expect, vi, afterEach } from "vitest";
import { loadCart, saveCart } from "./storage.js";

describe("cart storage", () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("round-trips a cart through localStorage", () => {
    const cart = [{ productId: "p1", size: "M", color: "black", qty: 2 }];
    saveCart(cart);
    expect(loadCart()).toEqual(cart);
  });

  it("returns an empty array when nothing is stored", () => {
    expect(loadCart()).toEqual([]);
  });

  it("returns an empty array when stored JSON is corrupt", () => {
    localStorage.setItem("bfd-cart", "not-json{{");
    expect(loadCart()).toEqual([]);
  });

  it("returns an empty array when the stored value is not an array", () => {
    localStorage.setItem("bfd-cart", JSON.stringify({ nope: true }));
    expect(loadCart()).toEqual([]);
  });

  it("returns an empty array when window is unavailable (SSR)", () => {
    vi.stubGlobal("window", undefined);
    expect(loadCart()).toEqual([]);
  });

  it("does not throw when localStorage writes fail", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    expect(() => saveCart([{ qty: 1 }])).not.toThrow();
  });

  it("does not write when window is unavailable (SSR)", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    vi.stubGlobal("window", undefined);
    saveCart([{ qty: 1 }]);
    expect(setItem).not.toHaveBeenCalled();
  });
});