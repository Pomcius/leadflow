export type AppErrorCode =
  | "NOT_FOUND"
  | "VALIDATION"
  | "INVALID_STATE"
  | "ALREADY_APPROVED"
  | "NOT_APPROVED"
  | "ALREADY_SENT"
  | "EMAIL_NOT_CONFIGURED"
  | "RATE_LIMITED"
  | "FORBIDDEN_TRANSITION";

export interface AppError {
  code: AppErrorCode;
  message: string;
}

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: AppError };

export function err(code: AppErrorCode, message: string): { ok: false; error: AppError } {
  return { ok: false, error: { code, message } };
}

export function ok<T>(data: T): { ok: true; data: T } {
  return { ok: true, data };
}
