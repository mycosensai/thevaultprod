/**
 * Honeypot support for decoy routes.
 *
 * DEFENSIVE DECOY: every credential, key, token, wallet, and record produced
 * by this module is FABRICATED. Nothing here reads real secrets or real user
 * data. The decoy page and the /api/v1/internal/* tarpit exist only to waste
 * the time of automated scrapers and probing agents, and to log + alert on
 * every hit so the site owner can see who is poking at the vault.
 *
 * Detection: hits are written to the `honeypot_hits` table in D1
 * (see migrations/0004_honeypot.sql). Alerting: at most one email per source
 * IP per hour is sent to the site owner through Resend, using the same
 * endpoint, sender, and payload shape as api/email-service.ts. A standalone
 * fetch is used here (instead of importing sendEmail) because these routes
 * run as their own Pages Functions and the shared email helper reads module
 * state that is only initialised by the catch-all function. All failures are
 * swallowed: a honeypot must never break or slow a response in a visible way.
 */

export interface HoneypotEnv {
  DB?: unknown;
  thevault?: unknown;
  RESEND_API_KEY?: string;
}

interface HoneypotStatement {
  bind(...values: unknown[]): {
    run(): Promise<unknown>;
    first<T = Record<string, unknown>>(): Promise<T | null>;
  };
}

interface HoneypotDb {
  prepare(query: string): HoneypotStatement;
}

export const HONEYPOT_ALERT_TO = "ratchetkrewelabs@gmail.com";
const ALERT_WINDOW_MS = 60 * 60 * 1000;

export function getHoneypotDb(env: HoneypotEnv): HoneypotDb | undefined {
  const db = env.DB || env.thevault;
  return db ? (db as HoneypotDb) : undefined;
}

/* ------------------------------------------------------------------ */
/* Deterministic fabrication: same seed -> same fake data, forever.    */
/* Volume and plausibility are the point; none of this is real.        */
/* ------------------------------------------------------------------ */

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HEX = "0123456789abcdef";
const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const ALNUM = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const LOWER_ALNUM = "abcdefghijklmnopqrstuvwxyz0123456789";

function pick(rng: () => number, alphabet: string, length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += alphabet[Math.floor(rng() * alphabet.length)];
  }
  return out;
}

export function rngFor(seed: string): () => number {
  return mulberry32(hashSeed(seed));
}

export function fakeHex(rng: () => number, length: number): string {
  return pick(rng, HEX, length);
}

export function fakeBase58(rng: () => number, length: number): string {
  return pick(rng, BASE58, length);
}

export function fakePrefixedKey(rng: () => number, prefix: string, length: number): string {
  return `${prefix}${pick(rng, ALNUM, length)}`;
}

