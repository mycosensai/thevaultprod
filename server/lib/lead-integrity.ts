/**
 * Lead integrity helpers.
 *
 * AI generated buyer "leads" are SEGMENTS, not people. They are stored with
 * an explicit unverified status and must never be delivered to users as
 * real or interested buyers. Only leads that are not AI generated segments
 * (i.e. backed by a verified source record from the social / research
 * pipelines, which store real fetched posts) may be delivered.
 */

export const AI_GENERATED_LEAD_STATUS = "ai_generated_unverified";

export interface LeadLike {
  status?: string | null;
}

/** A lead is deliverable only when it is NOT an AI generated segment. */
export function isVerifiedLead(lead: LeadLike): boolean {
  return lead.status !== AI_GENERATED_LEAD_STATUS;
}

export function partitionDeliverableLeads<T extends LeadLike>(
  leads: T[]
): { verified: T[]; unverified: T[] } {
  const verified: T[] = [];
  const unverified: T[] = [];
  for (const lead of leads) {
    if (isVerifiedLead(lead)) verified.push(lead);
    else unverified.push(lead);
  }
  return { verified, unverified };
}
