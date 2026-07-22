import { Resend } from "resend";
import { config } from "@/lib/config";
import { EmailProviderError, type EmailProvider } from "@/lib/email/types";

export const resendEmailProvider: EmailProvider = {
  name: "resend",
  async send({ to, subject, body }) {
    const client = new Resend(process.env.RESEND_API_KEY);
    try {
      const result = await client.emails.send({
        from: config.resendFromEmail,
        to,
        subject,
        text: body,
      });
      if (result.error) {
        throw new EmailProviderError(result.error.message);
      }
      return { simulated: false, providerMessageId: result.data?.id ?? null };
    } catch (error) {
      if (error instanceof EmailProviderError) throw error;
      throw new EmailProviderError("Resend API request failed.", error);
    }
  },
};
