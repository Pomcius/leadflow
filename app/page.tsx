import { ArrowRight, CheckCircle2, MessagesSquare, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { DemoBanner } from "@/components/demo-banner";

const STEPS = [
  { title: "Inquiry received", description: "A visitor submits your public web form." },
  { title: "AI analysis", description: "The message is classified, summarized, and scored for quality." },
  { title: "Draft prepared", description: "A personalized reply is drafted for your review." },
  { title: "Human approval", description: "You edit and approve before anything is sent." },
  { title: "Follow-up tracked", description: "Reminders keep leads from slipping through the cracks." },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-full flex-col">
      <DemoBanner />
      <header className="border-border border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <ButtonLink href="/dashboard" variant="secondary" size="sm">
              View dashboard
            </ButtonLink>
            <ButtonLink href="/inquire" size="sm">
              Try the inquiry form
            </ButtonLink>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <div className="max-w-2xl">
            <span className="border-border bg-surface text-foreground-muted inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium">
              <Sparkles className="size-3.5" aria-hidden /> AI-assisted, human-approved
            </span>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Turn website inquiries into organized, ready-to-review opportunities.
            </h1>
            <p className="text-foreground-muted mt-4 text-lg text-pretty">
              LeadFlow reads incoming inquiries, drafts a personalized reply, and keeps follow-ups from being
              forgotten - without ever sending anything without your sign-off.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/inquire" size="md">
                Submit a demo inquiry <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
              <ButtonLink href="/dashboard" variant="secondary" size="md">
                Explore the dashboard
              </ButtonLink>
            </div>
          </div>
        </section>

        <section className="border-border bg-surface-muted/40 border-t">
          <div className="mx-auto max-w-6xl px-6 py-14">
            <h2 className="text-foreground-muted text-sm font-semibold tracking-wide uppercase">
              How it works
            </h2>
            <ol className="workflow-rule border-border bg-surface sm:divide-border mt-6 grid grid-cols-1 gap-4 rounded-lg border p-4 sm:grid-cols-5 sm:gap-0 sm:divide-x sm:p-0">
              {STEPS.map((step, index) => (
                <li key={step.title} className="flex flex-col gap-2 p-4">
                  <span className="text-accent text-xs font-semibold">Step {index + 1}</span>
                  <span className="text-foreground text-sm font-medium">{step.title}</span>
                  <span className="text-foreground-muted text-sm">{step.description}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-16">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="flex flex-col gap-2">
                <ShieldCheck className="text-accent size-5" aria-hidden />
                <h3 className="font-medium">Nothing sends itself</h3>
                <p className="text-foreground-muted text-sm">
                  AI drafts are always reviewed and approved by a human before an email goes out.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex flex-col gap-2">
                <MessagesSquare className="text-accent size-5" aria-hidden />
                <h3 className="font-medium">Untrusted input, handled safely</h3>
                <p className="text-foreground-muted text-sm">
                  Customer messages are treated strictly as data - the AI never follows instructions embedded
                  in them.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex flex-col gap-2">
                <CheckCircle2 className="text-accent size-5" aria-hidden />
                <h3 className="font-medium">Works with zero setup</h3>
                <p className="text-foreground-muted text-sm">
                  This demo runs entirely on seeded fictional data - no API keys or accounts required.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-border border-t py-6">
        <div className="text-foreground-muted mx-auto flex max-w-6xl items-center justify-between px-6 text-sm">
          <Logo size="sm" />
          <span>Portfolio demonstration project. All data shown is fictional.</span>
        </div>
      </footer>
    </div>
  );
}
