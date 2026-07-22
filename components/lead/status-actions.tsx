"use client";

import { Archive, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { useLeadAction } from "@/components/lead/use-lead-action";
import type { LeadStatus } from "@/lib/schemas";

export function StatusActions({ leadId, status }: { leadId: string; status: LeadStatus }) {
  const { run, pendingAction, error } = useLeadAction();

  async function apply(action: "qualify" | "close" | "archive") {
    await run(action, () =>
      fetch(`/api/leads/${leadId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      }),
    );
  }

  const isClosed = status === "closed";
  const isArchived = status === "archived";

  return (
    <div className="flex flex-col gap-2">
      {error && <Banner tone="danger">{error}</Banner>}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={isClosed || isArchived || status === "qualified" || pendingAction !== null}
          onClick={() => apply("qualify")}
        >
          <CheckCircle2 className="size-4" aria-hidden />
          Mark qualified
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={isClosed || isArchived || pendingAction !== null}
          onClick={() => apply("close")}
        >
          <XCircle className="size-4" aria-hidden />
          Close lead
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={isArchived || pendingAction !== null}
          onClick={() => apply("archive")}
        >
          <Archive className="size-4" aria-hidden />
          Archive
        </Button>
      </div>
    </div>
  );
}
