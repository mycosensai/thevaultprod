import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createRouter, publicQuery, authedQuery, adminQuery } from "./middleware.js";
import { openRecordId, sealRecordId } from "./lib/capability-token.js";
import { CAPABILITY_TOKEN_PATTERN } from "../src/lib/capability-token.js";
import { getDb } from "./queries/connection.js";
import { outreachCampaigns, outreachLogs, professionalLeads } from "../db/schema.js";
import { eq, desc, and, ne } from "drizzle-orm";
import { openaiChat, openaiStructured } from "./lib/openai.js";
import { ZERO_HALLUCINATION_PREAMBLE } from "./agent-prompts.js";
import { AI_GENERATED_LEAD_STATUS, partitionDeliverableLeads } from "./lib/lead-integrity.js";
import { canManageOwnedRow } from "./security.js";
/**
 * Generate a buyer SEGMENT description using AI.
 *
 * This never creates a person: no invented names, no named institutions,
 * no offer amounts, no contact details. The result is a research segment
 * for human follow-up, stored with status AI_GENERATED_LEAD_STATUS, and it
 * can never be delivered to a user as a real or interested buyer.
 */
async function generateProfessionalLead(itemName: string, category: string, campaignId: number, attempt: number): Promise<any> {
  const prompt = `${ZERO_HALLUCINATION_PREAMBLE}

Describe ONE type of professional buyer segment that would plausibly be interested in acquiring or brokering a ${category} item described as "${itemName}".

You are describing a SEGMENT, not a person. You MUST NOT invent a person's name, a named institution, an offer amount, an email address, or any contact detail. Describe the segment in general terms only.

Respond with ONLY this JSON (no other text):
{
  "segmentLabel": "Short label for the segment, e.g. 'Private collectors of ${category} in major metro areas'",
  "segmentType": "The type of professional, e.g. 'Gallery owner' or 'Auction house specialist'",
  "institutionType": "The TYPE of institution, e.g. 'Regional auction house'. Never a named institution",
  "specialty": "Their general area of expertise",
  "interestReason": "Why this segment is generally interested in items like this. 1 sentence, no invented facts",
  "outreachTemplate": "A short professional outreach template a human could send to a real, verified contact in this segment. Use [NAME] and [INSTITUTION] placeholders. Never promise a sale or a timeline."
}`;

  const response = await openaiChat({
    model: "gpt-4o",
    messages: [
      { role: "system", content: "You describe professional buyer segments for luxury collectibles. You never invent people, institutions, offers, or contact details. Respond with valid JSON only." },
      { role: "user", content: prompt },
    ],
    temperature: 0.3,
    max_tokens: 2048,
  });
  const text = response.choices[0]?.message?.content ?? "{}";

  let profile: any;
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    profile = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
  } catch { profile = null; }

  if (!profile || !profile.segmentLabel) {
    profile = {
      segmentLabel: `[UNVERIFIED SEGMENT] Buyers and brokers of ${category}`,
      segmentType: "Collector or dealer (segment, not an identified person)",
      institutionType: "Varies by region",
      specialty: category,
      interestReason: `General segment interest in ${category}. No specific buyer has been identified or verified.`,
      outreachTemplate: `Hello [NAME], I am reaching out from The Vault about a ${category} item that may fit your collecting or brokerage focus. If it is relevant, I would be glad to share details. No obligation either way.`,
    };
  }

  return {
    name: profile.segmentLabel,
    title: profile.segmentType,
    institution: profile.institutionType,
    specialty: profile.specialty,
    interestReason: profile.interestReason,
    contactMessage: profile.outreachTemplate,
    estimatedOffer: null,
    confidence: null,
    campaignId,
    outreachMethod: "ai_search" as const,
  };
}


