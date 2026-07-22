import Link from "next/link";
import { CalendarClock, Inbox, ListChecks, Users } from "lucide-react";
import { StatTile } from "@/components/dashboard/stat-tile";
import { LeadSummaryCard } from "@/components/lead/lead-summary-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { config } from "@/lib/config";
import { getStore } from "@/lib/store";
import { LEAD_STATUS_LABELS, LEAD_STATUSES } from "@/lib/constants";

export const metadata = { title: "Overview - LeadFlow dashboard" };
// This reads live (in-memory or Supabase) lead data on every request, so it
// must never be statically prerendered at build time.
export const dynamic = "force-dynamic";

export default async function DashboardOverviewPage() {
  const store = getStore();
  const [stats, allLeads] = await Promise.all([store.getDashboardStats(), store.listLeads()]);

  const statusCounts = Object.fromEntries(LEAD_STATUSES.map((status) => [status, 0])) as Record<
    string,
    number
  >;
  for (const lead of allLeads) statusCounts[lead.effectiveStatus] += 1;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight">Overview</h1>
          {config.isFullDemoMode && <Badge tone="info">Demonstration data</Badge>}
        </div>
        <p className="text-foreground-muted mt-1 text-sm">
          {config.isFullDemoMode
            ? "These figures describe the seeded demo dataset, not real business performance."
            : "Live figures from your connected data."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Total leads" value={stats.totalLeads} icon={Users} />
        <StatTile label="New leads" value={stats.newLeads} icon={Inbox} />
        <StatTile label="Awaiting approval" value={stats.awaitingApproval} icon={ListChecks} />
        <StatTile label="Follow-ups due" value={stats.followUpsDue} icon={CalendarClock} />
      </div>

      <section>
        <h2 className="text-foreground-muted text-sm font-semibold tracking-wide uppercase">
          Workflow status
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {LEAD_STATUSES.map((status) => (
            <Link
              key={status}
              href={`/dashboard/leads?status=${status}`}
              className="border-border bg-surface hover:border-border-strong rounded-md border px-3 py-2 transition-colors"
            >
              <p className="text-foreground-muted text-xs">{LEAD_STATUS_LABELS[status]}</p>
              <p className="text-lg font-semibold tabular-nums">{statusCounts[status]}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-foreground-muted text-sm font-semibold tracking-wide uppercase">
            Recently received
          </h2>
          <Link href="/dashboard/leads" className="text-accent text-sm font-medium hover:underline">
            View all leads
          </Link>
        </div>
        <div className="mt-3">
          {stats.recentLeads.length === 0 ? (
            <EmptyState
              title="No leads yet"
              description="Submit a test inquiry from the public form to see the workflow in action."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {stats.recentLeads.map((lead) => (
                <LeadSummaryCard key={lead.id} lead={lead} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
