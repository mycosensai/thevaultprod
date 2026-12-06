import { authRouter } from "./auth-router.js";
import { localAuthRouter } from "./local-auth-router.js";
import { oauthRouter } from "./oauth-router.js";
import { listingsRouter } from "./listings-router.js";
import { categoriesRouter } from "./categories-router.js";
import { appraisalRouter } from "./appraisal-router.js";
import { stripeRouter } from "./stripe-router.js";
import { cartRouter } from "./cart-router.js";
import { agentRouter } from "./agent-router.js";
import { adminRouter } from "./admin-router.js";
import { blockchainRouter } from "./blockchain-router.js";
import { cryptoRouter } from "./crypto-router.js";
import { expertRouter } from "./expert-router.js";
import { outreachRouter } from "./outreach-router.js";
import { reviewsRouter } from "./reviews-router.js";
import { wishlistRouter } from "./wishlist-router.js";
import { ordersRouter } from "./orders-router.js";
import { newsletterRouter } from "./newsletter-router.js";
import { socialRouter } from "./social-router.js";
import { listingFeeRouter } from "./listing-fee-router.js";
import { shippingRouter } from "./shipping-router.js";
import { saleRouter } from "./sale-router.js";
import { emailRouter } from "./email-router.js";
import { partnershipRouter } from "./partnership-router.js";
import { internetResearchRouter } from "./internet-research-router.js";
import { supportRouter } from "./support-router.js";
import { createRouter, publicQuery } from "./middleware.js";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  localAuth: localAuthRouter,
  oauth: oauthRouter,
  listings: listingsRouter,
  categories: categoriesRouter,
  appraisal: appraisalRouter,
  stripe: stripeRouter,
  cart: cartRouter,
  agent: agentRouter,
  admin: adminRouter,
  blockchain: blockchainRouter,
  crypto: cryptoRouter,
  expert: expertRouter,
  outreach: outreachRouter,
  reviews: reviewsRouter,
  wishlist: wishlistRouter,
  orders: ordersRouter,
  newsletter: newsletterRouter,
  social: socialRouter,
  listingFee: listingFeeRouter,
  shipping: shippingRouter,
  sale: saleRouter,
  email: emailRouter,
  partnership: partnershipRouter,
  research: internetResearchRouter,
  support: supportRouter,
});

export type AppRouter = typeof appRouter;
