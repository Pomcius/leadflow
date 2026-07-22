import { describe, expect, it, beforeEach } from "vitest";
import { POST } from "@/app/api/inquiries/route";
import { getDemoStore } from "@/lib/store/demo-store";

function makeRequest(body: unknown) {
  return new Request("http://localhost/api/inquiries", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": "203.0.113.5" },
    body: JSON.stringify(body),
  });
}

function validBody(overrides: Record<string, unknown> = {}) {
  return {
    fullName: "Morgan Lee",
    email: "morgan.lee@example.com",
    company: "",
    phone: "",
    serviceRequested: "Consulting",
    budgetRange: "$1,000 - $5,000",
    timeline: "Within 1 month",
    message: "We're looking for help streamlining our client onboarding process end to end.",
    consent: true,
    honeypot: "",
    ...overrides,
  };
}

describe("POST /api/inquiries", () => {
  beforeEach(() => {
    getDemoStore().reset();
  });

  it("creates and analyzes a valid inquiry, returning the final lead state", async () => {
    const response = await POST(makeRequest(validBody()) as never);
    const payload = await response.json();

    expect(response.status).toBe(201);
    expect(payload.ok).toBe(true);
    expect(payload.data.lead.status).toBe("awaiting_approval");
    expect(payload.data.lead.analysis).not.toBeNull();
    expect(payload.data.lead.draft).not.toBeNull();
  });

  it("rejects a submission with no consent", async () => {
    const response = await POST(makeRequest(validBody({ consent: false })) as never);
    const payload = await response.json();

    expect(response.status).toBe(400);
    expect(payload.ok).toBe(false);
    expect(payload.error.code).toBe("VALIDATION");
  });

  it("pretends success for a filled honeypot without ever saving a lead", async () => {
    const before = await getDemoStore().listLeads();

    const response = await POST(makeRequest(validBody({ honeypot: "I am a bot" })) as never);
    const payload = await response.json();

    expect(response.status).toBe(201);
    expect(payload.ok).toBe(true);

    const after = await getDemoStore().listLeads();
    expect(after.length).toBe(before.length);
  });

  it("never claims success when the submission was not actually saved (rejects instead)", async () => {
    const response = await POST(makeRequest(validBody({ message: "short" })) as never);
    const payload = await response.json();

    expect(payload.ok).toBe(false);
    const leads = await getDemoStore().listLeads();
    expect(leads.some((l) => l.email === "morgan.lee@example.com")).toBe(false);
  });
});
