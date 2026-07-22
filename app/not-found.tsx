import Link from "next/link";
import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <Link href="/" aria-label="LeadFlow home">
        <Logo />
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-foreground-muted max-w-sm text-sm">
        The page you&apos;re looking for doesn&apos;t exist, or the lead may have been removed.
      </p>
      <ButtonLink href="/dashboard" size="sm">
        Back to dashboard
      </ButtonLink>
    </div>
  );
}
