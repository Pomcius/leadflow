"use client";

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { useLeadAction } from "@/components/lead/use-lead-action";

export function RetryAnalysisButton({
  leadId,
  label = "Run AI analysis",
}: {
  leadId: string;
  label?: string;
}) {
  const { run, pendingAction, error } = useLeadAction();

  return (
    <div className="flex flex-col gap-2">
      {error && <Banner tone="danger">{error}</Banner>}
      <Button
        size="sm"
        disabled={pendingAction !== null}
        onClick={() => run("analyze", () => fetch(`/api/leads/${leadId}/analyze`, { method: "POST" }))}
      >
        <Sparkles className="size-4" aria-hidden />
        {pendingAction === "analyze" ? "Analyzing..." : label}
      </Button>
    </div>
  );
}
