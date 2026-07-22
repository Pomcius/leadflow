import { config } from "@/lib/config";
import { getDemoStore } from "@/lib/store/demo-store";
import { SupabaseLeadRepository } from "@/lib/store/supabase-store";
import type { LeadRepository } from "@/lib/store/types";

let supabaseStore: SupabaseLeadRepository | null = null;

/** Returns the Supabase-backed store when configured, otherwise the seeded in-memory demo store. */
export function getStore(): LeadRepository {
  if (config.isSupabaseConfigured) {
    if (!supabaseStore) supabaseStore = new SupabaseLeadRepository();
    return supabaseStore;
  }
  return getDemoStore();
}

export type { LeadRepository, DashboardStats, FollowUpWithLead, LeadFilters } from "@/lib/store/types";
