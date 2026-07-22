import { apiOk, apiError } from "@/lib/api-response";
import { getStore } from "@/lib/store";

// Deliberately takes no request body. Whether the send is real or simulated
// is decided entirely server-side by whether Resend is configured (see
// lib/email) - the client cannot request or force either mode.
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await getStore().sendDraft(id);
  if (!result.ok) return apiError(result.error);
  return apiOk(result.data);
}
