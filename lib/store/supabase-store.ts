import type { SupabaseClient } from "@supabase/supabase-js";
import type { Activity, FollowUp, InquiryInput, Lead, LeadWithRelations, ResponseDraft } from "@/lib/schemas";
import { analyzeInquiry } from "@/lib/ai/analyze";
import { sendApprovedResponse, EmailProviderError } from "@/lib/email";
import { getSupabaseAdminClient } from "@/lib/store/supabase-client";
import {
  analysisToRow,
  leadToRow,
  rowToActivity,
  rowToAnalysis,
  rowToDraft,
  rowToFollowUp,
  rowToLead,
} from "@/lib/store/supabase-mappers";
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

function urgencyRank(urgency: string | undefined): number {
  if (urgency === "high") return 3;
  if (urgency === "medium") return 2;
  if (urgency === "low") return 1;
  return 0;
}

/**
 * Production repository backed by Supabase Postgres. Implements the same
 * LeadRepository contract as the in-memory demo store, sharing the same
 * business-rule guards from lib/workflow so the two never disagree about
 * what actions are allowed.
 *
 * This uses the service_role key (see lib/store/supabase-client.ts) and
 * must only ever run on the server.
 */
export class SupabaseLeadRepository implements LeadRepository {
  private client: SupabaseClient;

  constructor(client: SupabaseClient = getSupabaseAdminClient()) {
    this.client = client;
  }

  private async fetchRelations(leadId: string) {
    const [analysisRes, draftRes, followUpsRes, activitiesRes] = await Promise.all([
      this.client.from("ai_analyses").select("*").eq("lead_id", leadId).maybeSingle(),
      this.client.from("response_drafts").select("*").eq("lead_id", leadId).maybeSingle(),
      this.client.from("follow_ups").select("*").eq("lead_id", leadId),
      this.client.from("activities").select("*").eq("lead_id", leadId),
    ]);
    return {
      analysis: analysisRes.data ? rowToAnalysis(analysisRes.data) : null,
      draft: draftRes.data ? rowToDraft(draftRes.data) : null,
      followUps: (followUpsRes.data ?? []).map(rowToFollowUp),
      activities: (activitiesRes.data ?? []).map(rowToActivity),
    };
  }

  private async assemble(lead: Lead): Promise<LeadWithRelations> {
    const { analysis, draft, followUps, activities } = await this.fetchRelations(lead.id);
    return composeLeadWithRelations(lead, analysis, draft, followUps, activities);
  }

  private async logActivity(
    leadId: string,
    type: Activity["type"],
    actor: Activity["actor"],
    message: string,
  ) {
    await this.client.from("activities").insert({ lead_id: leadId, type, actor, message });
  }

  private async getLeadRow(leadId: string): Promise<Lead | null> {
    const { data, error } = await this.client.from("leads").select("*").eq("id", leadId).maybeSingle();
    if (error || !data) return null;
    return rowToLead(data);
  }

