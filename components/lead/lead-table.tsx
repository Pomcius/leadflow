import Link from "next/link";
import { StatusBadge, UrgencyBadge } from "@/components/status-badge";
import { formatDate } from "@/lib/utils";
import type { LeadWithRelations } from "@/lib/schemas";

export function LeadTable({ leads }: { leads: LeadWithRelations[] }) {
  return (
    <div className="border-border hidden overflow-x-auto rounded-lg border md:block">
      <table className="w-full min-w-[720px] text-left text-sm">
        <caption className="sr-only">Leads list</caption>
        <thead className="bg-surface-muted text-foreground-muted text-xs font-medium uppercase">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              Lead
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Service
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Status
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Urgency
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Received
            </th>
          </tr>
        </thead>
        <tbody className="divide-border divide-y">
          {leads.map((lead) => (
            <tr key={lead.id} className="hover:bg-surface-muted/60">
              <td className="px-4 py-3">
                <Link
                  href={`/dashboard/leads/${lead.id}`}
                  className="text-foreground font-medium hover:underline"
                >
                  {lead.fullName}
                </Link>
                <p className="text-foreground-muted text-xs">{lead.company || lead.email}</p>
              </td>
              <td className="text-foreground-muted px-4 py-3">{lead.serviceRequested}</td>
              <td className="px-4 py-3">
                <StatusBadge status={lead.effectiveStatus} />
              </td>
              <td className="px-4 py-3">
                {lead.analysis ? (
                  <UrgencyBadge urgency={lead.analysis.urgency} />
                ) : (
                  <span className="text-foreground-muted">-</span>
                )}
              </td>
              <td className="text-foreground-muted px-4 py-3">{formatDate(lead.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
