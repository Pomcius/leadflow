import { Bot, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import type { Activity } from "@/lib/schemas";

export function ActivityTimeline({ activities }: { activities: Activity[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity history</CardTitle>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <p className="text-foreground-muted text-sm">No activity yet.</p>
        ) : (
          <ol className="flex flex-col gap-4">
            {activities.map((activity) => (
              <li key={activity.id} className="flex gap-3 text-sm">
                <span
                  className="bg-surface-muted text-foreground-muted mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full"
                  aria-hidden
                >
                  {activity.actor === "system" ? <Bot className="size-3.5" /> : <User className="size-3.5" />}
                </span>
                <div>
                  <p className="text-foreground">{activity.message}</p>
                  <p className="text-foreground-muted text-xs">
                    {formatDateTime(activity.createdAt)} &middot;{" "}
                    {activity.actor === "system" ? "System" : "Business owner"}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
