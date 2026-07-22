import { randomUUID } from "crypto";
import type {
  Activity,
  AIAnalysisResult,
  FollowUp,
  InquiryInput,
  Lead,
  LeadWithRelations,
  ResponseDraft,
} from "@/lib/schemas";
import { analyzeInquiry } from "@/lib/ai/analyze";
import { sendApprovedResponse, EmailProviderError } from "@/lib/email";
import { buildSeedData } from "@/lib/store/demo-data";
import {
  canAnalyze,
  canApplyStatusAction,
  canApprove,
  canEditDraft,
  canModifyFollowUp,
  canScheduleFollowUp,
  canSend,
} from "@/lib/workflow/rules";
import { composeLeadWithRelations } from "@/lib/workflow/compose";
import { err, ok, type ActionResult } from "@/lib/workflow/errors";
import type { DashboardStats, FollowUpWithLead, LeadFilters, LeadRepository } from "@/lib/store/types";

interface DemoState {
  leads: Map<string, Lead>;
  analyses: Map<string, AIAnalysisResult>;
  drafts: Map<string, ResponseDraft>;
  followUps: Map<string, FollowUp>;
  activities: Activity[];
}

function urgencyRank(urgency: AIAnalysisResult["urgency"] | undefined): number {
  if (urgency === "high") return 3;
  if (urgency === "medium") return 2;
  if (urgency === "low") return 1;
  return 0;
}

export class DemoLeadRepository implements LeadRepository {
  private state: DemoState;

  constructor() {
    this.state = {
      leads: new Map(),
      analyses: new Map(),
      drafts: new Map(),
      followUps: new Map(),
      activities: [],
    };
    this.seed();
  }

  private seed() {
    for (const bundle of buildSeedData()) {
      this.state.leads.set(bundle.lead.id, bundle.lead);
      if (bundle.analysis) this.state.analyses.set(bundle.lead.id, bundle.analysis);
      if (bundle.draft) this.state.drafts.set(bundle.lead.id, bundle.draft);
      for (const fu of bundle.followUps) this.state.followUps.set(fu.id, fu);
      this.state.activities.push(...bundle.activities);
    }
  }

  /** Test-only escape hatch to reset to a clean seeded state. */
  reset() {
    this.state = {
      leads: new Map(),
      analyses: new Map(),
      drafts: new Map(),
      followUps: new Map(),
      activities: [],
    };
    this.seed();
  }

  private logActivity(leadId: string, type: Activity["type"], actor: Activity["actor"], message: string) {
    const activity: Activity = {
      id: randomUUID(),
      leadId,
      type,
      actor,
      message,
      createdAt: new Date().toISOString(),
    };
    this.state.activities.push(activity);
    return activity;
  }

  private followUpsForLead(leadId: string): FollowUp[] {
    return [...this.state.followUps.values()].filter((f) => f.leadId === leadId);
  }

