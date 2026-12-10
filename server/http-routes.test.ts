import { afterEach, describe, expect, it } from "vitest";
import { onRequest as backupKeys } from "../functions/internal-backup-keys.js";
import { onRequest as tarpitKeys } from "../functions/api/v1/internal/keys.js";
import { onRequestGet as walletConnect } from "../functions/api/wallet-connect-config.js";
import { onRequest } from "../functions/[[path]].js";
import { fetch as vercelFetch } from "../api/[...route].js";
import { resetCloudflareEnv } from "./lib/env.js";

const APP_SECRET = "p".repeat(32);
const STRIPE_SECRET = "whsec_test_secret";

function nodeEnv(): Record<string, string | undefined> {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  if (!proc?.env) throw new Error("process.env is unavailable");
  return proc.env;
}

const savedEnv = {
  APP_SECRET: nodeEnv().APP_SECRET,
  ENVIRONMENT: nodeEnv().ENVIRONMENT,
  NODE_ENV: nodeEnv().NODE_ENV,
  VERCEL_ENV: nodeEnv().VERCEL_ENV,
  STRIPE_WEBHOOK_SECRET: nodeEnv().STRIPE_WEBHOOK_SECRET,
  WALLETCONNECT_PROJECT_ID: nodeEnv().WALLETCONNECT_PROJECT_ID,
  VAULT_DOMAIN: nodeEnv().VAULT_DOMAIN,
};

afterEach(() => {
  resetCloudflareEnv();
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete nodeEnv()[key];
    else nodeEnv()[key] = value;
  }
});

let forwardedFor = 1;

function pages(url: string, env: Record<string, unknown> = {}, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  if (!headers.has("x-forwarded-for")) {
    headers.set("x-forwarded-for", `203.0.113.${forwardedFor++}`);
  }
  return onRequest({
    request: new Request(url, { ...init, headers }),
    env,
  });
}

async function vercel(url: string, env: Record<string, string>, init?: RequestInit) {
  resetCloudflareEnv();
  for (const key of Object.keys(savedEnv)) delete nodeEnv()[key];
  Object.assign(nodeEnv(), env);
  const headers = new Headers(init?.headers);
  if (!headers.has("x-forwarded-for")) {
    headers.set("x-forwarded-for", `203.0.113.${forwardedFor++}`);
  }
  return vercelFetch(new Request(url, { ...init, headers }));
}

