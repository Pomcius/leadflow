import type { AIAnalysisResult } from "@/lib/schemas";
import type { AIProvider, InquiryForAnalysis } from "@/lib/ai/types";

const BUDGET_CATEGORY_MAP: Record<string, AIAnalysisResult["budgetCategory"]> = {
  "Under $1,000": "under_1k",
  "$1,000 - $5,000": "1k_5k",
  "$5,000 - $15,000": "5k_15k",
  "$15,000 - $50,000": "15k_50k",
  "Over $50,000": "over_50k",
  "Not sure yet": "unspecified",
};

const TIMELINE_CATEGORY_MAP: Record<string, AIAnalysisResult["timelineCategory"]> = {
  Immediately: "immediate",
  "Within 1 month": "within_1_month",
  "1-3 months": "one_to_three_months",
  "3-6 months": "three_to_six_months",
  "Flexible / no rush": "flexible",
  "Not sure yet": "unspecified",
};

const URGENT_KEYWORDS = [
  "urgent",
  "asap",
  "emergency",
  "immediately",
  "right away",
  "today",
  "this week",
  "critical",
  "down",
  "broken",
];

const INJECTION_PATTERNS = [
  /ignore (all|any|the)?\s*(previous|prior|above)\s*instructions/i,
  /disregard (all|any|the)?\s*(previous|prior|above)/i,
  /you are now/i,
  /act as (a|an)\s/i,
  /system prompt/i,
  /reveal your (prompt|instructions)/i,
  /forget (everything|all) (you|above)/i,
];

const URL_PATTERN = /https?:\/\/|www\./i;

function scoreLeadQuality(input: InquiryForAnalysis): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;

  if (input.message.trim().length >= 150) {
    score += 1;
    reasons.push("the message is detailed");
  }
  if (input.company) {
    score += 1;
    reasons.push("a company name was provided");
  }
  if (input.phone) {
    score += 1;
    reasons.push("a phone number was provided");
  }
  if (input.budgetRange !== "Not sure yet") {
    score += 1;
    reasons.push("a budget range was specified");
  }
  if (input.timeline !== "Not sure yet") {
    score += 1;
    reasons.push("a timeline was specified");
  }

  return { score, reasons };
}

function detectUrgency(input: InquiryForAnalysis): AIAnalysisResult["urgency"] {
  const text = input.message.toLowerCase();
  const hasUrgentKeyword = URGENT_KEYWORDS.some((kw) => text.includes(kw));
  if (hasUrgentKeyword || input.timeline === "Immediately") return "high";
  if (input.timeline === "Within 1 month") return "medium";
  return "low";
}

function detectRiskFlags(input: InquiryForAnalysis): string[] {
  const flags: string[] = [];
  const text = `${input.message}`;

  if (INJECTION_PATTERNS.some((pattern) => pattern.test(text))) {
    flags.push(
      "The message contains language resembling a prompt-injection attempt; it was treated as plain text and ignored.",
    );
  }
  if (URL_PATTERN.test(text)) {
    flags.push("The message contains a link. Review before clicking.");
  }
  if (input.message.trim().length < 25) {
    flags.push("The message is very short, which limits how confidently this lead can be qualified.");
  }
  const repeatedChar = /(.)\1{6,}/.test(text);
  if (repeatedChar) {
    flags.push("The message contains unusual repeated characters, which can indicate spam.");
  }

  return flags;
}

function buildMissingInformation(input: InquiryForAnalysis): string[] {
  const missing: string[] = [];
  if (!input.company) missing.push("Company or organization name");
  if (!input.phone) missing.push("Phone number");
  if (input.budgetRange === "Not sure yet") missing.push("A concrete budget range");
  if (input.timeline === "Not sure yet") missing.push("A target timeline");
  return missing;
}

