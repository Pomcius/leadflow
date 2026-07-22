import { cn } from "@/lib/utils";

/** Text-and-CSS wordmark: three ascending bars evoke a lead moving through stages. */
export function Logo({ className, size = "md" }: { className?: string; size?: "sm" | "md" }) {
  const textSize = size === "sm" ? "text-base" : "text-lg";
  return (
    <span
      className={cn("text-foreground inline-flex items-center gap-2 font-semibold tracking-tight", className)}
    >
      <span aria-hidden className="flex items-end gap-0.5">
        <span className="bg-accent/40 h-2 w-1 rounded-[1px]" />
        <span className="bg-accent/70 h-3 w-1 rounded-[1px]" />
        <span className="bg-accent h-4 w-1 rounded-[1px]" />
      </span>
      <span className={textSize}>
        Lead<span className="text-accent">Flow</span>
      </span>
    </span>
  );
}
