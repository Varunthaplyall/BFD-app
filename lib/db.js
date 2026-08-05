import mongoose from "mongoose";

// Reuse a single connection across serverless invocations. Vercel keeps the
// module scope warm between requests, so caching the connection (and the
// in-flight connect promise) on the Node global prevents a new connection per
// request, which would otherwise exhaust the Atlas connection pool.
let cached = global.mongoose;
if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Add it to .env.local (see .env.example)."
    );
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    // bufferCommands:false makes queries fail fast instead of silently
    // queueing against a connection that may never come up.
    cached.promise = mongoose.connect(uri, { bufferCommands: false });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    // Drop the rejected promise so the next call retries the connection
    // instead of awaiting a permanently-failed one.
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

export default connectToDatabase;
