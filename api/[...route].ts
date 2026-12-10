import { handlePagesRequest } from "../server/app.js";

/**
 * Single Vercel Serverless Function for every /api/* URL.
 * Non-endpoint code lives in server/ so Hobby's 12-function cap counts this
 * file once. Cloudflare Pages keeps using functions/[[path]].ts, which calls
 * the same app.
 */
function runtimeBindings(): Record<string, unknown> {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return proc?.env ?? {};
}

export function fetch(request: Request): Promise<Response> {
  return Promise.resolve(handlePagesRequest({ request, env: runtimeBindings() }));
}