async function stripeSignature(secret: string, payload: string, timestamp = Math.floor(Date.now() / 1000)) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${payload}`));
  const hex = [...new Uint8Array(mac)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `t=${timestamp},v1=${hex}`;
}

function memoryDb() {
  const events = new Map<string, string>();
  return {
    prepare(sql: string) {
      return {
        bind(...values: unknown[]) {
          return {
            async run() {
              if (sql.startsWith("INSERT INTO webhook_events")) {
                const id = String(values[0]);
                if (events.has(id)) return { meta: { changes: 0 } };
                events.set(id, String(values[2]));
                return { meta: { changes: 1 } };
              }
              return { meta: { changes: 1 } };
            },
            async first<T>() {
              return null as T | null;
            },
            async all() {
              return { results: [] };
            },
          };
        },
        async first() {
          return { ok: 1 };
        },
      };
    },
  };
}

describe("shared /api routes", () => {
  it("serves health the same way from Pages and Vercel", async () => {
    const env = { VAULT_DOMAIN: "thevaultdfw.win" };
    const pagesResponse = await pages("https://thevaultdfw.win/api/health", env);
    const vercelResponse = await vercel("https://thevaultdfw.win/api/health", env);
    expect(pagesResponse.status).toBe(200);
    expect(vercelResponse.status).toBe(200);
    const pagesBody = (await pagesResponse.json()) as { ok: boolean; database: string; version: string };
    const vercelBody = (await vercelResponse.json()) as { ok: boolean; database: string; version: string };
    expect(pagesBody).toMatchObject({ ok: true, database: "missing", version: "v3.0.0" });
    expect(vercelBody).toMatchObject({ ok: true, database: "missing", version: "v3.0.0" });
  });

  it("refuses production when APP_SECRET is unset", async () => {
    const response = await pages("https://thevaultdfw.win/api/health", { ENVIRONMENT: "production" });
    expect(response.status).toBe(500);
    expect(await response.text()).toBe("Internal Server Error");

    const fromVercel = await vercel("https://thevaultdfw.win/api/health", { VERCEL_ENV: "production" });
    expect(fromVercel.status).toBe(500);
    expect(await fromVercel.text()).toBe("Internal Server Error");
  });

  it("allows the vault origins and rejects everyone else", async () => {
    const env = { ENVIRONMENT: "production", APP_SECRET, VAULT_DOMAIN: "thevaultdfw.win" };
    for (const origin of ["https://thevaultdfw.win", "https://www.thevaultdfw.win"]) {
      const response = await pages("https://thevaultdfw.win/api/health", env, { headers: { origin } });
      expect(response.headers.get("access-control-allow-origin")).toBe(origin);
    }
    const blocked = await pages("https://thevaultdfw.win/api/health", env, {
      headers: { origin: "https://evil.example" },
    });
    expect(blocked.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("keeps oauth, auth, trpc, and the unknown-route 404", async () => {
    const env = { APP_SECRET, VAULT_DOMAIN: "thevaultdfw.win" };
    const oauth = await pages("https://thevaultdfw.win/api/oauth/callback/google", env);
    expect(oauth.status).toBe(302);
    expect(oauth.headers.get("location")).toContain("/?oauth_error=missing_params");

    const unknownProvider = await pages("https://thevaultdfw.win/api/oauth/callback/nope", env);
    expect(unknownProvider.status).toBe(400);

    const login = await pages("https://thevaultdfw.win/api/auth/login", env, {
      method: "POST",
      headers: { "content-type": "application/json", host: "thevaultdfw.win" },
      body: JSON.stringify({ email: "member@thevaultdfw.win", password: "Str0ng!Pass" }),
    });
    expect(login.status).toBe(400);
    const loginBody = await login.text();
    expect(loginBody).toContain("Authentication failed");
    expect(loginBody).not.toContain("Database not initialized");

    const ping = await pages("https://thevaultdfw.win/api/trpc/ping", env);
    expect(ping.status).toBe(200);
    const pingBody = (await ping.json()) as { result: { data: { ok?: boolean; json?: { ok?: boolean } } } };
    const pingOk = pingBody.result.data.ok ?? pingBody.result.data.json?.ok;
    expect(pingOk, JSON.stringify(pingBody)).toBe(true);

    const missing = await pages("https://thevaultdfw.win/api/no-such-route", env);
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ error: "API route not found", path: "/api/no-such-route" });
  });

  it("checks the Stripe signature before accepting a webhook", async () => {
    const db = memoryDb();
    const env = { APP_SECRET, STRIPE_WEBHOOK_SECRET: STRIPE_SECRET, DB: db };
    const payload = JSON.stringify({
      id: "evt_test_1",
      type: "checkout.session.completed",
      data: { object: { id: "cs_test_1" } },
    });

    const missingHeader = await pages("https://thevaultdfw.win/api/stripe/webhook", env, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: payload,
    });
    expect(missingHeader.status).toBe(400);
    expect(await missingHeader.json()).toMatchObject({ error: "Missing Stripe-Signature header" });

    const bad = await pages("https://thevaultdfw.win/api/stripe/webhook", env, {
      method: "POST",
      headers: { "content-type": "application/json", "stripe-signature": "t=1,v1=deadbeef" },
      body: payload,
    });
    expect(bad.status).toBe(400);

    const signature = await stripeSignature(STRIPE_SECRET, payload);
    const ok = await pages("https://thevaultdfw.win/api/stripe/webhook", env, {
      method: "POST",
      headers: { "content-type": "application/json", "stripe-signature": signature },
      body: payload,
    });
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({ ok: true, eventId: "evt_test_1", type: "checkout.session.completed" });

    const duplicate = await pages("https://thevaultdfw.win/api/stripe/webhook", env, {
      method: "POST",
      headers: { "content-type": "application/json", "stripe-signature": signature },
      body: payload,
    });
    expect(duplicate.status).toBe(200);
    expect(await duplicate.json()).toMatchObject({ ok: true, duplicate: true, eventId: "evt_test_1" });
  });

  it("serves wallet connect config and the honeypot routes", async () => {
    const projectId = "ab".repeat(16);
    const config = await walletConnect({ env: { WALLETCONNECT_PROJECT_ID: projectId } });
    expect(await config.json()).toEqual({ enabled: true, projectId });

    const viaApp = await pages("https://thevaultdfw.win/api/wallet-connect-config", {
      APP_SECRET,
      WALLETCONNECT_PROJECT_ID: projectId,
    });
    expect(viaApp.status).toBe(200);
    expect(await viaApp.json()).toEqual({ enabled: true, projectId });

    const keys = await tarpitKeys({
      request: new Request("https://thevaultdfw.win/api/v1/internal/keys?page=1"),
      env: {},
    });
    expect(keys.status).toBe(200);
    const keysBody = (await keys.json()) as { collection: string; has_more: boolean; data: unknown[] };
    expect(keysBody.collection).toBe("keys");
    expect(keysBody.has_more).toBe(true);
    expect(keysBody.data).toHaveLength(25);

    const viaHono = await pages("https://thevaultdfw.win/api/v1/internal/users?page=2", { APP_SECRET });
    expect(viaHono.status).toBe(200);
    const usersBody = (await viaHono.json()) as { collection: string; page: number; has_more: boolean };
    expect(usersBody).toMatchObject({ collection: "users", page: 2, has_more: true });

    const wallets = await pages("https://thevaultdfw.win/api/v1/internal/wallets?page=1", { APP_SECRET });
    expect(wallets.status).toBe(200);

    const honeypotHeaders = { "x-forwarded-for": "203.0.113.50" };
    let blocked = 0;
    for (let i = 0; i < 11; i++) {
      const response = await pages(
        "https://thevaultdfw.win/api/v1/internal/keys?page=1",
        { APP_SECRET },
        { headers: honeypotHeaders },
      );
      if (response.status === 429) blocked++;
    }
    expect(blocked).toBe(1);

    const loginAfterTarpit = await pages("https://thevaultdfw.win/api/auth/login", { APP_SECRET }, {
      method: "POST",
      headers: { ...honeypotHeaders, "content-type": "application/json" },
      body: JSON.stringify({ email: "member@thevaultdfw.win", password: "Str0ng!Pass" }),
    });
    expect(loginAfterTarpit.status).not.toBe(429);

    let invokedOnContext = false;
    const context = {
      request: new Request("https://thevaultdfw.win/api/v1/internal/keys?page=1"),
      env: {},
      waitUntil(this: unknown) {
        if (this !== context) throw new TypeError("Illegal invocation");
        invokedOnContext = true;
      },
    };
    const withWaitUntil = await tarpitKeys(context);
    expect(withWaitUntil.status).toBe(200);
    expect(invokedOnContext).toBe(true);

    const page = await backupKeys({
      request: new Request("https://thevaultdfw.win/internal-backup-keys"),
      env: {},
    });
    expect(page.status).toBe(200);
    expect(page.headers.get("x-robots-tag")).toContain("noindex");
    const html = await page.text();
    expect(html).toContain("DECOY HONEYPOT");
    expect(html).toContain("/api/v1/internal/keys?page=1");

    const rewritten = await pages("https://thevaultdfw.win/api/internal-backup-keys", { APP_SECRET });
    expect(rewritten.status).toBe(200);
    expect(await rewritten.text()).toContain("Internal Backup Key Export");
  });
});
