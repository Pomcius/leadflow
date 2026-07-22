import { NextResponse } from "next/server";
import type { AppError } from "@/lib/workflow/errors";

const STATUS_BY_CODE: Record<AppError["code"], number> = {
  NOT_FOUND: 404,
  VALIDATION: 400,
  INVALID_STATE: 409,
  ALREADY_APPROVED: 409,
  NOT_APPROVED: 403,
  ALREADY_SENT: 409,
  EMAIL_NOT_CONFIGURED: 409,
  RATE_LIMITED: 429,
  FORBIDDEN_TRANSITION: 409,
};

export function apiOk<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function apiError(error: AppError) {
  return NextResponse.json({ ok: false, error }, { status: STATUS_BY_CODE[error.code] ?? 400 });
}

export function apiValidationError(message: string) {
  return apiError({ code: "VALIDATION", message });
}
