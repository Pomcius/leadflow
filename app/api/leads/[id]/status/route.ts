import { apiOk, apiError, apiValidationError } from "@/lib/api-response";
import { LeadStatusActionInputSchema } from "@/lib/schemas";
import { getStore } from "@/lib/store";

// Clients can only request one of a fixed set of actions (qualify / close /
// archive) - never an arbitrary status string. Each action is guarded
// server-side against the lead's current state in lib/workflow/rules.ts.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiValidationError("Request body must be valid JSON.");
  }

  const parsed = LeadStatusActionInputSchema.safeParse(body);
  if (!parsed.success) {
    return apiValidationError(parsed.error.issues[0]?.message ?? "Invalid status action.");
  }

  const result = await getStore().applyStatusAction(id, parsed.data.action);
  if (!result.ok) return apiError(result.error);
  return apiOk(result.data);
}
