import type { EmailProvider } from "@/lib/email/types";

/** Never actually sends anything - just records that a send was simulated. */
export const demoEmailProvider: EmailProvider = {
  name: "demo",
  async send() {
    return { simulated: true, providerMessageId: `sim_${Date.now().toString(36)}` };
  },
};
