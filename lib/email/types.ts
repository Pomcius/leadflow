export interface SendEmailInput {
  to: string;
  subject: string;
  body: string;
}

export interface SendEmailResult {
  simulated: boolean;
  providerMessageId: string | null;
}

export interface EmailProvider {
  name: "resend" | "demo";
  send(input: SendEmailInput): Promise<SendEmailResult>;
}

export class EmailProviderError extends Error {
  constructor(
    message: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = "EmailProviderError";
  }
}
