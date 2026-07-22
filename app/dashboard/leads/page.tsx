import { Users } from "lucide-react";
import { LeadFilters } from "@/components/lead/lead-filters";
import { LeadTable } from "@/components/lead/lead-table";
import { LeadSummaryCard } from "@/components/lead/lead-summary-card";
import { EmptyState } from "@/components/ui/empty-state";
import { getStore } from "@/lib/store";
import type { LeadFilters as LeadFiltersType } from "@/lib/store";

export const metadata = { title: "Leads - LeadFlow dashboard" };

interface SearchParams {
  search?: string;
  status?: string;
  service?: string;
  urgency?: string;
  sort?: string;
}

export default async function LeadsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const filters: LeadFiltersType = {
    search: params.search || undefined,
    status: params.status || undefined,
    service: params.service || undefined,
    urgency: params.urgency || undefined,
    sort: (params.sort as LeadFiltersType["sort"]) || "newest",
  };

  const leads = await getStore().listLeads(filters);
  const hasActiveFilters = Boolean(params.search || params.status || params.service || params.urgency);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Leads</h1>
        <p className="text-foreground-muted mt-1 text-sm">
          {leads.length} lead{leads.length === 1 ? "" : "s"}{" "}
          {hasActiveFilters ? "matching your filters" : "total"}
        </p>
      </div>

      <LeadFilters />

      {leads.length === 0 ? (
        <EmptyState
          icon={<Users className="size-8" aria-hidden />}
          title={hasActiveFilters ? "No leads match these filters" : "No leads yet"}
          description={
            hasActiveFilters
              ? "Try adjusting or clearing your search and filters."
              : "Submit a test inquiry from the public form to see leads appear here."
          }
        />
      ) : (
        <>
          <LeadTable leads={leads} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:hidden">
            {leads.map((lead) => (
              <LeadSummaryCard key={lead.id} lead={lead} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
