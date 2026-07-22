import type { FollowUp, InquiryInput, Lead, LeadWithRelations } from "@/lib/schemas";
import type { ActionResult } from "@/lib/workflow/errors";

export interface DashboardStats {
  totalLeads: number;
  newLeads: number;
  awaitingApproval: number;
  followUpsDue: number;
  recentLeads: LeadWithRelations[];
}

export interface FollowUpWithLead {
  followUp: FollowUp;
  lead: Lead;
}

export interface LeadFilters {
  search?: string;
  status?: string;
  service?: string;
  urgency?: string;
  sort?: "newest" | "oldest" | "urgency" | "follow_up_date";
}

/**
 * Everything the app needs from a data backend. lib/store/demo-store.ts
 * implements this in memory for demo mode with zero configuration;
 * lib/store/supabase-store.ts implements the same contract against
 * Supabase Postgres for production use. Swapping between them is a config
 * change, not an application-logic change.
 */
export interface LeadRepository {
  listLeads(filters?: LeadFilters): Promise<LeadWithRelations[]>;
  getLead(id: string): Promise<LeadWithRelations | null>;
  createInquiry(input: InquiryInput): Promise<LeadWithRelations>;

  runAnalysis(leadId: string): Promise<ActionResult<LeadWithRelations>>;
  updateDraft(leadId: string, content: string): Promise<ActionResult<LeadWithRelations>>;
  approveDraft(leadId: string): Promise<ActionResult<LeadWithRelations>>;
  sendDraft(leadId: string): Promise<ActionResult<LeadWithRelations>>;

  scheduleFollowUp(leadId: string, dueAt: string, note: string): Promise<ActionResult<LeadWithRelations>>;
  completeFollowUp(followUpId: string): Promise<ActionResult<LeadWithRelations>>;
  rescheduleFollowUp(followUpId: string, dueAt: string): Promise<ActionResult<LeadWithRelations>>;

  applyStatusAction(
    leadId: string,
    action: "qualify" | "close" | "archive",
  ): Promise<ActionResult<LeadWithRelations>>;

  listFollowUps(): Promise<FollowUpWithLead[]>;
  getDashboardStats(): Promise<DashboardStats>;
}