/** Run a single outreach round - exported for use by expert router */
export async function runOutreachRound(campaign: typeof outreachCampaigns.$inferSelect, db: any): Promise<{ leadsFound: number; logsCreated: number }> {
  const target = campaign.targetProfessionals;
  const current = campaign.foundLeads;
  if (current >= target) return { leadsFound: 0, logsCreated: 0 };

  const needed = Math.min(target - current, 2); // Find up to 2 per round
  let leadsFound = 0;
  let logsCreated = 0;

  for (let i = 0; i < needed; i++) {
    const attempt = campaign.outreachCount + i + 1;

    try {
      // Generate professional via AI
      const lead = await generateProfessionalLead(campaign.itemName, campaign.category, campaign.id, attempt);

      // Create outreach log
      const logResult = await db.insert(outreachLogs).values({
        campaignId: campaign.id,
        professionalName: lead.name,
        professionalTitle: lead.title,
        institution: lead.institution,
        specialty: lead.specialty,
        outreachMethod: lead.outreachMethod,
        message: lead.contactMessage,
        status: AI_GENERATED_LEAD_STATUS,
        confidence: lead.confidence,
        attemptNumber: attempt,
      });

      const logId = Number(logResult.meta.last_row_id);
      logsCreated++;

      // Create professional lead
      await db.insert(professionalLeads).values({
        campaignId: campaign.id,
        listingId: campaign.listingId,
        applicationId: campaign.applicationId,
        userId: campaign.userId,
        outreachLogId: logId,
        name: lead.name,
        title: lead.title,
        institution: lead.institution,
        specialty: lead.specialty,
        interestLevel: "unverified",
        estimatedOffer: lead.estimatedOffer != null ? String(lead.estimatedOffer) : null,
        notes: lead.interestReason,
        contactMessage: lead.contactMessage,
        status: AI_GENERATED_LEAD_STATUS,
      });

      leadsFound++;
    } catch {
      // Skip failed attempts, continue loop
    }
  }

  // Update campaign
  const newTotal = current + leadsFound;
  const newCount = campaign.outreachCount + logsCreated;
  await db.update(outreachCampaigns).set({
    foundLeads: newTotal,
    outreachCount: newCount,
    lastRunAt: new Date(),
    status: newTotal >= target ? "completed" : "running",
    completedAt: newTotal >= target ? new Date() : null,
  }).where(eq(outreachCampaigns.id, campaign.id));

  return { leadsFound, logsCreated };
}

