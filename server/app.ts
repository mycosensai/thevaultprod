/**
 * HTTP application shared by Cloudflare Pages (functions/[[path]].ts) and the
 * Vercel catch-all (api/[...route].ts). Route paths, methods, and responses
 * stay on this one app.
 */
import { Hono } from "hono";
import type { Context } from "hono";
import { cors } from "hono/cors";
import { trimTrailingSlash } from "hono/trailing-slash";
import { fetchRequestHandler, type FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";

import { appRouter } from "./router.js";
import { createContext } from "./context.js";
import { getDb, setDb } from "./queries/connection.js";
import { blockchainCerts } from "../db/schema.js";
import { eq } from "drizzle-orm";
import { setCloudflareEnv, assertAppSecretConfigured } from "./lib/env.js";
import { handleOAuthCallback } from "./oauth-handlers.js";
import type { OAuthProvider } from "./oauth-providers.js";
import { checkRateLimit, getClientIP, getSecurityHeaders, getCorsConfig, publicAuthMessage } from "./security.js";
import type { D1Like } from "./security.js";
import { walletConnectProjectIdOrEmpty } from "../contracts/walletconnect.js";
import { walletConnectConfigResponse } from "./lib/wallet-connect-config.js";
import { isTarpitCollection, serveBackupKeysPage, serveTarpit } from "./honeypot-http.js";
import type { HoneypotEnv } from "./lib/honeypot.js";

declare global {
  var __cfExecCtx: { waitUntil?: (promise: Promise<unknown>) => void } | undefined;
}

type Env = Record<string, unknown>;

interface D1Prepared {
  bind(...values: unknown[]): {
    run(): Promise<{ meta?: { changes?: number } } | undefined>;
    first<T = unknown>(): Promise<T | null>;
    all(): Promise<unknown>;
  };
  first<T = unknown>(): Promise<T | null>;
}

interface D1Binding extends D1Like {
  prepare(sql: string): D1Prepared & ReturnType<D1Like["prepare"]>;
}

type AuthInput = {
  name?: string;
  email?: string;
  password?: string;
};

type StripeEvent = {
  id?: string;
  type?: string;
  data?: {
    object?: Record<string, unknown>;
  };
};

const STRIPE_WEBHOOK_TOLERANCE_SECONDS = 300;
const STRIPE_ALLOWED_EVENTS = new Set([
  "checkout.session.completed",
  "payment_intent.succeeded",
  "payment_intent.payment_failed",
  "charge.refunded",
]);

function getD1(env: Env): D1Binding | undefined {
  const db = env.DB || env.thevault;
  if (!db || typeof db !== "object") return undefined;
  return db as D1Binding;
}

function getRequestContext(c: Context<{ Bindings: Env }>) {
  return {
    req: c.req.raw,
    resHeaders: new Headers(),
  } as const;
}

function applyContextCookies(response: Response, resHeaders: Headers): Response {
  const cookies = typeof resHeaders.getSetCookie === "function" ? resHeaders.getSetCookie() : [];
  for (const cookie of cookies) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}

function getEnvString(env: Env, name: string): string {
  const value = env[name];
  return typeof value === "string" ? value : "";
}

function parseStripeSignature(header: string): { timestamp: number; signatures: string[] } {
  const parts = header.split(",").map((part) => part.trim());
  const timestampPart = parts.find((part) => part.startsWith("t="));
  const signatures = parts
    .filter((part) => part.startsWith("v1="))
    .map((part) => part.slice(3))
    .filter(Boolean);

  const timestamp = Number(timestampPart?.slice(2));
  return { timestamp, signatures };
}

function hexToBytes(hex: string): Uint8Array {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) return new Uint8Array();
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function verifyStripeSignature(rawBody: string, signatureHeader: string, signingSecret: string) {
  const { timestamp, signatures } = parseStripeSignature(signatureHeader);
  if (!timestamp || signatures.length === 0) return { ok: false, error: "Invalid Stripe signature header" };

  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > STRIPE_WEBHOOK_TOLERANCE_SECONDS) {
    return { ok: false, error: "Stripe webhook timestamp outside tolerance" };
  }

  const expected = await hmacSha256Hex(signingSecret, `${timestamp}.${rawBody}`);
  const expectedBytes = hexToBytes(expected);
  const matched = signatures.some((sig) => timingSafeEqual(expectedBytes, hexToBytes(sig)));

  return matched ? { ok: true } : { ok: false, error: "Stripe signature verification failed" };
}

export const app = new Hono<{ Bindings: Env }>();

app.use(async (c, next) => {
  setCloudflareEnv(c.env);
  globalThis.__cfExecCtx = c.executionCtx;

  const db = getD1(c.env);
  if (db) {
    setDb(db);
  }

  assertAppSecretConfigured();

  await next();
});

app.use(async (c, next) => {
  await next();
  const headers = getSecurityHeaders();
  for (const [key, value] of Object.entries(headers)) {
    c.header(key, value);
  }
});

app.use("/api/*", cors(getCorsConfig()));

