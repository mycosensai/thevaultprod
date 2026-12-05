/**
 * HONESTY VERIFICATION — reads the ACTUAL source files and asserts the
 * anti-hallucination safeguards are present and the fabrication patterns
 * are absent. (Previous version asserted on string constants copied into
 * the test file itself, which proved nothing about the source.)
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

function src(relFromApi: string): string {
  return readFileSync(new URL(relFromApi, import.meta.url), "utf8");
}

const outreach = src("./outreach-router.ts");
const expert = src("./expert-router.ts");
const appraisal = src("./appraisal-router.ts");
const autoTrigger = src("./lib/auto-trigger.ts");
const social = src("./social-router.ts");
const research = src("./internet-research-router.ts");
const prompts = src("./agent-prompts.ts");
const proverifyPage = src("../src/pages/ProVerify.tsx");

describe("OUTREACH — no fabricated leads", () => {
  it("does not generate a 'real-sounding professional'", () => {
    expect(outreach).not.toContain("real-sounding professional");
  });
  it("has no invented-expert archetype pool", () => {
    expect(outreach).not.toContain("expertArchetypes");
  });
  it("does not store AI outreach as 'interested'", () => {
    expect(outreach).not.toContain('status: "interested"');
  });
  it("marks AI generated leads with the unverified status", () => {
    expect(outreach).toContain("AI_GENERATED_LEAD_STATUS");
  });
  it("uses the zero-hallucination preamble for generation", () => {
    expect(outreach).toContain("ZERO_HALLUCINATION_PREAMBLE");
  });
  it("gates delivery on verified leads only", () => {
    expect(outreach).toContain("partitionDeliverableLeads");
  });
  it("public ProVerify copy makes no verified-buyer promise", () => {
    expect(proverifyPage).not.toContain("verified professionals worldwide");
    expect(proverifyPage).not.toContain("at least 5 interested buyers");
  });
});

describe("PROVERIFY — no impersonation, no invented scores", () => {
  it("never prompts the model to be the named expert", () => {
    expect(expert).not.toContain("You are Dr.");
  });
  it("frames reviews as an AI panel simulation", () => {
    expect(expert).toContain("AI REVIEW PANEL SIMULATION");
  });
  it("forbids invented comparable sales", () => {
    expect(expert).toContain("comparableSales MUST be an empty array");
  });
  it("does not publish reviews by default", () => {
    expect(expert).toContain("isPublished: false");
    expect(expert).not.toContain("isPublished: true");
  });
  it("has no silent numeric score fallback", () => {
    expect(expert).not.toContain("authenticityScore: 70, valueScore: 60, conditionScore: 65");
  });
  it("consensus summary uses the messages API with a safe fallback", () => {
    expect(expert).toContain("Consensus summary unavailable");
    expect(expert).not.toContain("await openaiChat({ model: \"gpt-4o\", prompt })");
  });
});

describe("APPRAISER — schema validated, guarded, no regex fallback", () => {
  it("validates model JSON against the zod schema", () => {
    expect(appraisal).toContain("appraisalAnalysisSchema");
  });
  it("has no regex dollar-amount fallback", () => {
    expect(appraisal).not.toContain("valueMatch");
  });
  it("runs the hallucination guard before persisting", () => {
    expect(appraisal).toContain("checkHallucinations");
  });
  it("can store a flagged (provisional) appraisal", () => {
    expect(appraisal).toContain('"flagged"');
  });
});

describe("AUTO-TRIGGER — truthful records", () => {
  it("never records generated outreach as sent", () => {
    expect(autoTrigger).not.toContain('status: "sent"');
    expect(autoTrigger).toContain("generated_not_sent");
  });
});

describe("SOCIAL / RESEARCH — real fetches, honest failures", () => {
  it("uses the X bearer token, not the OAuth client secret", () => {
    expect(social).toContain("env.xBearerToken");
    expect(research).toContain("env.xBearerToken");
  });
  it("surfaces fetch errors instead of silent empty results", () => {
    expect(social).toContain("fetchErrors");
    expect(research).toContain("fetchErrors");
  });
});

describe("SUPPORT PROMPT — single source of truth for fees", () => {
  it("builds fee lines from the commission policy module", () => {
    expect(prompts).toContain("COMMISSION_POLICY_SENTENCE");
    expect(prompts).toContain("NO_EXTRA_FEES_SENTENCE");
  });
});