export const outreachRouter = createRouter({
  /** Start a new outreach campaign */
  startCampaign: authedQuery
    .input(z.object({
      listingId: z.number().optional(),
      applicationId: z.number().optional(),
      itemName: z.string().min(1),
      category: z.string().min(1),
      targetLeads: z.number().min(1).max(20).default(5),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = getDb();

      const result = await db.insert(outreachCampaigns).values({
        listingId: input.listingId || null,
        applicationId: input.applicationId || null,
        userId: ctx.user?.id || null,
        itemName: input.itemName,
        category: input.category,
        targetProfessionals: input.targetLeads,
        foundLeads: 0,
        outreachCount: 0,
        status: "running",
      });

      const campaignId = Number(result.meta.last_row_id);

      // Run first outreach round immediately
      const [campaign] = await db.select().from(outreachCampaigns).where(eq(outreachCampaigns.id, campaignId)).limit(1);
      const roundResult = await runOutreachRound(campaign, db);
      const publicId = await sealRecordId("outreach", campaignId);

      return {
        success: true,
        campaignId: publicId,
        leadsFound: roundResult.leadsFound,
        status: roundResult.leadsFound >= input.targetLeads ? "completed" : "running",
        message: roundResult.leadsFound >= input.targetLeads
          ? `Identified all ${input.targetLeads} buyer segment(s). These are AI generated segments, unverified, and are not real buyers.`
          : `Identified ${roundResult.leadsFound} unverified buyer segment(s). Continuing outreach...`,
      };
    }),

  /** Run next outreach round on a campaign */
  runNextRound: publicQuery
    .input(z.object({ id: z.string().regex(CAPABILITY_TOKEN_PATTERN) }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const campaignId = await openRecordId("outreach", input.id);
      if (!campaignId) throw new TRPCError({ code: "NOT_FOUND", message: "Campaign not found" });
      const [campaign] = await db.select().from(outreachCampaigns).where(eq(outreachCampaigns.id, campaignId)).limit(1);
      if (!campaign) throw new TRPCError({ code: "NOT_FOUND", message: "Campaign not found" });
      if (campaign.status === "completed") return { success: true, leadsFound: 0, message: "Campaign already complete" };

      const result = await runOutreachRound(campaign, db);
      return {
        success: true,
        leadsFound: result.leadsFound,
        totalLeads: campaign.foundLeads + result.leadsFound,
        status: campaign.foundLeads + result.leadsFound >= campaign.targetProfessionals ? "completed" : "running",
      };
    }),

  /**
   * Public by sealed id. Sequential integers are rejected so campaigns
   * cannot be enumerated. The token is the capability for this result page.
   */
  getCampaign: publicQuery.input(z.object({ id: z.string().regex(CAPABILITY_TOKEN_PATTERN) })).query(async ({ input }) => {
    const db = getDb();
    const campaignId = await openRecordId("outreach", input.id);
    if (!campaignId) return null;
    const [campaign] = await db.select().from(outreachCampaigns).where(eq(outreachCampaigns.id, campaignId)).limit(1);
    if (!campaign) return null;

    const logs = await db.select().from(outreachLogs).where(eq(outreachLogs.campaignId, campaignId)).orderBy(desc(outreachLogs.createdAt)).limit(500);
    const leads = await db.select().from(professionalLeads).where(eq(professionalLeads.campaignId, campaignId)).orderBy(desc(professionalLeads.createdAt)).limit(100);

    return { campaign, logs, leads };
  }),

  /** Get all campaigns for a user */
  listCampaigns: publicQuery.query(async ({ ctx }) => {
    const db = getDb();
    if (!ctx.user?.id) return [];
    return db.select().from(outreachCampaigns).where(eq(outreachCampaigns.userId, ctx.user.id)).orderBy(desc(outreachCampaigns.createdAt)).limit(100);
  }),

  /**
   * Listing-id lookup is not part of the public result page (that uses getCampaign).
   * Require the lead owner or an admin so anonymous callers cannot enumerate emails.
   */
  getLeads: authedQuery
    .input(z.object({ listingId: z.number().optional(), applicationId: z.number().optional() }))
    .query(async ({ input, ctx }) => {
      const db = getDb();
      let rows: Array<typeof professionalLeads.$inferSelect> = [];
      if (input.listingId) {
        rows = await db.select().from(professionalLeads).where(eq(professionalLeads.listingId, input.listingId)).orderBy(desc(professionalLeads.createdAt)).limit(100);
      } else if (input.applicationId) {
        rows = await db.select().from(professionalLeads).where(eq(professionalLeads.applicationId, input.applicationId)).orderBy(desc(professionalLeads.createdAt)).limit(100);
      }
      if (ctx.user.role === "admin") return rows;
      return rows.filter((row) => canManageOwnedRow(ctx.user, row.userId));
    }),

  /** Deliver leads to user (mark as delivered) */
  deliverLeads: publicQuery
    .input(z.object({ id: z.string().regex(CAPABILITY_TOKEN_PATTERN) }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const campaignId = await openRecordId("outreach", input.id);
      if (!campaignId) throw new TRPCError({ code: "NOT_FOUND", message: "Campaign not found" });

      const leads = await db.select().from(professionalLeads).where(eq(professionalLeads.campaignId, campaignId));
      const { verified, unverified } = partitionDeliverableLeads(leads);

      // Only leads backed by a verified source record may be delivered.
      // AI generated segments are research aids, never interested buyers.
      if (verified.length > 0) {
        await db.update(professionalLeads)
          .set({ isDelivered: true, deliveredAt: new Date() })
          .where(and(
            eq(professionalLeads.campaignId, campaignId),
            ne(professionalLeads.status, AI_GENERATED_LEAD_STATUS)
          ));
      }

      return {
        success: true,
        deliveredCount: verified.length,
        unverifiedCount: unverified.length,
        leads: verified,
        message: verified.length === 0
          ? "No verified buyer leads to deliver. AI generated segments are unverified and are never delivered as interested buyers."
          : `Delivered ${verified.length} verified lead(s). ${unverified.length} AI generated segment(s) were withheld as unverified.`,
      };
    }),

  /** Get stats for dashboard */
  stats: adminQuery.query(async () => {
    const db = getDb();
    const campaigns = await db.select().from(outreachCampaigns);
    const allLeads = await db.select().from(professionalLeads);
    const allLogs = await db.select().from(outreachLogs);

    const completed = campaigns.filter((c) => c.status === "completed").length;
    const running = campaigns.filter((c) => c.status === "running").length;

    return {
      totalCampaigns: campaigns.length,
      completedCampaigns: completed,
      runningCampaigns: running,
      totalLeadsFound: allLeads.length,
      totalOutreachAttempts: allLogs.length,
      deliveredLeads: allLeads.filter((l) => l.isDelivered).length,
      averageConfidence: allLogs.length > 0
        ? Math.round(allLogs.reduce((s, l) => s + (l.confidence || 0), 0) / allLogs.length)
        : 0,
    };
  }),
});
