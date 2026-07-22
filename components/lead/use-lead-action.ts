"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: { code: string; message: string };
}

/** Shared fetch-then-refresh flow for every lead/follow-up mutation button on the detail page. */
export function useLeadAction() {
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run<T>(actionName: string, request: () => Promise<Response>): Promise<T | null> {
    setPendingAction(actionName);
    setError(null);
    try {
      const response = await request();
      const payload = (await response.json()) as ApiResponse<T>;
      if (!response.ok || !payload.ok) {
        setError(payload.error?.message ?? "Something went wrong. Please try again.");
        return null;
      }
      router.refresh();
      return payload.data ?? null;
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
      return null;
    } finally {
      setPendingAction(null);
    }
  }

  return { run, pendingAction, error, setError };
}