  async listLeads(filters: LeadFilters = {}): Promise<LeadWithRelations[]> {
    let query = this.client.from("leads").select("*");

    if (filters.search) {
      const q = filters.search.replace(/[%_]/g, "");
      query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,company.ilike.%${q}%,message.ilike.%${q}%`);
    }
    if (filters.service) {
      query = query.eq("service_requested", filters.service);
    }

    const { data, error } = await query;
    if (error || !data) return [];

    let leads = await Promise.all(data.map((row) => this.assemble(rowToLead(row))));

    if (filters.status) leads = leads.filter((l) => l.effectiveStatus === filters.status);
    if (filters.urgency) leads = leads.filter((l) => l.analysis?.urgency === filters.urgency);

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
    const lead = await this.getLeadRow(id);
    return lead ? this.assemble(lead) : null;
  }

  async createInquiry(input: InquiryInput): Promise<LeadWithRelations> {
    const { data, error } = await this.client
      .from("leads")
      .insert(
        leadToRow({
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
        }),
      )
      .select("*")
      .single();

    if (error || !data) throw new Error(`Failed to create lead: ${error?.message ?? "unknown error"}`);
    const lead = rowToLead(data);
    await this.logActivity(lead.id, "inquiry_received", "system", "Inquiry received from the public form.");
    return this.assemble(lead);
  }

  async runAnalysis(leadId: string): Promise<ActionResult<LeadWithRelations>> {
    const lead = await this.getLeadRow(leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");

    const guard = canAnalyze(lead);
    if (!guard.ok) return guard;

    await this.logActivity(leadId, "analysis_started", "system", "AI analysis started.");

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

    await this.client
      .from("ai_analyses")
      .upsert(analysisToRow(leadId, outcome.analysis), { onConflict: "lead_id" });

    if (outcome.usedFallback) {
      await this.logActivity(
        leadId,
        "analysis_failed",
        "system",
        `AI analysis via ${outcome.providerName} failed (${outcome.errorMessage ?? "unknown error"}). A safe fallback summary was used instead - please review manually.`,
      );
    } else {
      await this.logActivity(
        leadId,
        "analysis_completed",
        "system",
        `AI analysis completed using ${outcome.providerName}. Lead quality: ${outcome.analysis.leadQuality}.`,
      );
    }

    await this.client.from("leads").update({ status: "analyzed" }).eq("id", leadId);

    await this.client.from("response_drafts").upsert(
      {
        lead_id: leadId,
        content: outcome.analysis.responseDraft,
        approved_at: null,
        sent_at: null,
        simulated: false,
      },
      { onConflict: "lead_id" },
    );
    await this.logActivity(leadId, "draft_created", "system", "Personalized response draft created.");

    const { data: updated } = await this.client
      .from("leads")
      .update({ status: "awaiting_approval" })
      .eq("id", leadId)
      .select("*")
      .single();

    return ok(await this.assemble(rowToLead(updated)));
  }

  private async getDraftRow(leadId: string): Promise<ResponseDraft | null> {
    const { data } = await this.client
      .from("response_drafts")
      .select("*")
      .eq("lead_id", leadId)
      .maybeSingle();
    return data ? rowToDraft(data) : null;
  }

  async updateDraft(leadId: string, content: string): Promise<ActionResult<LeadWithRelations>> {
    const lead = await this.getLeadRow(leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");
    const draft = await this.getDraftRow(leadId);

    const guard = canEditDraft(lead, draft);
    if (!guard.ok) return guard;

    const wasApproved = Boolean(draft!.approvedAt);
    await this.client
      .from("response_drafts")
      .update({ content, approved_at: wasApproved ? null : draft!.approvedAt })
      .eq("lead_id", leadId);

    if (wasApproved && lead.status === "response_approved") {
      await this.client.from("leads").update({ status: "awaiting_approval" }).eq("id", leadId);
    }

    await this.logActivity(
      leadId,
      "draft_edited",
      "user",
      wasApproved
        ? "Draft edited by the business owner after approval; approval was reset and must be re-approved before sending."
        : "Draft edited by the business owner.",
    );

    const refreshed = await this.getLeadRow(leadId);
    return ok(await this.assemble(refreshed!));
  }

  async approveDraft(leadId: string): Promise<ActionResult<LeadWithRelations>> {
    const lead = await this.getLeadRow(leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");
    const draft = await this.getDraftRow(leadId);

    const guard = canApprove(lead, draft);
    if (!guard.ok) return guard;

    await this.client
      .from("response_drafts")
      .update({ approved_at: new Date().toISOString() })
      .eq("lead_id", leadId);
    await this.client.from("leads").update({ status: "response_approved" }).eq("id", leadId);
    await this.logActivity(leadId, "draft_approved", "user", "Draft approved by the business owner.");

    const refreshed = await this.getLeadRow(leadId);
    return ok(await this.assemble(refreshed!));
  }

  async sendDraft(leadId: string): Promise<ActionResult<LeadWithRelations>> {
    const lead = await this.getLeadRow(leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");
    const draft = await this.getDraftRow(leadId);

    const guard = canSend(lead, draft);
    if (!guard.ok) return guard;

    try {
      const result = await sendApprovedResponse({
        to: lead.email,
        subject: `Re: your inquiry about ${lead.serviceRequested}`,
        body: draft!.content,
      });

      await this.client
        .from("response_drafts")
        .update({ sent_at: new Date().toISOString(), simulated: result.simulated })
        .eq("lead_id", leadId);
      await this.client.from("leads").update({ status: "response_sent" }).eq("id", leadId);
      await this.logActivity(
        leadId,
        result.simulated ? "email_sent_simulated" : "email_sent",
        "user",
        result.simulated
          ? "Response sent to the customer (simulated - no email provider configured)."
          : "Response sent to the customer.",
      );

      const refreshed = await this.getLeadRow(leadId);
      return ok(await this.assemble(refreshed!));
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
    const lead = await this.getLeadRow(leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");

    const guard = canScheduleFollowUp(lead);
    if (!guard.ok) return guard;

    const isoDueAt = new Date(dueAt).toISOString();
    await this.client
      .from("follow_ups")
      .insert({ lead_id: leadId, due_at: isoDueAt, note, status: "pending" });
    await this.logActivity(
      leadId,
      "follow_up_scheduled",
      "user",
      `Follow-up scheduled for ${new Date(isoDueAt).toLocaleDateString()}.`,
    );

    return ok(await this.assemble(lead));
  }

  private async getFollowUpRow(followUpId: string): Promise<FollowUp | null> {
    const { data } = await this.client.from("follow_ups").select("*").eq("id", followUpId).maybeSingle();
    return data ? rowToFollowUp(data) : null;
  }

  async completeFollowUp(followUpId: string): Promise<ActionResult<LeadWithRelations>> {
    const followUp = await this.getFollowUpRow(followUpId);
    if (!followUp) return err("NOT_FOUND", "Follow-up not found.");

    const guard = canModifyFollowUp(followUp);
    if (!guard.ok) return guard;

    await this.client
      .from("follow_ups")
      .update({ status: "completed", completed_at: new Date().toISOString() })
      .eq("id", followUpId);
    await this.logActivity(followUp.leadId, "follow_up_completed", "user", "Follow-up marked complete.");

    const lead = await this.getLeadRow(followUp.leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");
    return ok(await this.assemble(lead));
  }

  async rescheduleFollowUp(followUpId: string, dueAt: string): Promise<ActionResult<LeadWithRelations>> {
    const followUp = await this.getFollowUpRow(followUpId);
    if (!followUp) return err("NOT_FOUND", "Follow-up not found.");

    const guard = canModifyFollowUp(followUp);
    if (!guard.ok) return guard;

    const isoDueAt = new Date(dueAt).toISOString();
    await this.client.from("follow_ups").update({ due_at: isoDueAt }).eq("id", followUpId);
    await this.logActivity(
      followUp.leadId,
      "follow_up_scheduled",
      "user",
      `Follow-up rescheduled to ${new Date(isoDueAt).toLocaleDateString()}.`,
    );

    const lead = await this.getLeadRow(followUp.leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");
    return ok(await this.assemble(lead));
  }

  async applyStatusAction(
    leadId: string,
    action: "qualify" | "close" | "archive",
  ): Promise<ActionResult<LeadWithRelations>> {
    const lead = await this.getLeadRow(leadId);
    if (!lead) return err("NOT_FOUND", "Lead not found.");

    const guard = canApplyStatusAction(lead, action);
    if (!guard.ok) return guard;

    await this.client.from("leads").update({ status: guard.data }).eq("id", leadId);
    const messages = {
      qualify: "Lead marked as qualified.",
      close: "Lead closed.",
      archive: "Lead archived.",
    } as const;
    await this.logActivity(leadId, "status_changed", "user", messages[action]);

    const refreshed = await this.getLeadRow(leadId);
    return ok(await this.assemble(refreshed!));
  }

  async listFollowUps(): Promise<FollowUpWithLead[]> {
    const { data, error } = await this.client
      .from("follow_ups")
      .select("*, leads(*)")
      .order("due_at", { ascending: true });
    if (error || !data) return [];
    return data
      .filter((row: any) => row.leads) // eslint-disable-line @typescript-eslint/no-explicit-any
      .map((row: any) => ({ followUp: rowToFollowUp(row), lead: rowToLead(row.leads) })); // eslint-disable-line @typescript-eslint/no-explicit-any
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const all = await this.listLeads();
    const now = Date.now();
    const { data: pendingFollowUps } = await this.client
      .from("follow_ups")
      .select("due_at")
      .eq("status", "pending");

    return {
      totalLeads: all.length,
      newLeads: all.filter((l) => l.status === "new").length,
      awaitingApproval: all.filter((l) => l.effectiveStatus === "awaiting_approval").length,
      followUpsDue: (pendingFollowUps ?? []).filter((f) => new Date(f.due_at).getTime() <= now).length,
      recentLeads: all.slice(0, 5),
    };
  }
}
