import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";

export function StatTile({ label, value, icon: Icon }: { label: string; value: number; icon: LucideIcon }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <span className="text-foreground-muted text-sm font-medium">{label}</span>
        <Icon className="text-foreground-muted size-4" aria-hidden />
      </div>
      <p className="mt-2 text-3xl font-semibold tabular-nums">{value}</p>
    </Card>
  );
}
