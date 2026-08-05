import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock mongoose so the connection path is exercised without a real database.
vi.mock("mongoose", () => ({
  default: { connect: vi.fn() },
}));

import mongoose from "mongoose";
import { connectToDatabase } from "./db.js";

describe("connectToDatabase", () => {
  beforeEach(() => {
    // db.js caches on global.mongoose (a shared object reference); reset its
    // slots between tests rather than reassigning, so the module keeps pointing
    // at the same cache it captured at import time.
    global.mongoose.conn = null;
    global.mongoose.promise = null;
    vi.clearAllMocks();
    delete process.env.MONGODB_URI;
  });

  it("throws when MONGODB_URI is not set", async () => {
    await expect(connectToDatabase()).rejects.toThrow(/MONGODB_URI/);
    expect(mongoose.connect).not.toHaveBeenCalled();
  });

  it("connects once and reuses the cached connection", async () => {
    process.env.MONGODB_URI = "mongodb://localhost/test";
    const fakeConn = { name: "fake" };
    mongoose.connect.mockResolvedValue(fakeConn);

    const first = await connectToDatabase();
    const second = await connectToDatabase();

    expect(first).toBe(fakeConn);
    expect(second).toBe(fakeConn);
    expect(mongoose.connect).toHaveBeenCalledTimes(1);
    expect(mongoose.connect).toHaveBeenCalledWith("mongodb://localhost/test", {
      bufferCommands: false,
    });
    expect(global.mongoose.conn).toBe(fakeConn);
  });

  it("clears the cached promise so a failed connection can be retried", async () => {
    process.env.MONGODB_URI = "mongodb://localhost/test";
    mongoose.connect.mockRejectedValueOnce(new Error("connection refused"));

    await expect(connectToDatabase()).rejects.toThrow(/connection refused/);
    expect(global.mongoose.promise).toBeNull();

    const fakeConn = { name: "fake" };
    mongoose.connect.mockResolvedValueOnce(fakeConn);
    await expect(connectToDatabase()).resolves.toBe(fakeConn);
    expect(mongoose.connect).toHaveBeenCalledTimes(2);
  });

  it("dedupes concurrent calls into a single in-flight connection", async () => {
    process.env.MONGODB_URI = "mongodb://localhost/test";
    const fakeConn = { name: "fake" };
    mongoose.connect.mockResolvedValue(fakeConn);

    // Both calls start before the first resolves, so the second must reuse the
    // in-flight promise instead of opening a second connection.
    const [a, b] = await Promise.all([
      connectToDatabase(),
      connectToDatabase(),
    ]);

    expect(a).toBe(fakeConn);
    expect(b).toBe(fakeConn);
    expect(mongoose.connect).toHaveBeenCalledTimes(1);
  });

  it("initializes the global cache with conn and promise slots", () => {
    expect(global.mongoose).toBeTypeOf("object");
    expect(global.mongoose).toHaveProperty("conn");
    expect(global.mongoose).toHaveProperty("promise");
  });
});
