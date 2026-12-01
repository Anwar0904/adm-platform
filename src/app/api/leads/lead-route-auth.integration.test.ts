import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import mongoose, { Types } from "mongoose";
import { NextRequest } from "next/server";

import { POST } from "@/app/api/leads/route";
import { PERMISSIONS } from "@/constants/permissions";
import { JwtService } from "@/lib/auth/jwt";
import { User } from "@/models/user.model";
import SessionRepository from "@/repositories/session.repository";

type MongooseCache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };

function request(token?: string) {
  return new NextRequest("https://adm-preview.example/api/leads", {
    method: "POST",
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body: JSON.stringify({ fullName: "Synthetic Lead", email: "lead@example.invalid", message: "Synthetic protected API test." }),
  });
}

test("POST /api/leads remains 401 for anonymous users and 403 without lead.create", async (context: TestContext) => {
  const runtime = globalThis as typeof globalThis & { mongooseCache?: MongooseCache };
  const cache = runtime.mongooseCache;
  assert.ok(cache, "db module initializes its connection cache");
  const previousCache = { conn: cache.conn, promise: cache.promise };
  cache.conn = mongoose;
  cache.promise = null;
  context.after(() => {
    cache.conn = previousCache.conn;
    cache.promise = previousCache.promise;
  });

  const originalError = console.error;
  console.error = () => undefined;
  try {
    const anonymousResponse = await POST(request());
    assert.equal(anonymousResponse.status, 401);

    const userId = new Types.ObjectId();
    const sessionId = new Types.ObjectId();
    context.mock.method(JwtService, "verifyAccessToken", () => ({
      userId: userId.toString(), sub: userId.toString(), sid: sessionId.toString(),
    }) as never);
    context.mock.method(SessionRepository, "findActiveSessionById", async () => ({
      _id: sessionId, user: userId, isRevoked: false,
    }) as never);
    context.mock.method(User, "findById", () => ({
      populate: () => ({
        select: async () => ({
          _id: userId,
          status: "active",
          isDeleted: false,
          role: { name: "staging_viewer", permissions: [PERMISSIONS.LEAD_READ] },
        }),
      }),
    }) as never);

    const deniedResponse = await POST(request("synthetic-test-token"));
    assert.equal(deniedResponse.status, 403);
  } finally {
    console.error = originalError;
  }
});
