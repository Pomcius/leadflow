import { apiOk, apiError, apiValidationError } from "@/lib/api-response";
import { ScheduleFollowUpInputSchema } from "@/lib/schemas";
import { getStore } from "@/lib/store";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiValidationError("Request body must be valid JSON.");
  }

  const parsed = ScheduleFollowUpInputSchema.safeParse(body);
  if (!parsed.success) {
    return apiValidationError(parsed.error.issues[0]?.message ?? "Invalid follow-up.");
  }

  const result = await getStore().scheduleFollowUp(id, parsed.data.dueAt, parsed.data.note ?? "");
  if (!result.ok) return apiError(result.error);
  return apiOk(result.data);
}
