import { describe, expect, it } from "vitest";
import { InquiryInputSchema } from "@/lib/schemas";

function validInquiry(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    fullName: "Casey Rivers",
    email: "casey@example.com",
    company: "Rivers Studio",
    phone: "555-123-4567",
    serviceRequested: "Website design",
    budgetRange: "$1,000 - $5,000",
    timeline: "Within 1 month",
    message: "We'd like a new marketing site with a blog and contact form, ready in about a month.",
    consent: true,
    honeypot: "",
    ...overrides,
  };
}

describe("InquiryInputSchema", () => {
  it("accepts a well-formed submission", () => {
    const result = InquiryInputSchema.safeParse(validInquiry());
    expect(result.success).toBe(true);
  });

  it("rejects a missing/false consent checkbox", () => {
    const result = InquiryInputSchema.safeParse(validInquiry({ consent: false }));
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email address", () => {
    const result = InquiryInputSchema.safeParse(validInquiry({ email: "not-an-email" }));
    expect(result.success).toBe(false);
  });

  it("rejects a message that is too short", () => {
    const result = InquiryInputSchema.safeParse(validInquiry({ message: "too short" }));
    expect(result.success).toBe(false);
  });

  it("still schema-validates a filled-in honeypot (the route layer decides what to do with it)", () => {
    // The schema intentionally does not reject a filled honeypot - if it
    // did, the API route's "pretend success" response (app/api/inquiries/
    // route.ts) would never be reached, and a validation-error response
    // would tip bots off to which field to leave blank.
    const result = InquiryInputSchema.safeParse(validInquiry({ honeypot: "I am a bot" }));
    expect(result.success).toBe(true);
  });

  it("allows optional company and phone to be omitted", () => {
    const { company, phone, ...rest } = validInquiry();
    void company;
    void phone;
    const result = InquiryInputSchema.safeParse(rest);
    expect(result.success).toBe(true);
  });

  it("rejects a name that is too short", () => {
    const result = InquiryInputSchema.safeParse(validInquiry({ fullName: "A" }));
    expect(result.success).toBe(false);
  });
});
