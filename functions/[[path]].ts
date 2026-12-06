/**
 * Cloudflare Pages Functions entry.
 * Static assets are served first. This catch-all handles /api/* (see
 * public/_routes.json) by dispatching to the shared Hono app.
 */
import { handlePagesRequest } from "../server/app.js";

type PagesContext = {
  request: Request;
  env: Record<string, unknown>;
};

export const onRequest = (context: PagesContext) => handlePagesRequest(context);
