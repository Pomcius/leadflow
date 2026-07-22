import { AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { QualityBadge, UrgencyBadge } from "@/components/status-badge";
import { BUDGET_CATEGORY_LABELS } from "@/lib/constants";
import type { AIAnalysisResult } from "@/lib/schemas";

export function AnalysisPanel({ analysis }: { analysis: AIAnalysisResult }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle>AI analysis</CardTitle>
        <div className="flex gap-2">
          <QualityBadge quality={analysis.leadQuality} />
          <UrgencyBadge urgency={analysis.urgency} />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 text-sm">
        {analysis.isFallback && (
          <div className="border-warning/30 bg-warning-soft text-warning flex items-start gap-2 rounded-md border px-3 py-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>
              Automated analysis could not be completed reliably. This is a safe fallback summary - please
              review manually.
            </p>
          </div>
        )}

        <p className="text-foreground">{analysis.summary}</p>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div>
            <dt className="text-foreground-muted text-xs uppercase">Budget category</dt>
            <dd className="font-medium">{BUDGET_CATEGORY_LABELS[analysis.budgetCategory]}</dd>
          </div>
          <div>
            <dt className="text-foreground-muted text-xs uppercase">Timeline</dt>
            <dd className="font-medium">{analysis.timeline}</dd>
          </div>
          <div>
            <dt className="text-foreground-muted text-xs uppercase">Quality reason</dt>
            <dd className="font-medium">{analysis.leadQualityReason}</dd>
          </div>
        </dl>

        <div>
          <h3 className="text-foreground-muted text-xs font-medium uppercase">Extracted details</h3>
          <ul className="mt-1.5 list-inside list-disc space-y-1">
            {analysis.extractedDetails.map((detail, i) => (
              <li key={i}>{detail}</li>
            ))}
          </ul>
        </div>

        {analysis.missingInformation.length > 0 && (
          <div>
            <h3 className="text-foreground-muted text-xs font-medium uppercase">Missing information</h3>
            <ul className="text-foreground-muted mt-1.5 list-inside list-disc space-y-1">
              {analysis.missingInformation.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <h3 className="text-foreground-muted text-xs font-medium uppercase">Recommended next action</h3>
          <p className="mt-1">{analysis.recommendedNextAction}</p>
        </div>

        {analysis.suggestedFollowUpQuestions.length > 0 && (
          <div>
            <h3 className="text-foreground-muted text-xs font-medium uppercase">
              Suggested follow-up questions
            </h3>
            <ul className="mt-1.5 list-inside list-disc space-y-1">
              {analysis.suggestedFollowUpQuestions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ul>
          </div>
        )}

        {analysis.riskFlags.length > 0 && (
          <div className="border-danger/30 bg-danger-soft text-danger rounded-md border px-3 py-2">
            <h3 className="flex items-center gap-1.5 text-xs font-medium uppercase">
              <AlertTriangle className="size-3.5" aria-hidden /> Risk flags
            </h3>
            <ul className="mt-1.5 list-inside list-disc space-y-1">
              {analysis.riskFlags.map((flag, i) => (
                <li key={i}>{flag}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