  private activitiesForLead(leadId: string): Activity[] {
    return this.state.activities
      .filter((a) => a.leadId === leadId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  private toLeadWithRelations(lead: Lead): LeadWithRelations {
    return composeLeadWithRelations(
      lead,
      this.state.analyses.get(lead.id) ?? null,
      this.state.drafts.get(lead.id) ?? null,
      this.followUpsForLead(lead.id),
      this.activitiesForLead(lead.id),
    );
  }

  private requireLead(leadId: string): Lead | null {
    return this.state.leads.get(leadId) ?? null;
  }

  async listLeads(filters: LeadFilters = {}): Promise<LeadWithRelations[]> {
    let leads = [...this.state.leads.values()].map((l) => this.toLeadWithRelations(l));

    if (filters.search) {
      const q = filters.search.toLowerCase();
      leads = leads.filter(
        (l) =>
          l.fullName.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q) ||
          (l.company ?? "").toLowerCase().includes(q) ||
          l.message.toLowerCase().includes(q),
      );
    }
    if (filters.status) {
      leads = leads.filter((l) => l.effectiveStatus === filters.status);
    }
    if (filters.service) {
      leads = leads.filter((l) => l.serviceRequested === filters.service);
    }
    if (filters.urgency) {
      leads = leads.filter((l) => l.analysis?.urgency === filters.urgency);
    }

    const sort = filters.sort ?? "newest";
    leads.sort((a, b) => {
      if (sort === "oldest") return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sort === "urgency") {
        const diff = urgencyRank(b.analysis?.urgency) - urgencyRank(a.analysis?.urgency);
        return diff !== 0 ? diff : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sort === "follow_up_date") {
        const aDue = a.followUps.find((f) => f.status === "pending")?.dueAt;
        const bDue = b.followUps.find((f) => f.status === "pending")?.dueAt;
        if (aDue && bDue) return new Date(aDue).getTime() - new Date(bDue).getTime();
        if (aDue) return -1;
        if (bDue) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return leads;
  }

  async getLead(id: string): Promise<LeadWithRelations | null> {
    const lead = this.requireLead(id);
    return lead ? this.toLeadWithRelations(lead) : null;
  }

  async createInquiry(input: InquiryInput): Promise<LeadWithRelations> {
    const now = new Date().toISOString();
    const lead: Lead = {
      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
      status: "new",
      fullName: input.fullName,
      email: input.email,
      company: input.company || null,
      phone: input.phone || null,
      serviceRequested: input.serviceRequested,
      budgetRange: input.budgetRange,
      timeline: input.timeline,
      message: input.message,
      consentGiven: input.consent,
    };
    this.state.leads.set(lead.id, lead);
    this.logActivity(lead.id, "inquiry_received", "system", "Inquiry received from the public form.");
    return this.toLeadWithRelations(lead);
  }

  async runAnalysis(leadId: string): Promise<ActionResult<LeadWithRelations>> {
    const lead = this.requireLead(leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");

    const guard = canAnalyze(lead);
    if (!guard.ok) return guard;

    this.logActivity(leadId, "analysis_started", "system", "AI analysis started.");

    const outcome = await analyzeInquiry({
      fullName: lead.fullName,
      email: lead.email,
      company: lead.company,
      phone: lead.phone,
      serviceRequested: lead.serviceRequested,
      budgetRange: lead.budgetRange,
      timeline: lead.timeline,
      message: lead.message,
    });

    this.state.analyses.set(leadId, outcome.analysis);

    if (outcome.usedFallback) {
      this.logActivity(
        leadId,
        "analysis_failed",
        "system",
        `AI analysis via ${outcome.providerName} failed (${outcome.errorMessage ?? "unknown error"}). A safe fallback summary was used instead - please review manually.`,
      );
    } else {
      this.logActivity(
        leadId,
        "analysis_completed",
        "system",
        `AI analysis completed using ${outcome.providerName}. Lead quality: ${outcome.analysis.leadQuality}.`,
      );
    }

    const now = new Date().toISOString();
    lead.status = "analyzed";
    lead.updatedAt = now;

    const draft: ResponseDraft = {
      id: randomUUID(),
      leadId,
      content: outcome.analysis.responseDraft,
      createdAt: now,
      updatedAt: now,
      approvedAt: null,
      sentAt: null,
      simulated: false,
    };
    this.state.drafts.set(leadId, draft);
    this.logActivity(leadId, "draft_created", "system", "Personalized response draft created.");

    lead.status = "awaiting_approval";
    lead.updatedAt = new Date().toISOString();

    return ok(this.toLeadWithRelations(lead));
  }

  async updateDraft(leadId: string, content: string): Promise<ActionResult<LeadWithRelations>> {
    const lead = this.requireLead(leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");
    const draft = this.state.drafts.get(leadId) ?? null;

    const guard = canEditDraft(lead, draft);
    if (!guard.ok) return guard;

    const wasApproved = Boolean(draft!.approvedAt);
    draft!.content = content;
    draft!.updatedAt = new Date().toISOString();
    if (wasApproved) {
      draft!.approvedAt = null;
      if (lead.status === "response_approved") lead.status = "awaiting_approval";
    }
    lead.updatedAt = new Date().toISOString();

    this.logActivity(
      leadId,
      "draft_edited",
      "user",
      wasApproved
        ? "Draft edited by the business owner after approval; approval was reset and must be re-approved before sending."
        : "Draft edited by the business owner.",
    );

    return ok(this.toLeadWithRelations(lead));
  }

  async approveDraft(leadId: string): Promise<ActionResult<LeadWithRelations>> {
    const lead = this.requireLead(leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");
    const draft = this.state.drafts.get(leadId) ?? null;

    const guard = canApprove(lead, draft);
    if (!guard.ok) return guard;

    const now = new Date().toISOString();
    draft!.approvedAt = now;
    draft!.updatedAt = now;
    lead.status = "response_approved";
    lead.updatedAt = now;

    this.logActivity(leadId, "draft_approved", "user", "Draft approved by the business owner.");

    return ok(this.toLeadWithRelations(lead));
  }

  async sendDraft(leadId: string): Promise<ActionResult<LeadWithRelations>> {
    const lead = this.requireLead(leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");
    const draft = this.state.drafts.get(leadId) ?? null;

    const guard = canSend(lead, draft);
    if (!guard.ok) return guard;

    try {
      const result = await sendApprovedResponse({
        to: lead.email,
        subject: `Re: your inquiry about ${lead.serviceRequested}`,
        body: draft!.content,
      });

      const now = new Date().toISOString();
      draft!.sentAt = now;
      draft!.simulated = result.simulated;
      draft!.updatedAt = now;
      lead.status = "response_sent";
      lead.updatedAt = now;

      this.logActivity(
        leadId,
        result.simulated ? "email_sent_simulated" : "email_sent",
        "user",
        result.simulated
          ? "Response sent to the customer (simulated - no email provider configured)."
          : "Response sent to the customer.",
      );

      return ok(this.toLeadWithRelations(lead));
    } catch (error) {
      const message = error instanceof EmailProviderError ? error.message : "Unknown email delivery error.";
      return err("INVALID_STATE", `Failed to send email: ${message}`);
    }
  }

  async scheduleFollowUp(
    leadId: string,
    dueAt: string,
    note: string,
  ): Promise<ActionResult<LeadWithRelations>> {
    const lead = this.requireLead(leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");

    const guard = canScheduleFollowUp(lead);
    if (!guard.ok) return guard;

    const now = new Date().toISOString();
    const followUp: FollowUp = {
      id: randomUUID(),
      leadId,
      dueAt: new Date(dueAt).toISOString(),
      note,
      status: "pending",
      createdAt: now,
      completedAt: null,
    };
    this.state.followUps.set(followUp.id, followUp);
    lead.updatedAt = now;

    this.logActivity(
      leadId,
      "follow_up_scheduled",
      "user",
      `Follow-up scheduled for ${new Date(followUp.dueAt).toLocaleDateString()}.`,
    );

    return ok(this.toLeadWithRelations(lead));
  }

  async completeFollowUp(followUpId: string): Promise<ActionResult<LeadWithRelations>> {
    const followUp = this.state.followUps.get(followUpId);
    if (!followUp) return err("NOT_FOUND", "Follow-up not found.");

    const guard = canModifyFollowUp(followUp);
    if (!guard.ok) return guard;

    followUp.status = "completed";
    followUp.completedAt = new Date().toISOString();

    const lead = this.requireLead(followUp.leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");
    lead.updatedAt = new Date().toISOString();

    this.logActivity(followUp.leadId, "follow_up_completed", "user", "Follow-up marked complete.");

    return ok(this.toLeadWithRelations(lead));
  }

  async rescheduleFollowUp(followUpId: string, dueAt: string): Promise<ActionResult<LeadWithRelations>> {
    const followUp = this.state.followUps.get(followUpId);
    if (!followUp) return err("NOT_FOUND", "Follow-up not found.");

    const guard = canModifyFollowUp(followUp);
    if (!guard.ok) return guard;

    followUp.dueAt = new Date(dueAt).toISOString();

    const lead = this.requireLead(followUp.leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");
    lead.updatedAt = new Date().toISOString();

    this.logActivity(
      followUp.leadId,
      "follow_up_scheduled",
      "user",
      `Follow-up rescheduled to ${new Date(followUp.dueAt).toLocaleDateString()}.`,
    );

    return ok(this.toLeadWithRelations(lead));
  }

  async applyStatusAction(
    leadId: string,
    action: "qualify" | "close" | "archive",
  ): Promise<ActionResult<LeadWithRelations>> {
    const lead = this.requireLead(leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");

    const guard = canApplyStatusAction(lead, action);
    if (!guard.ok) return guard;

    lead.status = guard.data;
    lead.updatedAt = new Date().toISOString();

    const messages = {
      qualify: "Lead marked as qualified.",
      close: "Lead closed.",
      archive: "Lead archived.",
    } as const;
    this.logActivity(leadId, "status_changed", "user", messages[action]);

    return ok(this.toLeadWithRelations(lead));
  }

  async listFollowUps(): Promise<FollowUpWithLead[]> {
    return [...this.state.followUps.values()]
      .map((followUp) => ({ followUp, lead: this.requireLead(followUp.leadId)! }))
      .filter((f) => f.lead)
      .sort((a, b) => new Date(a.followUp.dueAt).getTime() - new Date(b.followUp.dueAt).getTime());
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const all = await this.listLeads();
    const now = Date.now();
    return {
      totalLeads: all.length,
      newLeads: all.filter((l) => l.status === "new").length,
      awaitingApproval: all.filter((l) => l.effectiveStatus === "awaiting_approval").length,
      followUpsDue: [...this.state.followUps.values()].filter(
        (f) => f.status === "pending" && new Date(f.dueAt).getTime() <= now,
      ).length,
      recentLeads: all.slice(0, 5),
    };
  }
}

declare global {
  var __leadflowDemoStore: DemoLeadRepository | undefined;
}

export function getDemoStore(): DemoLeadRepository {
  if (!globalThis.__leadflowDemoStore) {
    globalThis.__leadflowDemoStore = new DemoLeadRepository();
  }
  return globalThis.__leadflowDemoStore;
}
