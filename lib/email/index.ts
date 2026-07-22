import { config } from "@/lib/config";
import { demoEmailProvider } from "@/lib/email/demo-provider";
import { resendEmailProvider } from "@/lib/email/resend-provider";
import type { EmailProvider, SendEmailInput, SendEmailResult } from "@/lib/email/types";

export function getEmailProvider(): EmailProvider {
  return config.isResendConfigured ? resendEmailProvider : demoEmailProvider;
}

export type SendApprovedResponseResult = SendEmailResult;

/**
 * The only entry point that is allowed to dispatch an approved draft.
 * Callers (API routes) are responsible for confirming the draft is
 * approved and unsent before calling this - this function does not know
 * about leads, only about sending mail through whichever provider is
 * configured.
 */
export async function sendApprovedResponse(input: SendEmailInput): Promise<SendApprovedResponseResult> {
  const provider = getEmailProvider();
  return provider.send(input);
}

export type { EmailProvider, SendEmailInput, SendEmailResult } from "@/lib/email/types";
export { EmailProviderError } from "@/lib/email/types";
