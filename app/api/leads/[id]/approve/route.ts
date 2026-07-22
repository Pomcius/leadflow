import { apiOk, apiError } from "@/lib/api-response";
import { getStore } from "@/lib/store";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await getStore().approveDraft(id);
  if (!result.ok) return apiError(result.error);
  return apiOk(result.data);
}
