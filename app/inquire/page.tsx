import Link from "next/link";
import { Logo } from "@/components/logo";
import { DemoBanner } from "@/components/demo-banner";
import { InquiryForm } from "@/app/inquire/inquiry-form";

export const metadata = {
  title: "Get in touch - LeadFlow",
  description: "Submit an inquiry and see how LeadFlow triages it end to end.",
};

export default function InquirePage() {
  return (
    <div className="flex min-h-full flex-col">
      <DemoBanner />
      <header className="border-border border-b">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-6 py-4">
          <Link href="/" aria-label="LeadFlow home">
            <Logo />
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-12">
        <h1 className="text-2xl font-semibold tracking-tight">Tell us about your project</h1>
        <p className="text-foreground-muted mt-2 text-sm">
          Share a few details and we&apos;ll get back to you personally. Fields marked optional can be left
          blank.
        </p>
        <InquiryForm />
      </main>
    </div>
  );
}
