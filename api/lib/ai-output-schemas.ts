import { z } from "zod";

/**
 * Contract for the public AI appraiser's JSON output.
 * The model's response must satisfy this schema before anything is stored
 * or shown. On any failure the appraisal is rejected outright: no defaulted
 * values, no regex-extracted dollar amounts, no fabricated estimate.
 */
export const appraisalAnalysisSchema = z
  .object({
    estimatedValue: z.number().nonnegative(),
    valueRangeLow: z.number().nonnegative(),
    valueRangeHigh: z.number().nonnegative(),
    confidence: z.enum(["high", "medium", "low"]),
    conditionAssessment: z.string().min(1),
    marketAnalysis: z.string().min(1),
    comparableSales: z
      .array(
        z.object({
          itemDescription: z.string(),
          typicalRangeLow: z.number().nonnegative(),
          typicalRangeHigh: z.number().nonnegative(),
          basis: z.string(),
        })
      )
      .default([]),
    factorsIncreasingValue: z.array(z.string()).default([]),
    factorsDecreasingValue: z.array(z.string()).default([]),
    disclaimer: z.string().optional(),
  })
  .refine(
    (a) =>
      a.valueRangeLow <= a.valueRangeHigh &&
      (a.estimatedValue === 0 ||
        (a.valueRangeLow <= a.estimatedValue && a.estimatedValue <= a.valueRangeHigh)),
    { message: "Value range must be ordered and contain the estimated value" }
  );

export type AppraisalAnalysis = z.infer<typeof appraisalAnalysisSchema>;
