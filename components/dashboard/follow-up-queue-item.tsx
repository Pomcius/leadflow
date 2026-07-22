"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { formatDateTime } from "@/lib/utils";
import { useLeadAction } from "@/components/lead/use-lead-action";
import type { FollowUpWithLead } from "@/lib/store";

function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function FollowUpQueueItem({ followUp, lead }: FollowUpWithLead) {
  const { run, pendingAction, error } = useLeadAction();
  const [rescheduling, setRescheduling] = useState(false);
  const [value, setValue] = useState(() => toDatetimeLocalValue(followUp.dueAt));

  async function complete() {
    await run("complete", () =>
      fetch(`/api/follow-ups/${followUp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete" }),
      }),
    );
  }

  async function reschedule() {
    const result = await run("reschedule", () =>
      fetch(`/api/follow-ups/${followUp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reschedule", dueAt: new Date(value).toISOString() }),
      }),
    );
    if (result) setRescheduling(false);
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        {error && <Banner tone="danger">{error}</Banner>}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <Link
              href={`/dashboard/leads/${lead.id}`}
              className="text-foreground font-medium hover:underline"
            >
              {lead.fullName}
            </Link>
            <p className="text-foreground-muted text-sm">{lead.company || lead.serviceRequested}</p>
          </div>
          <p className="text-sm font-medium">{formatDateTime(followUp.dueAt)}</p>
        </div>
        {followUp.note && <p className="text-foreground-muted text-sm">{followUp.note}</p>}

        {followUp.status === "pending" && (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" disabled={pendingAction !== null} onClick={complete}>
              <CheckCircle2 className="size-4" aria-hidden />
              Mark complete
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={pendingAction !== null}
              onClick={() => setRescheduling((v) => !v)}
            >
              <RefreshCw className="size-4" aria-hidden />
              Reschedule
            </Button>
          </div>
        )}
        {rescheduling && (
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="datetime-local"
              aria-label="New follow-up date and time"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="w-auto"
            />
            <Button size="sm" onClick={reschedule} disabled={pendingAction !== null}>
              Confirm
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
