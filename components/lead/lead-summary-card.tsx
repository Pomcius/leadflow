import Link from "next/link";
import { StatusBadge, UrgencyBadge } from "@/components/status-badge";
import { formatRelativeToNow } from "@/lib/utils";
import type { LeadWithRelations } from "@/lib/schemas";

export function LeadSummaryCard({ lead }: { lead: LeadWithRelations }) {
  return (
    <Link
      href={`/dashboard/leads/${lead.id}`}
      className="border-border bg-surface hover:border-border-strong block rounded-lg border p-4 transition-colors"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-foreground truncate font-medium">{lead.fullName}</p>
          <p className="text-foreground-muted truncate text-sm">{lead.company || lead.email}</p>
        </div>
        <StatusBadge status={lead.effectiveStatus} className="shrink-0" />
      </div>
      <div className="text-foreground-muted mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span>{lead.serviceRequested}</span>
        <span aria-hidden>&middot;</span>
        <span>{formatRelativeToNow(lead.createdAt)}</span>
        {lead.analysis && (
          <>
            <span aria-hidden>&middot;</span>
            <UrgencyBadge urgency={lead.analysis.urgency} />
          </>
        )}
      </div>
    </Link>
  );
}