app.use(trimTrailingSlash());

app.use("/api/*", async (c, next) => {
  if (c.req.path === "/api/stripe/webhook") {
    await next();
    return;
  }

  const isHoneypot =
    c.req.path === "/api/internal-backup-keys" || c.req.path.startsWith("/api/v1/internal/");
  const isAuth =
    c.req.path.includes("/api/auth/") ||
    c.req.path.includes("/api/oauth/callback/") ||
    c.req.path.includes("localAuth.login") ||
    c.req.path.includes("localAuth.register") ||
    c.req.path.includes("oauth.initiate") ||
    c.req.path.includes("oauth.callback");

  // Separate counters so tarpit traffic cannot fill the login bucket, and
  // ordinary API calls cannot fill it either. The honeypot cap stays lower
  // because each response also sleeps.
  const config = isHoneypot
    ? { maxRequests: 10, windowMs: 60_000, keyGenerator: (req: Request) => `honeypot:${getClientIP(req)}` }
    : isAuth
      ? { maxRequests: 5, windowMs: 60_000, keyGenerator: (req: Request) => `auth:${getClientIP(req)}` }
      : undefined;
  const result = await checkRateLimit(c.req.raw, config, getD1(c.env));

  if (!result.allowed) {
    return c.json(
      {
        ok: false,
        error: "Too many requests",
        retryAfter: Math.max(0, Math.ceil((result.resetAt - Date.now()) / 1000)),
      },
      429,
    );
  }

  await next();
});

app.get("/api/public-config", (c) => {
  const walletConnectProjectId = walletConnectProjectIdOrEmpty(c.env.WALLETCONNECT_PROJECT_ID);
  return c.json({
    walletConnectEnabled: walletConnectProjectId.length > 0,
    walletConnectProjectId,
  });
});

app.get("/api/wallet-connect-config", (c) => walletConnectConfigResponse(c.env));

app.get("/api/health", (c) =>
  c.json({
    ok: true,
    status: "ok",
    version: "v3.0.0",
    database: getD1(c.env) ? "bound" : "missing",
    timestamp: new Date().toISOString(),
  }),
);

app.get("/api/db/health", async (c) => {
  const db = getD1(c.env);

  if (!db) {
    return c.json({ ok: false, error: "D1 binding missing" }, 500);
  }

  try {
    await db.prepare("SELECT 1 as ok").first();
    return c.json({ ok: true });
  } catch {
    return c.json({ ok: false, error: "D1 query failed" }, 500);
  }
});

app.post("/api/stripe/webhook", async (c) => {
  const db = getD1(c.env);
  if (!db) return c.json({ ok: false, error: "D1 binding missing" }, 500);

  const signingSecret = getEnvString(c.env, "STRIPE_WEBHOOK_SECRET");
  if (!signingSecret) return c.json({ ok: false, error: "Stripe webhook secret missing" }, 500);

  const signatureHeader = c.req.header("Stripe-Signature") || "";
  if (!signatureHeader) return c.json({ ok: false, error: "Missing Stripe-Signature header" }, 400);

  const rawBody = await c.req.text();
  const verified = await verifyStripeSignature(rawBody, signatureHeader, signingSecret);
  if (!verified.ok) return c.json({ ok: false, error: verified.error }, 400);

  let event: StripeEvent;
  try {
    event = JSON.parse(rawBody) as StripeEvent;
  } catch {
    return c.json({ ok: false, error: "Invalid JSON payload" }, 400);
  }

  if (!event.id || !event.type) return c.json({ ok: false, error: "Invalid Stripe event" }, 400);

  const claimed = await db
    .prepare(
      "INSERT INTO webhook_events (id, provider, event_type, processed_at, metadata) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING",
    )
    .bind(event.id, "stripe", event.type, Date.now(), JSON.stringify({ pending: true }))
    .run();
  if (!claimed?.meta?.changes) {
    return c.json({ ok: true, duplicate: true, eventId: event.id });
  }

  if (!STRIPE_ALLOWED_EVENTS.has(event.type)) {
    await db
      .prepare("UPDATE webhook_events SET metadata = ? WHERE id = ?")
      .bind(JSON.stringify({ ignored: true, processed_at: Date.now() }), event.id)
      .run();
    return c.json({ ok: true, ignored: true, type: event.type });
  }

  const object = event.data?.object || {};
  const sessionId = typeof object.id === "string" ? object.id : "";

  if (event.type === "checkout.session.completed" && sessionId) {
    await db.prepare("UPDATE stripe_sessions SET status = ? WHERE session_id = ?").bind("completed", sessionId).run();
    const session = await db
      .prepare("SELECT listing_id FROM stripe_sessions WHERE session_id = ? LIMIT 1")
      .bind(sessionId)
      .first<{ listing_id: number }>();
    if (session?.listing_id) {
      await db
        .prepare("UPDATE listings SET status = ? WHERE id = ? AND status != ?")
        .bind("sold", session.listing_id, "sold")
        .run();
    }
  }

  if (event.type === "payment_intent.payment_failed" && sessionId) {
    await db.prepare("UPDATE stripe_sessions SET status = ? WHERE session_id = ?").bind("failed", sessionId).run();
  }

  await db
    .prepare("UPDATE webhook_events SET metadata = ? WHERE id = ?")
    .bind(JSON.stringify({ sessionId, processed_at: Date.now() }), event.id)
    .run();

  return c.json({ ok: true, eventId: event.id, type: event.type });
});

