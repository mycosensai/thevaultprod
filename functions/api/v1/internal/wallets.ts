/**
 * DECOY TARPIT ENDPOINT. Returns endless pages of FABRICATED wallet records.
 * There is no final page on purpose. Every hit is logged to D1 and
 * alerted to the site owner (see server/lib/honeypot.ts).
 */
import { serveTarpit } from "../../../../server/honeypot-http.js";
import type { HoneypotEnv } from "../../../../server/lib/honeypot.js";

type PagesContext = {
  env: HoneypotEnv;
  request: Request;
  waitUntil?: (promise: Promise<unknown>) => void;
};

export const onRequest = (context: PagesContext) =>
  serveTarpit("wallets", context.request, context.env, context.waitUntil?.bind(context));
