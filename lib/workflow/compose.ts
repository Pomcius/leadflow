import type {
  Activity,
  AIAnalysisResult,
  FollowUp,
  Lead,
  LeadWithRelations,
  ResponseDraft,
} from "@/lib/schemas";
import { deriveEffectiveStatus } from "@/lib/workflow/rules";

/** Shared by every repository implementation so effective-status and sort order never drift apart. */
export function composeLeadWithRelations(
  lead: Lead,
  analysis: AIAnalysisResult | null,
  draft: ResponseDraft | null,
  followUps: FollowUp[],
  activities: Activity[],
): LeadWithRelations {
  const sortedFollowUps = [...followUps].sort(
    (a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime(),
  );
  const sortedActivities = [...activities].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  return {
    ...lead,
    analysis,
    draft,
    followUps: sortedFollowUps,
    activities: sortedActivities,
    effectiveStatus: deriveEffectiveStatus(lead, sortedFollowUps),
  };
}
