import { describe, expect, it, beforeEach } from "vitest";
import { DemoLeadRepository } from "@/lib/store/demo-store";
import type { InquiryInput } from "@/lib/schemas";

function sampleInquiry(overrides: Partial<InquiryInput> = {}): InquiryInput {
  return {
    fullName: "Jamie Fox",
    email: "jamie.fox@example.com",
    company: "Fox Design Co",
    phone: "555-222-3333",
    serviceRequested: "Website design",
    budgetRange: "$5,000 - $15,000",
    timeline: "Within 1 month",
    message: "We need a full redesign of our marketing site with a focus on mobile conversion rates.",
    consent: true,
    honeypot: "",
    ...overrides,
  };
}

describe("DemoLeadRepository - end to end workflow", () => {
  let store: DemoLeadRepository;

  beforeEach(() => {
    store = new DemoLeadRepository();
  });

  it("creates an inquiry and analyzes it into an awaiting-approval lead with a draft", async () => {
    const created = await store.createInquiry(sampleInquiry());
    expect(created.status).toBe("new");
    expect(created.activities.some((a) => a.type === "inquiry_received")).toBe(true);

    const analyzed = await store.runAnalysis(created.id);
    expect(analyzed.ok).toBe(true);
    if (!analyzed.ok) return;
    expect(analyzed.data.status).toBe("awaiting_approval");
    expect(analyzed.data.analysis).not.toBeNull();
    expect(analyzed.data.draft).not.toBeNull();
    expect(analyzed.data.activities.some((a) => a.type === "analysis_completed")).toBe(true);
    expect(analyzed.data.activities.some((a) => a.type === "draft_created")).toBe(true);
  });

  it("never allows sending a draft before it has been approved", async () => {
    const created = await store.createInquiry(sampleInquiry());
    await store.runAnalysis(created.id);

    const sendResult = await store.sendDraft(created.id);
    expect(sendResult.ok).toBe(false);
    if (sendResult.ok) return;
    expect(sendResult.error.code).toBe("NOT_APPROVED");

    const lead = await store.getLead(created.id);
    expect(lead?.draft?.sentAt).toBeNull();
    expect(lead?.status).not.toBe("response_sent");
  });

  it("allows sending only after explicit approval, and records it as simulated in demo mode", async () => {
    const created = await store.createInquiry(sampleInquiry());
    await store.runAnalysis(created.id);

    const approved = await store.approveDraft(created.id);
    expect(approved.ok).toBe(true);

    const sent = await store.sendDraft(created.id);
    expect(sent.ok).toBe(true);
    if (!sent.ok) return;
    expect(sent.data.status).toBe("response_sent");
    expect(sent.data.draft?.sentAt).not.toBeNull();
    expect(sent.data.draft?.simulated).toBe(true);
    expect(sent.data.activities.some((a) => a.type === "email_sent_simulated")).toBe(true);
  });

  it("prevents sending the same draft twice", async () => {
    const created = await store.createInquiry(sampleInquiry());
    await store.runAnalysis(created.id);
    await store.approveDraft(created.id);
    await store.sendDraft(created.id);

    const secondSend = await store.sendDraft(created.id);
    expect(secondSend.ok).toBe(false);
    if (secondSend.ok) return;
    expect(secondSend.error.code).toBe("ALREADY_SENT");
  });

  it("revokes approval when an approved draft is edited, requiring re-approval before sending", async () => {
    const created = await store.createInquiry(sampleInquiry());
    await store.runAnalysis(created.id);
    await store.approveDraft(created.id);

    const edited = await store.updateDraft(created.id, "An updated draft after approval.");
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;
    expect(edited.data.draft?.approvedAt).toBeNull();
    expect(edited.data.status).toBe("awaiting_approval");

    const blockedSend = await store.sendDraft(created.id);
    expect(blockedSend.ok).toBe(false);
    if (blockedSend.ok) return;
    expect(blockedSend.error.code).toBe("NOT_APPROVED");
  });

  it("schedules a follow-up and reflects an overdue one as follow_up_due after sending", async () => {
    const created = await store.createInquiry(sampleInquiry());
    await store.runAnalysis(created.id);
    await store.approveDraft(created.id);
    await store.sendDraft(created.id);

    const pastDue = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const scheduled = await store.scheduleFollowUp(created.id, pastDue, "Check in after the proposal.");
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) return;
    expect(scheduled.data.effectiveStatus).toBe("follow_up_due");

    const followUpId = scheduled.data.followUps[0]!.id;
    const completed = await store.completeFollowUp(followUpId);
    expect(completed.ok).toBe(true);
    if (!completed.ok) return;
    expect(completed.data.effectiveStatus).toBe("response_sent");
  });

  it("applies lead status actions (qualify/close/archive) with guarded transitions", async () => {
    const created = await store.createInquiry(sampleInquiry());
    await store.runAnalysis(created.id);
    await store.approveDraft(created.id);
    await store.sendDraft(created.id);

    const qualified = await store.applyStatusAction(created.id, "qualify");
    expect(qualified.ok).toBe(true);
    if (qualified.ok) expect(qualified.data.status).toBe("qualified");

    const closed = await store.applyStatusAction(created.id, "close");
    expect(closed.ok).toBe(true);
    if (closed.ok) expect(closed.data.status).toBe("closed");

    const blockedQualify = await store.applyStatusAction(created.id, "qualify");
    expect(blockedQualify.ok).toBe(false);

    const archived = await store.applyStatusAction(created.id, "archive");
    expect(archived.ok).toBe(true);
    if (archived.ok) expect(archived.data.status).toBe("archived");
  });

  it("comes pre-seeded with realistic demo leads across the pipeline", async () => {
    const leads = await store.listLeads();
    expect(leads.length).toBeGreaterThanOrEqual(5);
    const statuses = new Set(leads.map((l) => l.status));
    expect(statuses.has("new")).toBe(true);
    expect(statuses.has("awaiting_approval")).toBe(true);
    expect(leads.some((l) => l.effectiveStatus === "follow_up_due")).toBe(true);
  });

  it("computes dashboard stats from the seeded data", async () => {
    const stats = await store.getDashboardStats();
    expect(stats.totalLeads).toBeGreaterThan(0);
    expect(stats.recentLeads.length).toBeGreaterThan(0);
    expect(stats.followUpsDue).toBeGreaterThanOrEqual(1);
  });
});