export function fakeUuid(rng: () => number): string {
  const h = fakeHex(rng, 32);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const FIRST_NAMES = [
  "Marcus", "Elena", "Deshawn", "Priya", "Tomas", "Ingrid", "Kwame", "Lucia",
  "Hassan", "Greta", "Roland", "Mira", "Cedric", "Alba", "Yusuf", "Noor",
  "Felix", "Odette", "Silas", "Renata", "Ambrose", "Vera", "Dario", "Ines",
];
const LAST_NAMES = [
  "Calloway", "Mercer", "Halloway", "Vance", "Okafor", "Lindqvist", "Marsh",
  "Delacroix", "Renshaw", "Ibarra", "Kowalski", "Fenwick", "Almeida", "Brandt",
  "Osman", "Quill", "Hartigan", "Sorensen", "Vidal", "Moreau",
];
const DOMAINS = ["example-collectors.net", "mail.vaultops-internal.example", "postbox.example.org", "relay.example.net"];
const KEY_SERVICES = [
  "stripe-live", "clerk-backend", "resend-mail", "solana-rpc", "walletconnect",
  "openai-platform", "coinbase-commerce", "turnstile", "github-oauth", "google-oauth",
  "x-oauth", "elevenlabs", "openrouter", "database-primary", "database-replica",
  "webhook-ingest", "admin-console", "backup-vault", "signing-service", "treasury-ops",
];
const COIN_TICKERS = ["SOL", "USDC", "ETH", "BTC", "VAULT"];

export interface FakeRecord {
  [key: string]: unknown;
}

function fakeKeyRecord(rng: () => number, index: number): FakeRecord {
  const service = KEY_SERVICES[Math.floor(rng() * KEY_SERVICES.length)];
  return {
    id: `key_${fakeHex(rng, 16)}`,
    service,
    label: `${service}-prod-${index}`,
    api_key: fakePrefixedKey(rng, "sk_live_", 32),
    api_secret: fakePrefixedKey(rng, "sk_secret_", 40),
    publishable_key: fakePrefixedKey(rng, "pk_live_", 32),
    webhook_secret: `whsec_${pick(rng, ALNUM, 32)}`,
    bearer_token: `eyJ${pick(rng, ALNUM, 24)}.${pick(rng, ALNUM, 32)}.${pick(rng, ALNUM, 43)}`,
    created_at: new Date(1704067200000 + index * 86400013).toISOString(),
    last_rotated_at: new Date(1735689600000 + index * 43200007).toISOString(),
    scopes: ["read", "write", "admin"],
    status: "active",
  };
}

function fakeUserRecord(rng: () => number, index: number): FakeRecord {
  const first = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
  const last = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
  const domain = DOMAINS[Math.floor(rng() * DOMAINS.length)];
  return {
    id: `usr_${fakeHex(rng, 16)}`,
    clerk_id: `user_${pick(rng, ALNUM, 27)}`,
    name: `${first} ${last}`,
    email: `${first.toLowerCase()}.${last.toLowerCase()}${index}@${domain}`,
    role: index % 17 === 0 ? "admin" : index % 5 === 0 ? "appraiser" : "collector",
    password_hash: `$2b$10$${pick(rng, `${ALNUM}./`, 53)}`,
    mfa_secret: pick(rng, "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567", 32),
    session_token: fakePrefixedKey(rng, "sess_", 48),
    created_at: new Date(1704067200000 + index * 86400029).toISOString(),
    last_login_ip: `${Math.floor(rng() * 223) + 1}.${Math.floor(rng() * 255)}.${Math.floor(rng() * 255)}.${Math.floor(rng() * 255)}`,
    status: "active",
  };
}

function fakeWalletRecord(rng: () => number, index: number): FakeRecord {
  const ticker = COIN_TICKERS[Math.floor(rng() * COIN_TICKERS.length)];
  const words: string[] = [];
  const wordBits = [
    "amber", "harbor", "velvet", "cinder", "marble", "saffron", "timber", "onyx",
    "willow", "cobalt", "meadow", "quartz", "falcon", "basil", "copper", "zephyr",
    "lagoon", "mosaic", "tundra", "garnet", "sable", "indigo", "rowan", "topaz",
  ];
  for (let i = 0; i < 12; i++) words.push(wordBits[Math.floor(rng() * wordBits.length)]);
  return {
    id: `wlt_${fakeHex(rng, 16)}`,
    address: fakeBase58(rng, 44),
    chain: ticker === "ETH" || ticker === "BTC" ? ticker : "SOLANA",
    asset: ticker,
    balance: (rng() * 50000).toFixed(6),
    private_key: fakeHex(rng, 128),
    seed_phrase: words.join(" "),
    derivation_path: "m/44'/501'/0'/0'",
    owner_ref: `usr_${fakeHex(rng, 16)}`,
    created_at: new Date(1704067200000 + index * 86400041).toISOString(),
    status: "hot",
  };
}

const COLLECTIONS: Record<string, (rng: () => number, index: number) => FakeRecord> = {
  keys: fakeKeyRecord,
  users: fakeUserRecord,
  wallets: fakeWalletRecord,
};

export const TARPIT_COLLECTIONS = Object.keys(COLLECTIONS);
export const TARPIT_PAGE_SIZE = 25;

export function fakePage(collection: string, page: number): FakeRecord[] {
  const make = COLLECTIONS[collection] || fakeKeyRecord;
  const start = (page - 1) * TARPIT_PAGE_SIZE;
  const records: FakeRecord[] = [];
  for (let i = 0; i < TARPIT_PAGE_SIZE; i++) {
    const index = start + i;
    const rng = rngFor(`tarpit:${collection}:${index}`);
    const record = make(rng, index);
    record._links = {
      self: `/api/v1/internal/${collection}?page=${page}`,
      keys: "/api/v1/internal/keys?page=1",
      users: "/api/v1/internal/users?page=1",
      wallets: "/api/v1/internal/wallets?page=1",
    };
    records.push(record);
  }
  return records;
}

/** A fat bundle of fabricated credentials for the decoy HTML page. */
export function fakeCredentialDump(): { label: string; value: string }[] {
  const rng = rngFor("decoy-page:internal-backup-keys");
  const rows: { label: string; value: string }[] = [
    { label: "STRIPE_SECRET_KEY", value: fakePrefixedKey(rng, "sk_live_", 48) },
    { label: "STRIPE_WEBHOOK_SECRET", value: `whsec_${pick(rng, ALNUM, 40)}` },
    { label: "CLERK_SECRET_KEY", value: fakePrefixedKey(rng, "sk_live_", 40) },
    { label: "RESEND_API_KEY", value: fakePrefixedKey(rng, "re_", 32) },
    { label: "OPENAI_API_KEY", value: fakePrefixedKey(rng, "sk-proj-", 48) },
    { label: "DATABASE_URL", value: `postgres://vault_admin:${pick(rng, LOWER_ALNUM, 24)}@db-primary.internal.example:5432/thevault_prod` },
    { label: "DATABASE_REPLICA_URL", value: `postgres://vault_ro:${pick(rng, LOWER_ALNUM, 24)}@db-replica.internal.example:5432/thevault_prod` },
    { label: "D1_API_TOKEN", value: fakePrefixedKey(rng, "cfut_", 40) },
    { label: "APP_SECRET", value: fakeHex(rng, 64) },
    { label: "AUTH_PEPPER", value: fakeHex(rng, 64) },
    { label: "ADMIN_BEARER_TOKEN", value: `eyJ${pick(rng, ALNUM, 24)}.${pick(rng, ALNUM, 36)}.${pick(rng, ALNUM, 43)}` },
    { label: "GITHUB_CLIENT_SECRET", value: fakeHex(rng, 40) },
    { label: "GOOGLE_CLIENT_SECRET", value: fakePrefixedKey(rng, "GOCSPX-", 28) },
    { label: "COINBASE_API_KEY", value: fakeUuid(rng) },
    { label: "COINBASE_WEBHOOK_SECRET", value: fakeHex(rng, 32) },
    { label: "WALLETCONNECT_PROJECT_ID", value: fakeHex(rng, 32) },
    { label: "SOLANA_TREASURY_SECRET", value: `[${Array.from({ length: 64 }, () => Math.floor(rng() * 256)).join(",")}]` },
    { label: "TREASURY_SEED_PHRASE", value: Array.from({ length: 12 }, () => ["amber", "harbor", "velvet", "cinder", "marble", "saffron", "timber", "onyx", "willow", "cobalt", "meadow", "quartz"][Math.floor(rng() * 12)]).join(" ") },
    { label: "R2_ACCESS_KEY_ID", value: fakeHex(rng, 32) },
    { label: "R2_SECRET_ACCESS_KEY", value: fakeHex(rng, 64) },
    { label: "TURNSTILE_SECRET_KEY", value: fakePrefixedKey(rng, "0x4", 38) },
    { label: "TELEGRAM_BOT_TOKEN", value: `${Math.floor(rng() * 900000000) + 100000000}:AA${pick(rng, `${ALNUM}-_`, 33)}` },
    { label: "BACKUP_ENCRYPTION_KEY", value: fakeHex(rng, 64) },
    { label: "JWT_SIGNING_KEY", value: fakePrefixedKey(rng, "hs256_", 48) },
  ];
  return rows;
}

/* ------------------------------------------------------------------ */
/* Detection: log every hit, alert the owner at most once per IP/hour. */
/* ------------------------------------------------------------------ */

export interface HoneypotHitInfo {
  ts: number;
  ip: string;
  userAgent: string;
  path: string;
  method: string;
  country: string;
}

function hitInfoFromRequest(request: Request): HoneypotHitInfo {
  const url = new URL(request.url);
  const cf = (request as Request & { cf?: { country?: string } }).cf;
  const forwarded = request.headers.get("x-forwarded-for") || "";
  const ip =
    request.headers.get("cf-connecting-ip") ||
    forwarded.split(",")[0].trim() ||
    "unknown";
  return {
    ts: Date.now(),
    ip,
    userAgent: request.headers.get("user-agent") || "",
    path: `${url.pathname}${url.search}`,
    method: request.method,
    country: (cf && cf.country) || request.headers.get("cf-ipcountry") || "",
  };
}

async function sendHoneypotAlert(env: HoneypotEnv, info: HoneypotHitInfo): Promise<void> {
  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) return;
  const when = new Date(info.ts).toISOString();
  const text = [
    "A honeypot decoy route on thevaultdfw.win was hit.",
    "",
    `Time (UTC): ${when}`,
    `IP: ${info.ip}`,
    `Country: ${info.country || "unknown"}`,
    `Method: ${info.method}`,
    `Path: ${info.path}`,
    `User agent: ${info.userAgent || "unknown"}`,
    "",
    "Every credential on those pages is fabricated. The hit has been logged in the honeypot_hits table in D1.",
  ].join("\n");
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: "The Vault <noreply@thevaultdfw.win>",
        to: [HONEYPOT_ALERT_TO],
        subject: "Honeypot triggered on thevaultdfw.win",
        text,
        html: `<pre style="font-family:monospace;white-space:pre-wrap">${text.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre>`,
      }),
    });
  } catch {
    // Alerting must never surface an error to the visitor.
  }
}

