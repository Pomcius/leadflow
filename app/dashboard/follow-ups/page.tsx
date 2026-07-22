import { CalendarClock } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { FollowUpQueueItem } from "@/components/dashboard/follow-up-queue-item";
import { getStore } from "@/lib/store";

export const metadata = { title: "Follow-ups - LeadFlow dashboard" };
// Reads live follow-up data on every request; must not be statically prerendered.
export const dynamic = "force-dynamic";

export default async function FollowUpsPage() {
  const followUps = await getStore().listFollowUps();
  // Server Component: renders fresh per request, so reading the current
  // time here to bucket follow-ups is correct (not a client re-render
  // memoization hazard the purity rule is meant to guard against).
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const oneDayMs = 24 * 60 * 60 * 1000;

  const overdue = followUps.filter(
    (f) => f.followUp.status === "pending" && new Date(f.followUp.dueAt).getTime() < now,
  );
  const dueToday = followUps.filter((f) => {
    if (f.followUp.status !== "pending") return false;
    const due = new Date(f.followUp.dueAt).getTime();
    return due >= now && due - now < oneDayMs;
  });
  const upcoming = followUps.filter((f) => {
    if (f.followUp.status !== "pending") return false;
    const due = new Date(f.followUp.dueAt).getTime();
    return due - now >= oneDayMs;
  });
  const completed = followUps.filter((f) => f.followUp.status === "completed");

  const sections = [
    { title: "Overdue", items: overdue, emptyText: "No overdue follow-ups." },
    { title: "Due today", items: dueToday, emptyText: "Nothing due today." },
    { title: "Upcoming", items: upcoming, emptyText: "Nothing scheduled yet." },
    { title: "Completed", items: completed, emptyText: "No completed follow-ups yet." },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Follow-ups</h1>
        <p className="text-foreground-muted mt-1 text-sm">
          Reminders are never sent automatically - each one requires a human action to complete or reschedule.
        </p>
      </div>

      {followUps.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="size-8" aria-hidden />}
          title="No follow-ups yet"
          description="Schedule a follow-up from any lead's detail page and it will show up here."
        />
      ) : (
        sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-foreground-muted text-sm font-semibold tracking-wide uppercase">
              {section.title} ({section.items.length})
            </h2>
            <div className="mt-3">
              {section.items.length === 0 ? (
                <p className="text-foreground-muted text-sm">{section.emptyText}</p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {section.items.map((item) => (
                    <FollowUpQueueItem key={item.followUp.id} followUp={item.followUp} lead={item.lead} />
                  ))}
                </div>
              )}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
