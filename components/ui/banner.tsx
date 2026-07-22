import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Tone = "info" | "warning" | "success" | "danger";

const TONE_CLASSES: Record<Tone, string> = {
  info: "bg-accent-soft text-accent border-accent/20",
  warning: "bg-warning-soft text-warning border-warning/20",
  success: "bg-success-soft text-success border-success/20",
  danger: "bg-danger-soft text-danger border-danger/20",
};

export interface BannerProps extends HTMLAttributes<HTMLDivElement> {
  tone?: Tone;
}

export function Banner({ className, tone = "info", ...props }: BannerProps) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("rounded-md border px-4 py-3 text-sm", TONE_CLASSES[tone], className)}
      {...props}
    />
  );
}
