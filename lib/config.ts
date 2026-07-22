// Central place to decide which integrations are "live" vs. demo mode.
// Nothing here ever throws on a missing key - the app must always be able
// to run in demo mode with zero configuration.

export type AIProviderName = "claude" | "openai" | "demo";

function has(value: string | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export const config = {
  get isSupabaseConfigured() {
    return has(process.env.NEXT_PUBLIC_SUPABASE_URL) && has(process.env.SUPABASE_SERVICE_ROLE_KEY);
  },
  get isAnthropicConfigured() {
    return has(process.env.ANTHROPIC_API_KEY);
  },
  get isOpenAIConfigured() {
    return has(process.env.OPENAI_API_KEY);
  },
  get isResendConfigured() {
    return has(process.env.RESEND_API_KEY) && has(process.env.RESEND_FROM_EMAIL);
  },
  /** Resolves the AI provider to actually use, falling back to the safe demo simulator. */
  get resolvedAIProvider(): AIProviderName {
    const requested = (process.env.AI_PROVIDER ?? "demo").toLowerCase();
    if (requested === "claude" && this.isAnthropicConfigured) return "claude";
    if (requested === "openai" && this.isOpenAIConfigured) return "openai";
    return "demo";
  },
  get anthropicModel() {
    return process.env.ANTHROPIC_MODEL || "claude-sonnet-5";
  },
  get openAIModel() {
    return process.env.OPENAI_MODEL || "gpt-4o-mini";
  },
  get resendFromEmail() {
    return process.env.RESEND_FROM_EMAIL || "";
  },
  /** True whenever every integration is running against seeded, in-memory demo data. */
  get isFullDemoMode() {
    return !this.isSupabaseConfigured;
  },
} as const;
