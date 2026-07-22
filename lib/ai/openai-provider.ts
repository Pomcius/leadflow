import OpenAI from "openai";
import { config } from "@/lib/config";
import { AI_SYSTEM_PROMPT, buildAnalysisUserMessage } from "@/lib/ai/prompt";
import { parseModelJSON } from "@/lib/ai/parse-json";
import { AIAnalysisSchema } from "@/lib/schemas";
import { AIProviderError, type AIProvider } from "@/lib/ai/types";

export const openAIProvider: AIProvider = {
  name: "openai",
  async analyze(input) {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    let raw: string;
    try {
      const response = await client.chat.completions.create({
        model: config.openAIModel,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: AI_SYSTEM_PROMPT },
          { role: "user", content: buildAnalysisUserMessage(input) },
        ],
      });
      raw = response.choices[0]?.message?.content ?? "";
    } catch (error) {
      throw new AIProviderError("OpenAI API request failed.", error);
    }

    let parsed: unknown;
    try {
      parsed = parseModelJSON(raw);
    } catch (error) {
      throw new AIProviderError("OpenAI response was not valid JSON.", error);
    }

    const result = AIAnalysisSchema.safeParse(parsed);
    if (!result.success) {
      throw new AIProviderError("OpenAI response did not match the expected schema.", result.error);
    }
    return result.data;
  },
};
