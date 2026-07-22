import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnalysisPanel } from "@/components/lead/analysis-panel";
import { DraftPanel } from "@/components/lead/draft-panel";
import { FollowUpPanel } from "@/components/lead/follow-up-panel";
import { StatusActions } from "@/components/lead/status-actions";
import { ActivityTimeline } from "@/components/lead/activity-timeline";
import { RetryAnalysisButton } from "@/components/lead/retry-analysis-button";
import { config } from "@/lib/config";
import { getStore } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lead = await getStore().getLead(id);
  if (!lead) notFound();

  const isTerminal = lead.status === "closed" || lead.status === "archived";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/dashboard/leads"
          className="text-foreground-muted hover:text-foreground inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden /> Back to leads
        </Link>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{lead.fullName}</h1>
            <p className="text-foreground-muted text-sm">
              {lead.company ? `${lead.company} · ` : ""}
              {lead.serviceRequested} · Received {formatDateTime(lead.createdAt)}
            </p>
          </div>
          <StatusBadge status={lead.effectiveStatus} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Original inquiry</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-foreground text-sm whitespace-pre-wrap">{lead.message}</p>
            </CardContent>
          </Card>

          {lead.analysis ? (
            <AnalysisPanel analysis={lead.analysis} />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>AI analysis</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <p className="text-foreground-muted text-sm">This lead hasn&apos;t been analyzed yet.</p>
                <RetryAnalysisButton leadId={lead.id} />
              </CardContent>
            </Card>
          )}

          {lead.draft && (
            <DraftPanel
              key={lead.draft.updatedAt}
              leadId={lead.id}
              leadStatus={lead.status}
              draft={lead.draft}
              emailConfigured={config.isResendConfigured}
            />
          )}

          <FollowUpPanel leadId={lead.id} followUps={lead.followUps} disabled={isTerminal} />
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Contact</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm">
              <a
                href={`mailto:${lead.email}`}
                className="text-accent flex items-center gap-2 hover:underline"
              >
                <Mail className="size-4" aria-hidden /> {lead.email}
              </a>
              {lead.phone && (
                <a href={`tel:${lead.phone}`} className="text-accent flex items-center gap-2 hover:underline">
                  <Phone className="size-4" aria-hidden /> {lead.phone}
                </a>
              )}
              <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <dt className="text-foreground-muted">Budget</dt>
                  <dd className="font-medium">{lead.budgetRange}</dd>
                </div>
                <div>
                  <dt className="text-foreground-muted">Timeline</dt>
                  <dd className="font-medium">{lead.timeline}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Lead actions</CardTitle>
            </CardHeader>
            <CardContent>
              <StatusActions leadId={lead.id} status={lead.status} />
            </CardContent>
          </Card>
        </div>
      </div>

      <ActivityTimeline activities={lead.activities} />
    </div>
  );
}
