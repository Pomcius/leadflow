"use client";

import { useState } from "react";
import { CheckCircle2, Info, Send } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import { useLeadAction } from "@/components/lead/use-lead-action";
import type { LeadStatus, ResponseDraft } from "@/lib/schemas";

export function DraftPanel({
  leadId,
  leadStatus,
  draft,
  emailConfigured,
}: {
  leadId: string;
  leadStatus: LeadStatus;
  draft: ResponseDraft;
  emailConfigured: boolean;
}) {
  const { run, pendingAction, error } = useLeadAction();
  // Initial value only: the parent remounts this component (key={draft.updatedAt})
  // whenever the server-side draft changes, so this never needs to re-sync via an effect.
  const [content, setContent] = useState(draft.content);

  const isTerminal = leadStatus === "closed" || leadStatus === "archived";
  const isSent = Boolean(draft.sentAt);
  const isApproved = Boolean(draft.approvedAt);
  const isDirty = content !== draft.content;

  async function saveDraft() {
    await run("save", () =>
      fetch(`/api/leads/${leadId}/draft`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      }),
    );
  }

  async function approve() {
    await run("approve", () => fetch(`/api/leads/${leadId}/approve`, { method: "POST" }));
  }

  async function send() {
    await run("send", () => fetch(`/api/leads/${leadId}/send`, { method: "POST" }));
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>Response draft</CardTitle>
        <div className="flex gap-2">
          {isSent && <Badge tone="success">Sent{draft.simulated ? " (simulated)" : ""}</Badge>}
          {!isSent && isApproved && <Badge tone="accent">Approved</Badge>}
          {!isSent && !isApproved && <Badge tone="warning">Awaiting approval</Badge>}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error && <Banner tone="danger">{error}</Banner>}

        {isSent ? (
          <p className="text-foreground-muted text-xs">
            Sent {formatDateTime(draft.sentAt!)}. Sent messages are read-only.
          </p>
        ) : isApproved ? (
          <p className="text-foreground-muted text-xs">
            Approved {formatDateTime(draft.approvedAt!)}. Editing now will reset approval.
          </p>
        ) : null}

        <label htmlFor="draft-content" className="sr-only">
          Response draft content
        </label>
        <Textarea
          id="draft-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          readOnly={isSent || isTerminal}
          rows={8}
        />

        {!isSent && !isTerminal && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={!isDirty || pendingAction !== null}
              onClick={saveDraft}
            >
              {pendingAction === "save" ? "Saving..." : "Save changes"}
            </Button>
            {!isApproved && (
              <Button size="sm" disabled={isDirty || pendingAction !== null} onClick={approve}>
                <CheckCircle2 className="size-4" aria-hidden />
                {pendingAction === "approve" ? "Approving..." : "Approve draft"}
              </Button>
            )}
            {isApproved && (
              <Button size="sm" disabled={pendingAction !== null} onClick={send}>
                <Send className="size-4" aria-hidden />
                {pendingAction === "send"
                  ? "Sending..."
                  : emailConfigured
                    ? "Send email"
                    : "Simulate sending (demo mode)"}
              </Button>
            )}
          </div>
        )}

        {!isSent && !isApproved && (
          <p className="text-foreground-muted flex items-start gap-1.5 text-xs">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            Sending is disabled until this draft is explicitly approved by a human.
          </p>
        )}
        {!isSent && isApproved && !emailConfigured && (
          <p className="text-foreground-muted flex items-start gap-1.5 text-xs">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            No email provider is configured, so sending will be simulated and clearly recorded as such in the
            activity history. Configure Resend to send real emails (see README).
          </p>
        )}
      </CardContent>
    </Card>
  );
}
