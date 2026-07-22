import type { Activity, AIAnalysisResult, FollowUp, Lead, ResponseDraft } from "@/lib/schemas";

// snake_case <-> camelCase mapping between Postgres rows and domain types.
// Kept isolated here so the repository implementation reads like plain
// business logic rather than being full of row.field_name noise.

/* eslint-disable @typescript-eslint/no-explicit-any */

export function rowToLead(row: any): Lead {
  return {
    id: row.id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    status: row.status,
    fullName: row.full_name,
    email: row.email,
    company: row.company ?? null,
    phone: row.phone ?? null,
    serviceRequested: row.service_requested,
    budgetRange: row.budget_range,
    timeline: row.timeline,
    message: row.message,
    consentGiven: row.consent_given,
  };
}

export function leadToRow(lead: Partial<Lead> & { id?: string }) {
  const row: Record<string, unknown> = {};
  if (lead.id !== undefined) row.id = lead.id;
  if (lead.status !== undefined) row.status = lead.status;
  if (lead.fullName !== undefined) row.full_name = lead.fullName;
  if (lead.email !== undefined) row.email = lead.email;
  if (lead.company !== undefined) row.company = lead.company;
  if (lead.phone !== undefined) row.phone = lead.phone;
  if (lead.serviceRequested !== undefined) row.service_requested = lead.serviceRequested;
  if (lead.budgetRange !== undefined) row.budget_range = lead.budgetRange;
  if (lead.timeline !== undefined) row.timeline = lead.timeline;
  if (lead.message !== undefined) row.message = lead.message;
  if (lead.consentGiven !== undefined) row.consent_given = lead.consentGiven;
  return row;
}

export function rowToAnalysis(row: any): AIAnalysisResult {
  return {
    summary: row.summary,
    requestedService: row.requested_service,
    urgency: row.urgency,
    budgetCategory: row.budget_category,
    timeline: row.timeline,
    timelineCategory: row.timeline_category,
    leadQuality: row.lead_quality,
    leadQualityReason: row.lead_quality_reason,
    extractedDetails: row.extracted_details ?? [],
    missingInformation: row.missing_information ?? [],
    recommendedNextAction: row.recommended_next_action,
    suggestedFollowUpQuestions: row.suggested_follow_up_questions ?? [],
    riskFlags: row.risk_flags ?? [],
    responseDraft: row.response_draft,
    isFallback: row.is_fallback ?? false,
  };
}

export function analysisToRow(leadId: string, analysis: AIAnalysisResult) {
  return {
    lead_id: leadId,
    summary: analysis.summary,
    requested_service: analysis.requestedService,
    urgency: analysis.urgency,
    budget_category: analysis.budgetCategory,
    timeline: analysis.timeline,
    timeline_category: analysis.timelineCategory,
    lead_quality: analysis.leadQuality,
    lead_quality_reason: analysis.leadQualityReason,
    extracted_details: analysis.extractedDetails,
    missing_information: analysis.missingInformation,
    recommended_next_action: analysis.recommendedNextAction,
    suggested_follow_up_questions: analysis.suggestedFollowUpQuestions,
    risk_flags: analysis.riskFlags,
    response_draft: analysis.responseDraft,
    is_fallback: analysis.isFallback,
  };
}

export function rowToDraft(row: any): ResponseDraft {
  return {
    id: row.id,
    leadId: row.lead_id,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    approvedAt: row.approved_at ?? null,
    sentAt: row.sent_at ?? null,
    simulated: row.simulated ?? false,
  };
}

export function rowToFollowUp(row: any): FollowUp {
  return {
    id: row.id,
    leadId: row.lead_id,
    dueAt: row.due_at,
    note: row.note ?? "",
    status: row.status,
    createdAt: row.created_at,
    completedAt: row.completed_at ?? null,
  };
}

export function rowToActivity(row: any): Activity {
  return {
    id: row.id,
    leadId: row.lead_id,
    type: row.type,
    actor: row.actor,
    message: row.message,
    createdAt: row.created_at,
    metadata: row.metadata ?? undefined,
  };
}

/* eslint-enable @typescript-eslint/no-explicit-any */
