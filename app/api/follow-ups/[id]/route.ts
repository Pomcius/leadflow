import { apiOk, apiError, apiValidationError } from "@/lib/api-response";
import { FollowUpActionInputSchema } from "@/lib/schemas";
import { getStore } from "@/lib/store";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiValidationError("Request body must be valid JSON.");
  }

  const parsed = FollowUpActionInputSchema.safeParse(body);
  if (!parsed.success) {
    return apiValidationError(parsed.error.issues[0]?.message ?? "Invalid follow-up action.");
  }

  const store = getStore();
  const result =
    parsed.data.action === "complete"
      ? await store.completeFollowUp(id)
      : await store.rescheduleFollowUp(id, parsed.data.dueAt);

  if (!result.ok) return apiError(result.error);
  return apiOk(result.data);
}