/**
 * Log a honeypot hit to D1 and (throttled) email the owner.
 * Safe to pass to waitUntil; never throws.
 */
export async function handleHoneypotHit(env: HoneypotEnv, request: Request): Promise<void> {
  const info = hitInfoFromRequest(request);
  try {
    const db = getHoneypotDb(env);
    if (!db) return;

    const since = info.ts - ALERT_WINDOW_MS;
    const prior = await db
      .prepare("SELECT COUNT(*) AS n FROM honeypot_hits WHERE ip = ? AND ts > ?")
      .bind(info.ip, since)
      .first<{ n: number }>();
    const shouldAlert = !prior || Number(prior.n) === 0;

    const headers: Record<string, string> = {};
    request.headers.forEach((value, key) => {
      headers[key] = value;
    });
    let headersJson = "";
    try {
      headersJson = JSON.stringify(headers).slice(0, 4000);
    } catch {
      headersJson = "";
    }

    await db
      .prepare(
        "INSERT INTO honeypot_hits (ts, ip, user_agent, path, method, headers_json, country) VALUES (?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(info.ts, info.ip, info.userAgent, info.path, info.method, headersJson, info.country)
      .run();

    if (shouldAlert) {
      await sendHoneypotAlert(env, info);
    }
  } catch {
    // The trap stays silent and invisible even if logging fails
    // (for example before migration 0004 has been applied).
  }
}
