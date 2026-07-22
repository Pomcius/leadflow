import type { AIAnalysisResult } from "@/lib/schemas";

export interface InquiryForAnalysis {
  fullName: string;
  email: string;
  company: string | null;
  phone: string | null;
  serviceRequested: string;
  budgetRange: string;
  timeline: string;
  message: string;
}

export interface AIProvider {
  name: "claude" | "openai" | "demo";
  analyze(input: InquiryForAnalysis): Promise<AIAnalysisResult>;
}

export class AIProviderError extends Error {
  constructor(
    message: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "AIProviderError";
  }
}
