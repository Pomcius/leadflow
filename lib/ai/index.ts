import { config } from "@/lib/config";
import { demoAIProvider } from "@/lib/ai/demo-provider";
import { claudeAIProvider } from "@/lib/ai/claude-provider";
import { openAIProvider } from "@/lib/ai/openai-provider";
import type { AIProvider } from "@/lib/ai/types";

export function getAIProvider(): AIProvider {
  switch (config.resolvedAIProvider) {
    case "claude":
      return claudeAIProvider;
    case "openai":
      return openAIProvider;
    default:
      return demoAIProvider;
  }
}

export type { AIProvider, InquiryForAnalysis } from "@/lib/ai/types";
export { AIProviderError } from "@/lib/ai/types";
