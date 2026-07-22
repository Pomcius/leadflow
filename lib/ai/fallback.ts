import type { AIAnalysisResult } from "@/lib/schemas";
import type { InquiryForAnalysis } from "@/lib/ai/types";

/**
 * Used whenever a real AI provider returns output that fails schema
 * validation (or throws). It always satisfies AIAnalysisSchema, so the
 * pipeline can keep moving instead of leaving the lead stuck - but it is
 * conservative and clearly marked so a human knows to review manually.
 */
export function buildSafeFallbackAnalysis(input: InquiryForAnalysis): AIAnalysisResult {
  const firstName = input.fullName.trim().split(/\s+/)[0] || input.fullName;
  return {
    summary: `${input.fullName} submitted an inquiry about ${input.serviceRequested}. Automated analysis could not be completed reliably - please review manually.`,
    requestedService: input.serviceRequested,
    urgency: "medium",
    budgetCategory: "unspecified",
    timeline: input.timeline,
    timelineCategory: "unspecified",
    leadQuality: "low",
    leadQualityReason:
      "AI analysis output was invalid or unavailable, so no confident quality rating could be produced.",
    extractedDetails: [
      `Requested service: ${input.serviceRequested}`,
      `Estimated budget: ${input.budgetRange}`,
      `Desired timeline: ${input.timeline}`,
    ],
    missingInformation: ["A validated AI analysis (automated analysis failed)"],
    recommendedNextAction: "Review this inquiry manually before responding.",
    suggestedFollowUpQuestions: [
      `Could you tell us more about what you need for ${input.serviceRequested.toLowerCase()}?`,
    ],
    riskFlags: ["Automated AI analysis failed or returned invalid output; this is a safe fallback summary."],
    responseDraft: [
      `Hi ${firstName},`,
      "",
      `Thanks for reaching out about ${input.serviceRequested.toLowerCase()}. I'd like to learn a bit more before proposing next steps.`,
      "",
      "Would you be open to a short call this week?",
      "",
      "Best,",
      "[Your name]",
    ].join("\n"),
    isFallback: true,
  };
}