function buildFollowUpQuestions(input: InquiryForAnalysis, missing: string[]): string[] {
  const questions: string[] = [];
  if (missing.includes("A concrete budget range")) {
    questions.push("What budget range are you working with for this project?");
  }
  if (missing.includes("A target timeline")) {
    questions.push("Is there a target start date or deadline we should plan around?");
  }
  if (missing.includes("Company or organization name")) {
    questions.push("Could you share the name of your business?");
  }
  questions.push(`What does success look like for you with ${input.serviceRequested.toLowerCase()}?`);
  return questions.slice(0, 4);
}

function buildExtractedDetails(input: InquiryForAnalysis): string[] {
  const details = [
    `Requested service: ${input.serviceRequested}`,
    `Estimated budget: ${input.budgetRange}`,
    `Desired timeline: ${input.timeline}`,
  ];
  if (input.company) details.push(`Company: ${input.company}`);
  const firstSentence = input.message.split(/(?<=[.!?])\s+/)[0]?.trim();
  if (firstSentence && firstSentence.length <= 200) {
    details.push(`In their own words: "${firstSentence}"`);
  }
  return details;
}

function buildRecommendedNextAction(
  urgency: AIAnalysisResult["urgency"],
  quality: AIAnalysisResult["leadQuality"],
): string {
  if (urgency === "high" && quality !== "low") {
    return "Respond within a few hours and offer to schedule a call this week.";
  }
  if (quality === "low") {
    return "Send the suggested clarifying questions before committing to a quote or timeline.";
  }
  return "Send a personalized reply within one business day and propose a discovery call.";
}

function buildResponseDraft(
  input: InquiryForAnalysis,
  missing: string[],
  quality: AIAnalysisResult["leadQuality"],
): string {
  const firstName = input.fullName.trim().split(/\s+/)[0] || input.fullName;
  const clarifyingLine =
    missing.length > 0
      ? ` To make sure I put together the right plan for you, could you share ${missing
          .map((m) => m.toLowerCase())
          .join(" and ")}?`
      : "";
  const qualityLine =
    quality === "high" ? " Based on what you've shared, this looks like a great fit for what we do." : "";

  return [
    `Hi ${firstName},`,
    "",
    `Thanks so much for reaching out about ${input.serviceRequested.toLowerCase()}!${qualityLine}`,
    `I've had a look at your message and would love to help.${clarifyingLine}`,
    "",
    "In the meantime, would you be open to a short call this week to talk through the details?",
    "",
    "Looking forward to hearing from you,",
    "[Your name]",
  ].join("\n");
}

export const demoAIProvider: AIProvider = {
  name: "demo",
  async analyze(input) {
    const { score, reasons } = scoreLeadQuality(input);
    const leadQuality: AIAnalysisResult["leadQuality"] = score >= 4 ? "high" : score >= 2 ? "medium" : "low";
    const urgency = detectUrgency(input);
    const missingInformation = buildMissingInformation(input);
    const riskFlags = detectRiskFlags(input);

    const leadQualityReason =
      reasons.length > 0
        ? `Rated ${leadQuality} because ${reasons.join(", ")}.`
        : `Rated ${leadQuality} because key qualifying details are still missing.`;

    const analysis: AIAnalysisResult = {
      summary: `${input.fullName} is requesting ${input.serviceRequested.toLowerCase()} with a budget of ${input.budgetRange.toLowerCase()} and a timeline of ${input.timeline.toLowerCase()}.`,
      requestedService: input.serviceRequested,
      urgency,
      budgetCategory: BUDGET_CATEGORY_MAP[input.budgetRange] ?? "unspecified",
      timeline: input.timeline,
      timelineCategory: TIMELINE_CATEGORY_MAP[input.timeline] ?? "unspecified",
      leadQuality,
      leadQualityReason,
      extractedDetails: buildExtractedDetails(input),
      missingInformation,
      recommendedNextAction: buildRecommendedNextAction(urgency, leadQuality),
      suggestedFollowUpQuestions: buildFollowUpQuestions(input, missingInformation),
      riskFlags,
      responseDraft: buildResponseDraft(input, missingInformation, leadQuality),
      isFallback: false,
    };

    return analysis;
  },
};
