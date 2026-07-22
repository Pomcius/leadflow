import Anthropic from "@anthropic-ai/sdk";
import { config } from "@/lib/config";
import { AI_SYSTEM_PROMPT, buildAnalysisUserMessage } from "@/lib/ai/prompt";
import { parseModelJSON } from "@/lib/ai/parse-json";
import { AIAnalysisSchema } from "@/lib/schemas";
import { AIProviderError, type AIProvider } from "@/lib/ai/types";

export const claudeAIProvider: AIProvider = {
  name: "claude",
  async analyze(input) {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

    let raw: string;
    try {
      const response = await client.messages.create({
        model: config.anthropicModel,
        max_tokens: 1500,
        system: AI_SYSTEM_PROMPT,
        messages: [{ role: "user", content: buildAnalysisUserMessage(input) }],
      });
      raw = response.content
        .filter((block): block is Anthropic.TextBlock => block.type === "text")
        .map((block) => block.text)
        .join("\n");
    } catch (error) {
      throw new AIProviderError("Claude API request failed.", error);
    }

    let parsed: unknown;
    try {
      parsed = parseModelJSON(raw);
    } catch (error) {
      throw new AIProviderError("Claude response was not valid JSON.", error);
    }

    const result = AIAnalysisSchema.safeParse(parsed);
    if (!result.success) {
      throw new AIProviderError("Claude response did not match the expected schema.", result.error);
    }
    return result.data;
  },
};
