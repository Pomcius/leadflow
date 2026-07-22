import { getAIProvider } from "@/lib/ai";
import { buildSafeFallbackAnalysis } from "@/lib/ai/fallback";
import type { AIProvider, InquiryForAnalysis } from "@/lib/ai/types";
import type { AIAnalysisResult } from "@/lib/schemas";
import { AIAnalysisSchema } from "@/lib/schemas";

export interface AnalyzeOutcome {
  analysis: AIAnalysisResult;
  providerName: string;
  usedFallback: boolean;
  errorMessage?: string;
}

/**
 * Runs the configured AI provider and guarantees a schema-valid result no
 * matter what happens - a provider outage or a malformed model response
 * degrades to a safe, clearly-marked fallback instead of leaving the lead
 * stuck with no analysis.
 */
export async function analyzeInquiry(
  input: InquiryForAnalysis,
  provider: AIProvider = getAIProvider(),
): Promise<AnalyzeOutcome> {
  try {
    const analysis = await provider.analyze(input);
    // Defense in depth: re-validate even though providers already validate internally.
    const revalidated = AIAnalysisSchema.parse(analysis);
    return { analysis: revalidated, providerName: provider.name, usedFallback: false };
  } catch (error) {
    const analysis = buildSafeFallbackAnalysis(input);
    return {
      analysis,
      providerName: provider.name,
      usedFallback: true,
      errorMessage: error instanceof Error ? error.message : "Unknown AI provider error.",
    };
  }
}