function parseOAuthProvider(value: string): OAuthProvider | null {
  switch (value) {
    case "google":
    case "x":
    case "github":
      return value;
    default:
      return null;
  }
}

app.get("/api/oauth/callback/:provider", async (c) => {
  const provider = parseOAuthProvider(c.req.param("provider"));
  if (!provider) return c.json({ ok: false, error: "Unknown OAuth provider" }, 400);
  return handleOAuthCallback(c, provider);
});

app.post("/api/auth/register", async (c) => {
  let input: AuthInput;
  try {
    input = await c.req.json<AuthInput>();
  } catch {
    return c.json({ ok: false, error: "Invalid request body" }, 400);
  }

  const context = getRequestContext(c);
  try {
    const caller = appRouter.createCaller(await createContext(context as FetchCreateContextFnOptions));
    const result = await caller.localAuth.register({
      name: String(input.name || ""),
      email: String(input.email || ""),
      password: String(input.password || ""),
    });
    return applyContextCookies(c.json({ ok: true, ...result }), context.resHeaders);
  } catch (error) {
    return c.json({ ok: false, error: publicAuthMessage(error) }, 400);
  }
});

app.post("/api/auth/login", async (c) => {
  let input: AuthInput;
  try {
    input = await c.req.json<AuthInput>();
  } catch {
    return c.json({ ok: false, error: "Invalid request body" }, 400);
  }

  const context = getRequestContext(c);
  try {
    const caller = appRouter.createCaller(await createContext(context as FetchCreateContextFnOptions));
    const result = await caller.localAuth.login({
      email: String(input.email || ""),
      password: String(input.password || ""),
    });
    return applyContextCookies(c.json({ ok: true, ...result }), context.resHeaders);
  } catch (error) {
    return c.json({ ok: false, error: publicAuthMessage(error) }, 400);
  }
});

async function handleTRPC(c: Context<{ Bindings: Env }>) {
  try {
    return await fetchRequestHandler({
      endpoint: "/api/trpc",
      req: c.req.raw,
      router: appRouter,
      createContext,
      onError: (opts) => {
        console.error(`[tRPC] ${opts.error.code} | ${opts.path} | ${opts.error.message}`);
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[tRPC Handler Error]", message);
    return c.json({ error: "Internal server error" }, 500);
  }
}

app.all("/api/trpc", handleTRPC);
app.all("/api/trpc/*", handleTRPC);

app.all("/api/v1/internal/:collection", (c) => {
  const collection = c.req.param("collection");
  if (!isTarpitCollection(collection)) {
    return c.json({ error: "API route not found", path: c.req.path }, 404);
  }
  return serveTarpit(collection, c.req.raw, c.env as HoneypotEnv, c.executionCtx?.waitUntil?.bind(c.executionCtx));
});

app.all("/internal-backup-keys", (c) =>
  serveBackupKeysPage(c.req.raw, c.env as HoneypotEnv, c.executionCtx?.waitUntil?.bind(c.executionCtx)),
);

app.all("/api/internal-backup-keys", (c) =>
  serveBackupKeysPage(c.req.raw, c.env as HoneypotEnv, c.executionCtx?.waitUntil?.bind(c.executionCtx)),
);

// Legacy REST alias for certificate lookups. Older links, QR codes, and
// token metadata still call /api/certificates/legacy/<number>; the number is
// a blockchain_certs id, but some legacy callers use the listing id instead
// (certificate 1's own metadata URI names its listing, 115), so fall back to
// a listing_id match before answering 404. The payload matches the public
// shape served by the blockchain.getById tRPC query.
app.get("/api/certificates/legacy/:id", async (c) => {
  const rawId = c.req.param("id");
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: "Invalid certificate id", id: rawId }, 400);
  }
  try {
    const db = getDb();
    const [byId] = await db.select().from(blockchainCerts).where(eq(blockchainCerts.id, id)).limit(1);
    const row =
      byId ??
      (await db.select().from(blockchainCerts).where(eq(blockchainCerts.listingId, id)).limit(1))[0];
    if (!row) {
      return c.json({ error: "Certificate not found", id }, 404);
    }
    return c.json({
      ...row,
      verificationUrl: `https://thevaultdfw.win/listing/${row.listingId}`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[Legacy Certificate Lookup Error]", message);
    return c.json({ error: "Certificate lookup failed" }, 500);
  }
});

app.all("/api/*", (c) => c.json({ error: "API route not found", path: c.req.path }, 404));

export function handlePagesRequest(context: {
  request: Request;
  env: Env;
}): Response | Promise<Response> {
  return app.fetch(context.request, context.env, context as never);
}
