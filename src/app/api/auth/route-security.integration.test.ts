import "@/test/next-async-local-storage";

import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import mongoose from "mongoose";
import { NextRequest } from "next/server";

import { POST as changePassword } from "@/app/api/auth/change-password/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { POST as refresh } from "@/app/api/auth/refresh/route";
import { ApiError } from "@/lib/api/api-error";
import { JwtService } from "@/lib/auth/jwt";
import AuthService from "@/services/auth/auth.service";
import { createRequestStoreForAPI } from "next/dist/server/async-storage/request-store";
import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external";
import { workUnitAsyncStorage } from "next/dist/server/app-render/work-unit-async-storage.external";

type MongooseCache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };

function useIsolatedDatabaseCache(context: TestContext) {
    const runtime = globalThis as typeof globalThis & { mongooseCache?: MongooseCache };
    const cache = runtime.mongooseCache;
    assert.ok(cache, "db module should initialize its cache before the route is called");
    const previous = { conn: cache.conn, promise: cache.promise };
    cache.conn = mongoose;
    cache.promise = null;
    context.after(() => {
        cache.conn = previous.conn;
        cache.promise = previous.promise;
    });
}

function request(path: string, options: {
    origin?: string;
    fetchSite?: string;
    refreshToken?: string;
    body?: unknown;
} = {}) {
    const headers = new Headers({
        origin: options.origin ?? "https://arazidigitalmedia.com",
        "sec-fetch-site": options.fetchSite ?? "same-origin",
    });
    if (options.refreshToken) headers.set("cookie", `adm_refresh_token=${options.refreshToken}`);
    if (options.body !== undefined) headers.set("content-type", "application/json");

    return new NextRequest(`https://arazidigitalmedia.com${path}`, {
        method: "POST",
        headers,
        ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
}

function inRouteContext<T>(
    req: NextRequest,
    onUpdateCookies: (cookies: string[]) => void,
    run: () => Promise<T>,
) {
    const pathname = req.nextUrl.pathname;
    const requestStore = createRequestStoreForAPI(
        req,
        { pathname, search: req.nextUrl.search },
        { tags: [], expirationsByCacheKind: new Map() },
        onUpdateCookies,
        undefined,
        undefined,
    );
    const workStore = { route: pathname, forceStatic: false };

    return workAsyncStorage.run(workStore as never, () =>
        workUnitAsyncStorage.run(requestStore, run),
    );
}

function refreshCookie(cookies: string[]) {
    const cookie = cookies.find((value) => value.startsWith("adm_refresh_token="));
    assert.ok(cookie, "refresh route must issue the refresh-token cookie");
    return cookie;
}

function refreshCookieValue(cookie: string) {
    const value = cookie.split(";", 1)[0]?.slice("adm_refresh_token=".length);
    assert.ok(value);
    return value;
}

test("logout rejects a foreign Origin without revoking or mutating the session", async (context) => {
    useIsolatedDatabaseCache(context);
    const session = { active: true };
    const revokeSession = context.mock.method(AuthService, "logout", async () => {
        session.active = false;
    });
    const emittedCookies: string[] = [];
    const req = request("/api/auth/logout", {
        origin: "https://attacker.example",
        fetchSite: "cross-site",
        refreshToken: "isolated-old-refresh-token",
    });

    const response = await inRouteContext(req, (cookies) => emittedCookies.push(...cookies), () => logout(req));

    assert.equal(response.status, 403);
    assert.equal(revokeSession.mock.callCount(), 0);
    assert.equal(session.active, true);
    assert.deepEqual(emittedCookies, []);
});

test("change-password rejects a foreign Origin without changing the password or sessions", async (context) => {
    useIsolatedDatabaseCache(context);
    const state = { passwordHash: "fixture-password-hash", activeSessions: 2 };
    const changeUserPassword = context.mock.method(AuthService, "changePassword", async () => {
        state.passwordHash = "mutated-fixture-password-hash";
        state.activeSessions = 0;
    });
    const req = request("/api/auth/change-password", {
        origin: "https://attacker.example",
        fetchSite: "cross-site",
        body: { currentPassword: "fixture-current", newPassword: "FixtureNew1!", confirmPassword: "FixtureNew1!" },
    });

    const response = await inRouteContext(req, () => undefined, () => changePassword(req));

    assert.equal(response.status, 403);
    assert.equal(changeUserPassword.mock.callCount(), 0);
    assert.deepEqual(state, { passwordHash: "fixture-password-hash", activeSessions: 2 });
});

test("refresh rotates the cookie, rejects replay, and keeps the replacement session valid", async (context) => {
    useIsolatedDatabaseCache(context);
    let activeRefreshToken = "fixture-refresh-token-before-rotation";
    let rotation = 0;
    const refreshSession = context.mock.method(AuthService, "refresh", async (presentedToken: string) => {
        if (presentedToken !== activeRefreshToken) {
            throw new ApiError(409, "Refresh token was rotated by another request.");
        }

        rotation += 1;
        activeRefreshToken = `fixture-refresh-token-${rotation}`;
        return {
            accessToken: `fixture-access-token-${rotation}`,
            refreshToken: activeRefreshToken,
            sessionExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
        };
    });
    context.mock.method(JwtService, "getTokenExpiryDate", () => new Date(Date.now() + 60 * 60 * 1000));

    const initialCookieUpdates: string[] = [];
    const firstRequest = request("/api/auth/refresh", {
        refreshToken: "fixture-refresh-token-before-rotation",
        body: { activityAt: new Date().toISOString() },
    });
    const firstResponse = await inRouteContext(
        firstRequest,
        (cookies) => initialCookieUpdates.push(...cookies),
        () => refresh(firstRequest),
    );

    assert.equal(firstResponse.status, 200);
    const rotatedCookie = refreshCookie(initialCookieUpdates);
    const rotatedToken = refreshCookieValue(rotatedCookie);
    assert.equal(rotatedToken, activeRefreshToken);
    assert.match(rotatedCookie, /;\s*HttpOnly(?:;|$)/i);
    assert.match(rotatedCookie, /;\s*SameSite=Lax(?:;|$)/i);
    assert.match(rotatedCookie, /;\s*Path=\/(?:;|$)/i);
    assert.equal(/;\s*Secure(?:;|$)/i.test(rotatedCookie), process.env.NODE_ENV === "production");

    const replayCookieUpdates: string[] = [];
    const replayRequest = request("/api/auth/refresh", {
        refreshToken: "fixture-refresh-token-before-rotation",
        body: { activityAt: new Date().toISOString() },
    });
    const replayResponse = await inRouteContext(
        replayRequest,
        (cookies) => replayCookieUpdates.push(...cookies),
        () => refresh(replayRequest),
    );

    assert.equal(replayResponse.status, 409);
    assert.equal(activeRefreshToken, rotatedToken, "stale replay must not invalidate the replacement session");
    assert.deepEqual(replayCookieUpdates, []);

    const replacementCookieUpdates: string[] = [];
    const replacementRequest = request("/api/auth/refresh", {
        refreshToken: rotatedToken,
        body: { activityAt: new Date().toISOString() },
    });
    const replacementResponse = await inRouteContext(
        replacementRequest,
        (cookies) => replacementCookieUpdates.push(...cookies),
        () => refresh(replacementRequest),
    );

    assert.equal(replacementResponse.status, 200);
    assert.equal(refreshSession.mock.callCount(), 3);
    assert.notEqual(refreshCookieValue(refreshCookie(replacementCookieUpdates)), "fixture-refresh-token-before-rotation");
});
