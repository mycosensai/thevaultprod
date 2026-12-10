/**
 * Behavioral tests for the AI integrity helpers:
 * 1. AI generated leads can never be partitioned as deliverable.
 * 2. The appraisal output schema accepts only well-formed, ordered values.
 */
import { describe, it, expect } from "vitest";
import {
  AI_GENERATED_LEAD_STATUS,
  isVerifiedLead,
  partitionDeliverableLeads,
} from "./lib/lead-integrity.js";
import { appraisalAnalysisSchema } from "./lib/ai-output-schemas.js";

describe("lead delivery gate", () => {
  it("AI generated leads are never verified", () => {
    expect(isVerifiedLead({ status: AI_GENERATED_LEAD_STATUS })).toBe(false);
  });
  it("partition keeps AI generated leads out of the deliverable set", () => {
    const leads = [
      { id: 1, status: AI_GENERATED_LEAD_STATUS },
      { id: 2, status: AI_GENERATED_LEAD_STATUS },
      { id: 3, status: "active" }, // backed by a verified source record
    ];
    const { verified, unverified } = partitionDeliverableLeads(leads);
    expect(verified.map((l) => l.id)).toEqual([3]);
    expect(unverified.map((l) => l.id)).toEqual([1, 2]);
  });
  it("a campaign of only AI segments delivers zero leads", () => {
    const leads = [{ status: AI_GENERATED_LEAD_STATUS }, { status: AI_GENERATED_LEAD_STATUS }];
    expect(partitionDeliverableLeads(leads).verified).toHaveLength(0);
  });
});

describe("appraisal output schema", () => {
  const valid = {
    estimatedValue: 5000,
    valueRangeLow: 4000,
    valueRangeHigh: 6500,
    confidence: "medium",
    conditionAssessment: "Good overall condition.",
    marketAnalysis: "General market knowledge only.",
    comparableSales: [],
    factorsIncreasingValue: [],
    factorsDecreasingValue: [],
  };
  it("accepts a well-formed analysis", () => {
    expect(appraisalAnalysisSchema.safeParse(valid).success).toBe(true);
  });
  it("rejects an out-of-order range", () => {
    expect(appraisalAnalysisSchema.safeParse({ ...valid, valueRangeLow: 7000 }).success).toBe(false);
  });
  it("rejects an estimate outside its own range", () => {
    expect(appraisalAnalysisSchema.safeParse({ ...valid, estimatedValue: 9000 }).success).toBe(false);
  });
  it("rejects a missing confidence level", () => {
    const { confidence, ...rest } = valid;
    expect(appraisalAnalysisSchema.safeParse(rest).success).toBe(false);
  });
  it("rejects negative values", () => {
    expect(appraisalAnalysisSchema.safeParse({ ...valid, estimatedValue: -5 }).success).toBe(false);
  });
});
