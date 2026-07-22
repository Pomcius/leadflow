import { Badge } from "@/components/ui/badge";
import { LEAD_STATUS_LABELS } from "@/lib/constants";
import type { LeadStatus, AIAnalysisResult } from "@/lib/schemas";

const STATUS_TONE: Record<LeadStatus, "neutral" | "info" | "warning" | "success" | "danger" | "accent"> = {
  new: "info",
  analyzed: "info",
  awaiting_approval: "warning",
  response_approved: "accent",
  response_sent: "success",
  follow_up_due: "danger",
  qualified: "success",
  closed: "neutral",
  archived: "neutral",
};

export function StatusBadge({ status, className }: { status: LeadStatus; className?: string }) {
  return (
    <Badge tone={STATUS_TONE[status]} className={className}>
      {LEAD_STATUS_LABELS[status]}
    </Badge>
  );
}

const URGENCY_TONE: Record<AIAnalysisResult["urgency"], "neutral" | "warning" | "danger"> = {
  low: "neutral",
  medium: "warning",
  high: "danger",
};

export function UrgencyBadge({
  urgency,
  className,
}: {
  urgency: AIAnalysisResult["urgency"];
  className?: string;
}) {
  return (
    <Badge tone={URGENCY_TONE[urgency]} className={className}>
      {urgency === "high" ? "High urgency" : urgency === "medium" ? "Medium urgency" : "Low urgency"}
    </Badge>
  );
}

const QUALITY_TONE: Record<AIAnalysisResult["leadQuality"], "neutral" | "warning" | "success"> = {
  low: "neutral",
  medium: "warning",
  high: "success",
};

export function QualityBadge({
  quality,
  className,
}: {
  quality: AIAnalysisResult["leadQuality"];
  className?: string;
}) {
  return (
    <Badge tone={QUALITY_TONE[quality]} className={className}>
      {quality[0]!.toUpperCase() + quality.slice(1)} quality
    </Badge>
  );
}
