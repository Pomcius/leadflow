"use client";

import { useState } from "react";
import { CalendarPlus, CheckCircle2, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import { useLeadAction } from "@/components/lead/use-lead-action";
import type { FollowUp } from "@/lib/schemas";

function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function FollowUpPanel({
  leadId,
  followUps,
  disabled,
}: {
  leadId: string;
  followUps: FollowUp[];
  disabled: boolean;
}) {
  const { run, pendingAction, error } = useLeadAction();
  const [dueAt, setDueAt] = useState("");
  const [note, setNote] = useState("");
  const [reschedulingId, setReschedulingId] = useState<string | null>(null);
  const [rescheduleValue, setRescheduleValue] = useState("");

  async function schedule() {
    if (!dueAt) return;
    const result = await run("schedule", () =>
      fetch(`/api/leads/${leadId}/follow-up`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dueAt: new Date(dueAt).toISOString(), note }),
      }),
    );
    if (result) {
      setDueAt("");
      setNote("");
    }
  }

  async function complete(id: string) {
    await run(`complete-${id}`, () =>
      fetch(`/api/follow-ups/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete" }),
      }),
    );
  }

  async function reschedule(id: string) {
    if (!rescheduleValue) return;
    const result = await run(`reschedule-${id}`, () =>
      fetch(`/api/follow-ups/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reschedule", dueAt: new Date(rescheduleValue).toISOString() }),
      }),
    );
    if (result) setReschedulingId(null);
  }

  // Used only to flag an "Overdue" badge; a stale value for one render is
  // harmless here and the list re-renders on every mutation anyway.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Follow-ups</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error && <Banner tone="danger">{error}</Banner>}

        {followUps.length === 0 ? (
          <p className="text-foreground-muted text-sm">No follow-ups scheduled yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {followUps.map((followUp) => {
              const isOverdue = followUp.status === "pending" && new Date(followUp.dueAt).getTime() <= now;
              return (
                <li key={followUp.id} className="border-border rounded-md border p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium">
                        {formatDateTime(followUp.dueAt)}{" "}
                        {followUp.status === "completed" ? (
                          <Badge tone="success" className="ml-1">
                            Completed
                          </Badge>
                        ) : isOverdue ? (
                          <Badge tone="danger" className="ml-1">
                            Overdue
                          </Badge>
                        ) : (
                          <Badge tone="neutral" className="ml-1">
                            Pending
                          </Badge>
                        )}
                      </p>
                      {followUp.note && <p className="text-foreground-muted">{followUp.note}</p>}
                    </div>
                    {followUp.status === "pending" && (
                      <div className="flex gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={pendingAction !== null}
                          onClick={() => complete(followUp.id)}
                        >
                          <CheckCircle2 className="size-4" aria-hidden />
                          Complete
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={pendingAction !== null}
                          onClick={() => {
                            setReschedulingId(followUp.id);
                            setRescheduleValue(toDatetimeLocalValue(followUp.dueAt));
                          }}
                        >
                          <RefreshCw className="size-4" aria-hidden />
                          Reschedule
                        </Button>
                      </div>
                    )}
                  </div>
                  {reschedulingId === followUp.id && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Input
                        type="datetime-local"
                        aria-label="New follow-up date and time"
                        value={rescheduleValue}
                        onChange={(e) => setRescheduleValue(e.target.value)}
                        className="w-auto"
                      />
                      <Button
                        size="sm"
                        onClick={() => reschedule(followUp.id)}
                        disabled={pendingAction !== null}
                      >
                        Confirm
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setReschedulingId(null)}>
                        Cancel
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {!disabled && (
          <div className="border-border flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="follow-up-due" className="text-foreground-muted text-xs font-medium">
                Due date
              </label>
              <Input
                id="follow-up-due"
                type="datetime-local"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="flex-1">
              <label htmlFor="follow-up-note" className="text-foreground-muted text-xs font-medium">
                Note (optional)
              </label>
              <Input
                id="follow-up-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Check if they reviewed the proposal"
                className="mt-1"
              />
            </div>
            <Button size="sm" onClick={schedule} disabled={!dueAt || pendingAction !== null}>
              <CalendarPlus className="size-4" aria-hidden />
              Schedule
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
