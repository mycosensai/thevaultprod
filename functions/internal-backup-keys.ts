/**
 * DECOY HONEYPOT PAGE. This route is not linked from anywhere visible.
 * Every credential on this page is FABRICATED (see server/lib/honeypot.ts).
 * Every visit is logged to D1 and alerted to the site owner.
 */
import { serveBackupKeysPage } from "../server/honeypot-http.js";
import type { HoneypotEnv } from "../server/lib/honeypot.js";

type PagesContext = {
  env: HoneypotEnv;
  request: Request;
  waitUntil?: (promise: Promise<unknown>) => void;
};

export const onRequest = (context: PagesContext) =>
  serveBackupKeysPage(context.request, context.env, context.waitUntil?.bind(context));
