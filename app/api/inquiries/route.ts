import { NextRequest } from "next/server";
import { apiOk, apiValidationError, apiError } from "@/lib/api-response";
import { checkRateLimit } from "@/lib/rate-limit";
import { InquiryInputSchema } from "@/lib/schemas";
import { getStore } from "@/lib/store";

function getClientKey(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  return forwardedFor?.split(",")[0]?.trim() || "unknown";
}

export async function POST(request: NextRequest) {
  const clientKey = getClientKey(request);
  const rateLimit = checkRateLimit(clientKey);
  if (!rateLimit.allowed) {
    return apiError({
      code: "RATE_LIMITED",
      message: "Too many submissions from this location. Please try again later.",
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiValidationError("Request body must be valid JSON.");
  }

  const parsed = InquiryInputSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return apiValidationError(firstIssue?.message ?? "Invalid submission.");
  }

  // Honeypot: a filled hidden field means a bot filled in every input. Report
  // success-shaped silence instead of a validation error so bots don't learn
  // which field to leave empty - but never actually save anything.
  if (parsed.data.honeypot) {
    return apiOk({ id: "discarded" }, 201);
  }

  const store = getStore();
  const lead = await store.createInquiry(parsed.data);
  await store.runAnalysis(lead.id);
  const finalLead = await store.getLead(lead.id);

  return apiOk({ id: lead.id, lead: finalLead }, 201);
}
