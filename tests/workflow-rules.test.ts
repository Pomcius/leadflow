import { describe, expect, it } from "vitest";
import {
  canAnalyze,
  canApplyStatusAction,
  canApprove,
  canModifyFollowUp,
  canSend,
  deriveEffectiveStatus,
} from "@/lib/workflow/rules";
import type { FollowUp, Lead, ResponseDraft } from "@/lib/schemas";

function makeLead(overrides: Partial<Lead> = {}): Lead {
  return {
    id: "lead-1",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: "new",
    fullName: "Test Person",
    email: "test@example.com",
    company: null,
    phone: null,
    serviceRequested: "Consulting",
    budgetRange: "Not sure yet",
    timeline: "Not sure yet",
    message: "A message that is long enough to pass validation checks easily.",
    consentGiven: true,
    ...overrides,
  };
}

function makeDraft(overrides: Partial<ResponseDraft> = {}): ResponseDraft {
  return {
    id: "draft-1",
    leadId: "lead-1",
    content: "Hi there, thanks for reaching out.",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    approvedAt: null,
    sentAt: null,
    simulated: false,
    ...overrides,
  };
}

describe("canSend - the core send-gating rule", () => {
  it("blocks sending when there is no draft at all", () => {
    const result = canSend(makeLead(), null);
    expect(result.ok).toBe(false);
  });

  it("blocks sending an unapproved draft", () => {
    const result = canSend(makeLead({ status: "awaiting_approval" }), makeDraft());
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("NOT_APPROVED");
  });

  it("allows sending an approved, unsent draft", () => {
    const result = canSend(
      makeLead({ status: "response_approved" }),
      makeDraft({ approvedAt: new Date().toISOString() }),
    );
    expect(result.ok).toBe(true);
  });

  it("blocks sending a draft that was already sent (no double sends)", () => {
    const now = new Date().toISOString();
    const result = canSend(
      makeLead({ status: "response_sent" }),
      makeDraft({ approvedAt: now, sentAt: now }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("ALREADY_SENT");
  });

  it("blocks sending on a closed lead even if the draft is approved", () => {
    const result = canSend(
      makeLead({ status: "closed" }),
      makeDraft({ approvedAt: new Date().toISOString() }),
    );
    expect(result.ok).toBe(false);
  });
});

describe("canApprove", () => {
  it("blocks approving a draft that is already approved", () => {
    const result = canApprove(
      makeLead({ status: "response_approved" }),
      makeDraft({ approvedAt: new Date().toISOString() }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("ALREADY_APPROVED");
  });

  it("blocks approving a draft that was already sent (it is necessarily already approved too)", () => {
    const now = new Date().toISOString();
    const result = canApprove(
      makeLead({ status: "response_sent" }),
      makeDraft({ approvedAt: now, sentAt: now }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("ALREADY_APPROVED");
  });

  it("allows approving a fresh, unapproved draft", () => {
    const result = canApprove(makeLead({ status: "awaiting_approval" }), makeDraft());
    expect(result.ok).toBe(true);
  });
});

describe("canAnalyze", () => {
  it("allows analyzing a brand-new lead", () => {
    expect(canAnalyze(makeLead({ status: "new" })).ok).toBe(true);
  });

  it("blocks re-analyzing a lead that has already moved past new", () => {
    expect(canAnalyze(makeLead({ status: "awaiting_approval" })).ok).toBe(false);
  });
});

describe("canModifyFollowUp", () => {
  const pending: FollowUp = {
    id: "fu-1",
    leadId: "lead-1",
    dueAt: new Date().toISOString(),
    note: "",
    status: "pending",
    createdAt: new Date().toISOString(),
    completedAt: null,
  };

  it("allows completing/rescheduling a pending follow-up", () => {
    expect(canModifyFollowUp(pending).ok).toBe(true);
  });

  it("blocks modifying an already-completed follow-up", () => {
    expect(
      canModifyFollowUp({ ...pending, status: "completed", completedAt: new Date().toISOString() }).ok,
    ).toBe(false);
  });
});

describe("canApplyStatusAction", () => {
  it("allows qualifying an in-progress lead", () => {
    const result = canApplyStatusAction(makeLead({ status: "response_sent" }), "qualify");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toBe("qualified");
  });

  it("blocks changing status on a closed lead (except archiving)", () => {
    expect(canApplyStatusAction(makeLead({ status: "closed" }), "qualify").ok).toBe(false);
    expect(canApplyStatusAction(makeLead({ status: "closed" }), "close").ok).toBe(false);
  });

  it("allows archiving even a closed lead, but not an already-archived one", () => {
    expect(canApplyStatusAction(makeLead({ status: "closed" }), "archive").ok).toBe(true);
    expect(canApplyStatusAction(makeLead({ status: "archived" }), "archive").ok).toBe(false);
  });
});

describe("deriveEffectiveStatus", () => {
  it("leaves status untouched when there is no overdue follow-up", () => {
    const lead = makeLead({ status: "response_sent" });
    const future: FollowUp = {
      id: "fu-1",
      leadId: lead.id,
      dueAt: new Date(Date.now() + 86_400_000).toISOString(),
      note: "",
      status: "pending",
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    expect(deriveEffectiveStatus(lead, [future])).toBe("response_sent");
  });

  it("projects to follow_up_due once a pending follow-up is overdue", () => {
    const lead = makeLead({ status: "response_sent" });
    const overdue: FollowUp = {
      id: "fu-1",
      leadId: lead.id,
      dueAt: new Date(Date.now() - 86_400_000).toISOString(),
      note: "",
      status: "pending",
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    expect(deriveEffectiveStatus(lead, [overdue])).toBe("follow_up_due");
  });

  it("does not project follow_up_due for leads that have not been sent yet", () => {
    const lead = makeLead({ status: "awaiting_approval" });
    const overdue: FollowUp = {
      id: "fu-1",
      leadId: lead.id,
      dueAt: new Date(Date.now() - 86_400_000).toISOString(),
      note: "",
      status: "pending",
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    expect(deriveEffectiveStatus(lead, [overdue])).toBe("awaiting_approval");
  });
});
