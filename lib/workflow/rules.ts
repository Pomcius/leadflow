import type { FollowUp, Lead, LeadStatus, ResponseDraft } from "@/lib/schemas";
import { err, ok, type ActionResult } from "@/lib/workflow/errors";

const TERMINAL_STATUSES: LeadStatus[] = ["closed", "archived"];

export function isTerminalStatus(status: LeadStatus): boolean {
  return TERMINAL_STATUSES.includes(status);
}

/** Only leads that have never been analyzed (or whose analysis failed) can be (re-)analyzed. */
export function canAnalyze(lead: Lead): ActionResult<true> {
  if (lead.status !== "new") {
    return err(
      "INVALID_STATE",
      "This lead has already been analyzed. Re-analysis is only available for new leads.",
    );
  }
  return ok(true);
}

export function canEditDraft(lead: Lead, draft: ResponseDraft | null): ActionResult<true> {
  if (!draft) return err("NOT_FOUND", "This lead does not have a draft yet.");
  if (draft.sentAt)
    return err("INVALID_STATE", "This response has already been sent and can no longer be edited.");
  if (isTerminalStatus(lead.status)) {
    return err("INVALID_STATE", "This lead is closed or archived and can no longer be edited.");
  }
  return ok(true);
}

/**
 * The gate that prevents unapproved drafts from ever being sent. Approving
 * requires a draft that has not already been approved or sent.
 */
export function canApprove(lead: Lead, draft: ResponseDraft | null): ActionResult<true> {
  if (!draft) return err("NOT_FOUND", "This lead does not have a draft yet.");
  if (draft.approvedAt) return err("ALREADY_APPROVED", "This draft has already been approved.");
  if (draft.sentAt) return err("ALREADY_SENT", "This response has already been sent.");
  if (isTerminalStatus(lead.status)) {
    return err("INVALID_STATE", "This lead is closed or archived and can no longer be approved.");
  }
  return ok(true);
}

/**
 * The core security rule for the whole product: a draft can only be sent
 * once it carries an explicit human approval timestamp, and only once.
 */
export function canSend(lead: Lead, draft: ResponseDraft | null): ActionResult<true> {
  if (!draft) return err("NOT_FOUND", "This lead does not have a draft yet.");
  if (!draft.approvedAt) {
    return err("NOT_APPROVED", "This draft must be approved by a human before it can be sent.");
  }
  if (draft.sentAt) return err("ALREADY_SENT", "This response has already been sent.");
  if (isTerminalStatus(lead.status)) {
    return err("INVALID_STATE", "This lead is closed or archived and can no longer be sent to.");
  }
  return ok(true);
}

export function canScheduleFollowUp(lead: Lead): ActionResult<true> {
  if (isTerminalStatus(lead.status)) {
    return err(
      "INVALID_STATE",
      "This lead is closed or archived and can no longer have follow-ups scheduled.",
    );
  }
  return ok(true);
}

export function canModifyFollowUp(followUp: FollowUp): ActionResult<true> {
  if (followUp.status === "completed") {
    return err("INVALID_STATE", "This follow-up has already been completed.");
  }
  return ok(true);
}

export function canApplyStatusAction(
  lead: Lead,
  action: "qualify" | "close" | "archive",
): ActionResult<LeadStatus> {
  if (action === "archive") {
    if (lead.status === "archived") return err("INVALID_STATE", "This lead is already archived.");
    return ok("archived");
  }
  if (isTerminalStatus(lead.status)) {
    return err("INVALID_STATE", "This lead is closed or archived and its status can no longer change.");
  }
  if (action === "qualify") {
    if (lead.status === "qualified") return err("INVALID_STATE", "This lead is already marked as qualified.");
    return ok("qualified");
  }
  if (lead.status === "closed") return err("INVALID_STATE", "This lead is already closed.");
  return ok("closed");
}

/**
 * A lead only ever visually flips to "follow-up due" once it has actually
 * been responded to (or qualified) and a scheduled reminder's due date has
 * passed. We never overwrite the stored pipeline status for this - it's a
 * read-time projection so completing the follow-up (or approving/sending
 * work still in flight) never loses information.
 */
export function deriveEffectiveStatus(lead: Lead, followUps: FollowUp[], now: Date = new Date()): LeadStatus {
  const eligible = lead.status === "response_sent" || lead.status === "qualified";
  if (!eligible) return lead.status;

  const hasOverdueFollowUp = followUps.some(
    (f) => f.status === "pending" && new Date(f.dueAt).getTime() <= now.getTime(),
  );
  return hasOverdueFollowUp ? "follow_up_due" : lead.status;
}
