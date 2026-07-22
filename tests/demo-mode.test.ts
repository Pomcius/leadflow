import { describe, expect, it } from "vitest";
import { config } from "@/lib/config";
import { getAIProvider } from "@/lib/ai";
import { getEmailProvider } from "@/lib/email";
import { getStore } from "@/lib/store";
import { DemoLeadRepository } from "@/lib/store/demo-store";

describe("demo mode (no integrations configured)", () => {
  it("reports every integration as unconfigured by default", () => {
    expect(config.isSupabaseConfigured).toBe(false);
    expect(config.isAnthropicConfigured).toBe(false);
    expect(config.isOpenAIConfigured).toBe(false);
    expect(config.isResendConfigured).toBe(false);
    expect(config.isFullDemoMode).toBe(true);
  });

  it("falls back to the demo AI provider regardless of AI_PROVIDER when no keys are set", () => {
    expect(getAIProvider().name).toBe("demo");
  });

  it("falls back to the demo email provider when Resend is not configured", () => {
    expect(getEmailProvider().name).toBe("demo");
  });

  it("uses the in-memory demo store when Supabase is not configured", () => {
    expect(getStore()).toBeInstanceOf(DemoLeadRepository);
  });
});
