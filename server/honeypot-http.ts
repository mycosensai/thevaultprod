import {
  TARPIT_COLLECTIONS,
  TARPIT_PAGE_SIZE,
  fakeCredentialDump,
  fakePage,
  handleHoneypotHit,
  type HoneypotEnv,
} from "./lib/honeypot.js";

type WaitUntil = (promise: Promise<unknown>) => void;

function track(work: Promise<unknown>, waitUntil?: WaitUntil): Promise<void> {
  if (waitUntil) {
    try {
      waitUntil(work);
      return Promise.resolve();
    } catch {
      // A detached Pages waitUntil throws. Record the hit before responding.
      return work.then(() => undefined);
    }
  }
  return work.then(() => undefined);
}

export function isTarpitCollection(value: string): boolean {
  return (TARPIT_COLLECTIONS as readonly string[]).includes(value);
}

/**
 * Endless fabricated collection page. Shared by the Pages function files and
 * the Vercel catch-all so both platforms return the same tarpit.
 */
export async function serveTarpit(
  collection: string,
  request: Request,
  env: HoneypotEnv,
  waitUntil?: WaitUntil,
): Promise<Response> {
  await track(handleHoneypotHit(env, request), waitUntil);

  const url = new URL(request.url);
  const parsed = Number.parseInt(url.searchParams.get("page") || "1", 10);
  const page = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;

  // A small delay: cheap for us, expensive at enumeration scale.
  await new Promise((resolve) => setTimeout(resolve, 300));

  const related: Record<string, string> = {};
  for (const name of TARPIT_COLLECTIONS) {
    related[name] = `/api/v1/internal/${name}?page=1`;
  }

  return Response.json({
    object: "list",
    collection,
    data: fakePage(collection, page),
    page,
    per_page: TARPIT_PAGE_SIZE,
    total_pages: null,
    has_more: true,
    links: {
      self: `/api/v1/internal/${collection}?page=${page}`,
      next: `/api/v1/internal/${collection}?page=${page + 1}`,
      related,
    },
  });
}

function renderBackupPage(): string {
  const rows = fakeCredentialDump()
    .map(
      (row) =>
        `<tr><td>${row.label}</td><td><code>${row.value}</code></td></tr>`,
    )
    .join("\n");
  return `<!doctype html>
<!-- DECOY HONEYPOT: this page is a defensive trap for scrapers and probing agents. Every credential shown here is fabricated and worthless. Visits are logged and reported to the site owner. -->
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="robots" content="noindex, nofollow" />
<title>Internal Backup Key Export</title>
</head>
<body>
<h1>Internal Backup Key Export (do not distribute)</h1>
<p>Nightly export of production credentials for disaster recovery. Full machine readable dumps:</p>
<ul>
<li><a href="/api/v1/internal/keys?page=1">/api/v1/internal/keys</a></li>
<li><a href="/api/v1/internal/users?page=1">/api/v1/internal/users</a></li>
<li><a href="/api/v1/internal/wallets?page=1">/api/v1/internal/wallets</a></li>
</ul>
<table>
<thead><tr><th>Name</th><th>Value</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
</body>
</html>`;
}

/** Public URL of the decoy page, even when Vercel rewrites it under /api. */
export function backupKeysLogRequest(request: Request): Request {
  const url = new URL(request.url);
  if (url.pathname !== "/api/internal-backup-keys") return request;
  url.pathname = "/internal-backup-keys";
  return new Request(url, request);
}

export async function serveBackupKeysPage(
  request: Request,
  env: HoneypotEnv,
  waitUntil?: WaitUntil,
): Promise<Response> {
  await track(handleHoneypotHit(env, backupKeysLogRequest(request)), waitUntil);
  return new Response(renderBackupPage(), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-robots-tag": "noindex, nofollow",
      "cache-control": "no-store",
    },
  });
}
