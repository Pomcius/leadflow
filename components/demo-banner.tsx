import { config } from "@/lib/config";
import { Banner } from "@/components/ui/banner";

export function DemoBanner() {
  if (!config.isFullDemoMode) return null;

  return (
    <Banner tone="info" className="rounded-none border-x-0 border-t-0 text-center">
      <span className="font-medium">Demo environment.</span> You&apos;re viewing seeded fictional data. AI
      analysis is simulated and no real emails are sent - every action here is safe to try.
    </Banner>
  );
}
