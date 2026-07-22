// Shared vocabulary for the inquiry form, AI classification, and workflow status.
// Keeping these as single-source-of-truth arrays lets the form, schemas, and UI
// badges all stay in sync.

export const SERVICE_OPTIONS = [
  "Website design",
  "Marketing services",
  "Consulting",
  "Cleaning services",
  "Home services",
  "Photography",
  "Software / automation",
  "Other",
] as const;

export const BUDGET_OPTIONS = [
  "Under $1,000",
  "$1,000 - $5,000",
  "$5,000 - $15,000",
  "$15,000 - $50,000",
  "Over $50,000",
  "Not sure yet",
] as const;

export const TIMELINE_OPTIONS = [
  "Immediately",
  "Within 1 month",
  "1-3 months",
  "3-6 months",
  "Flexible / no rush",
  "Not sure yet",
] as const;

export const URGENCY_LEVELS = ["low", "medium", "high"] as const;

export const LEAD_QUALITY_LEVELS = ["low", "medium", "high"] as const;

export const BUDGET_CATEGORIES = [
  "under_1k",
  "1k_5k",
  "5k_15k",
  "15k_50k",
  "over_50k",
  "unspecified",
] as const;

export const BUDGET_CATEGORY_LABELS: Record<(typeof BUDGET_CATEGORIES)[number], string> = {
  under_1k: "Under $1k",
  "1k_5k": "$1k - $5k",
  "5k_15k": "$5k - $15k",
  "15k_50k": "$15k - $50k",
  over_50k: "Over $50k",
  unspecified: "Unspecified",
};

export const TIMELINE_CATEGORIES = [
  "immediate",
  "within_1_month",
  "one_to_three_months",
  "three_to_six_months",
  "flexible",
  "unspecified",
] as const;

export const LEAD_STATUSES = [
  "new",
  "analyzed",
  "awaiting_approval",
  "response_approved",
  "response_sent",
  "follow_up_due",
  "qualified",
  "closed",
  "archived",
] as const;

export const LEAD_STATUS_LABELS: Record<(typeof LEAD_STATUSES)[number], string> = {
  new: "New",
  analyzed: "Analyzed",
  awaiting_approval: "Awaiting approval",
  response_approved: "Response approved",
  response_sent: "Response sent",
  follow_up_due: "Follow-up due",
  qualified: "Qualified",
  closed: "Closed",
  archived: "Archived",
};

export const ACTIVITY_TYPES = [
  "inquiry_received",
  "analysis_started",
  "analysis_completed",
  "analysis_failed",
  "draft_created",
  "draft_edited",
  "draft_approved",
  "email_sent",
  "email_sent_simulated",
  "follow_up_scheduled",
  "follow_up_completed",
  "status_changed",
] as const;

export const ACTIVITY_LABELS: Record<(typeof ACTIVITY_TYPES)[number], string> = {
  inquiry_received: "Inquiry received",
  analysis_started: "AI analysis started",
  analysis_completed: "AI analysis completed",
  analysis_failed: "AI analysis failed",
  draft_created: "Response draft created",
  draft_edited: "Response draft edited",
  draft_approved: "Response draft approved",
  email_sent: "Email sent",
  email_sent_simulated: "Email sent (simulated)",
  follow_up_scheduled: "Follow-up scheduled",
  follow_up_completed: "Follow-up completed",
  status_changed: "Lead status changed",
};

export const FOLLOW_UP_STATUSES = ["pending", "completed"] as const;

export const ACTIVITY_ACTORS = ["system", "user"] as const;
