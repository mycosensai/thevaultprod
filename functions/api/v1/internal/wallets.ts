/**
 * DECOY TARPIT ENDPOINT. Returns endless pages of FABRICATED wallet records.
 * There is no final page on purpose. Every hit is logged to D1 and
 * alerted to the site owner (see api/lib/honeypot.ts).
 */
import {
  TARPIT_COLLECTIONS,
  TARPIT_PAGE_SIZE,
  fakePage,
  handleHoneypotHit,
} from "../../../../api/lib/honeypot";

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

const COLLECTION = "wallets";

export const onRequest = async (context: PagesContext) => {
  const work = handleHoneypotHit(context.env, context.request);
  if (context.waitUntil) {
    context.waitUntil(work);
  } else {
    await work;
  }

  const url = new URL(context.request.url);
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
    collection: COLLECTION,
    data: fakePage(COLLECTION, page),
    page,
    per_page: TARPIT_PAGE_SIZE,
    total_pages: null,
    has_more: true,
    links: {
      self: `/api/v1/internal/${COLLECTION}?page=${page}`,
      next: `/api/v1/internal/${COLLECTION}?page=${page + 1}`,
      related,
    },
  });
};
