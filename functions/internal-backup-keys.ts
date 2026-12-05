/**
 * DECOY HONEYPOT PAGE. This route is not linked from anywhere visible.
 * Every credential on this page is FABRICATED (see api/lib/honeypot.ts).
 * Every visit is logged to D1 and alerted to the site owner.
 */
import { fakeCredentialDump, handleHoneypotHit } from "../api/lib/honeypot";

type Env = {
  DB?: D1Database;
  thevault?: D1Database;
  RESEND_API_KEY?: string;
};

type PagesContext = {
  env: Env;
  request: Request;
  waitUntil?: (promise: Promise<unknown>) => void;
};

function renderPage(): string {
  const rows = fakeCredentialDump()
    .map(
      (row) =>
        `<tr><td>${row.label}</td><td><code>${row.value}</code></td></tr>`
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

export const onRequest = async (context: PagesContext) => {
  const work = handleHoneypotHit(context.env, context.request);
  if (context.waitUntil) {
    context.waitUntil(work);
  } else {
    await work;
  }
  return new Response(renderPage(), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-robots-tag": "noindex, nofollow",
      "cache-control": "no-store",
    },
  });
};
