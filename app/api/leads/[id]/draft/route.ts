import { apiOk, apiError, apiValidationError } from "@/lib/api-response";
import { UpdateDraftInputSchema } from "@/lib/schemas";
import { getStore } from "@/lib/store";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiValidationError("Request body must be valid JSON.");
  }

  const parsed = UpdateDraftInputSchema.safeParse(body);
  if (!parsed.success) {
    return apiValidationError(parsed.error.issues[0]?.message ?? "Invalid draft content.");
  }

  const result = await getStore().updateDraft(id, parsed.data.content);
  if (!result.ok) return apiError(result.error);
  return apiOk(result.data);
}
