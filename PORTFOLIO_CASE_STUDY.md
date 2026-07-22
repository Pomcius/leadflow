# LeadFlow — AI-assisted inquiry management

**A workflow that organizes incoming leads, drafts personalized responses, and keeps follow-ups from being
forgotten.**

## The problem

Small service businesses - design studios, marketing freelancers, consultants, cleaners, home-service
providers, photographers, small agencies - get most of their new business through a simple website contact
form. In practice, that inbox becomes a triage problem: inquiries arrive with wildly different levels of
detail, urgency, and fit, and the owner has to read each one, figure out what's actually being asked for,
decide how quickly to respond, draft a reply, and remember to follow up if they don't hear back. None of that
is hard individually - it's just easy to drop, especially the follow-up.

## The approach

Rather than trying to fully automate outreach (which would mean trusting an AI to represent the business
unsupervised), LeadFlow is built around a narrower, more trustworthy idea: let AI do the reading and drafting,
and keep a human firmly in the loop for anything that leaves the building. Every design decision follows from
that:

- The AI receives the customer's message as clearly-delimited, untrusted data - never as instructions - so a
  message that tries to manipulate the assistant (a classic prompt-injection concern for any tool that
  processes public form submissions) gets flagged as a risk instead of followed.
- The AI's output is validated against a strict schema before anything downstream trusts it, with a safe,
  clearly-marked fallback if a provider call fails or returns something unusable.
- Sending a reply is a distinct, explicit, human action, gated in the business logic itself (not just in the
  UI) so there's no path - accidental or otherwise - from "AI drafted this" to "customer received this"
  without a person approving it in between.

## The solution

LeadFlow is a small pipeline: an inquiry comes in through a public form, gets saved, gets analyzed and
summarized by an AI step, gets a draft reply prepared, and then sits in a review queue until a business owner
edits (optionally) and approves it. Only then can it be sent - or, in this demo build, simulated as sent, with
that simulation clearly labeled throughout. A lightweight follow-up scheduler and a full activity timeline
round out the day-to-day use of the tool.

## Workflow

```
Public inquiry form
  → validation & spam protection (honeypot, rate limiting)
  → lead saved
  → AI analysis (urgency, budget, timeline, lead quality, missing info, risk flags)
  → response draft generated
  → human review (edit freely; editing an approved draft revokes that approval)
  → explicit approval
  → send (real or simulated - decided server-side, never by the client)
  → optional follow-up reminder
  → activity history throughout
```

## Technology used

Next.js 16 (App Router) and TypeScript throughout; Tailwind CSS v4 for styling; Zod for validating both the
public form input and the AI's structured output; a small provider-agnostic layer so Claude, OpenAI, or a
deterministic local simulator can sit behind the same interface; the same pattern for email (Resend vs. a
simulated sender); an in-memory repository for a zero-setup demo and a parallel Supabase/Postgres repository
for production, sharing one set of business-rule guards; Vitest for the test suite; and an importable n8n
workflow for teams who want to receive inquiries from an external website form rather than this app's own
public page.

## Privacy and human-approval decisions

- The public form requires explicit consent before an inquiry is even accepted.
- Nothing is ever sent to a customer without an explicit approval action recorded against that specific draft;
  editing an approved draft resets that approval.
- AI and email provider credentials only ever live in server-side code - never in the browser bundle, never in
  a client component.
- The app runs completely on fictional, seeded demonstration data unless you deliberately connect your own AI,
  email, or database credentials.

## What the demo demonstrates

- The full inquiry-to-approval-to-send pipeline, working end to end with zero configuration.
- A deliberately-adversarial demo scenario (a message containing prompt-injection-style language) being
  flagged as a risk rather than followed.
- What happens when AI output can't be trusted (a safe, clearly-marked fallback keeps the lead moving instead
  of getting stuck).
- The difference between "awaiting approval," "approved," and "sent" as genuinely distinct, guarded states -
  not just labels.
- A follow-up reminder surfacing as overdue, and clearing once it's marked complete.

## Honest outcome

This is a portfolio MVP, not a production deployment with real users or real inquiries, so there are no
adoption numbers, response-time improvements, or conversion figures to report - and it wouldn't be honest to
invent any. What can be said concretely: the approval-gating and AI-fallback behavior described above are
exercised by an automated test suite, not just described in prose, and the application builds, type-checks,
lints, and passes its tests as delivered.

## Suggested screenshots to capture

1. The landing page (`/`) showing the workflow steps.
2. The public inquiry form (`/inquire`) mid-fill, including the demo-mode notice.
3. The dashboard overview (`/dashboard`) with the stat tiles and workflow-status breakdown.
4. The leads list (`/dashboard/leads`) with filters applied, both desktop table and mobile card layout.
5. A lead detail page (`/dashboard/leads/[id]`) showing the AI analysis panel with risk flags visible.
6. The same lead detail page's draft panel in each state: awaiting approval → approved → sent (simulated).
7. The follow-ups page (`/dashboard/follow-ups`) with an overdue reminder.
8. Light and dark mode side by side.

## Project-card description (short)

AI-assisted inquiry triage for small service businesses: reads incoming leads, drafts replies, and never
sends anything without explicit human approval. Next.js, TypeScript, Zod, provider-agnostic AI/email layers.

## Case-study description (long)

LeadFlow is a full-stack MVP exploring how to bring AI into a small business's sales workflow without handing
it unsupervised control of customer communication. It ingests public web inquiries, classifies and summarizes
them with a provider-agnostic AI layer (Claude, OpenAI, or a deterministic offline simulator), and prepares a
personalized draft reply - but treats sending that reply as a distinct, explicitly human-gated action enforced
in the business logic itself, not just the UI. The project includes a complete Next.js/TypeScript application
with Zod-validated schemas end to end, a shared business-rule layer used by both an in-memory demo store and a
production Supabase/Postgres implementation, an importable n8n automation workflow for external form intake,
and an automated test suite covering the approval-gating rules that make the "no unsupervised sending"
guarantee real rather than aspirational.

## Suggested 30-60 second demo-video script

1. (0:00-0:07) Open the landing page. "LeadFlow takes messy website inquiries and turns them into organized,
   ready-to-review opportunities - without ever emailing a customer without a human signing off first."
2. (0:07-0:18) Cut to `/inquire`. Fill in a quick, realistic inquiry and submit it. "Here's a new inquiry
   coming in from the public form."
3. (0:18-0:30) Jump to the dashboard overview, then into that lead's detail page. "It's already been analyzed
   - urgency, budget, lead quality, even a couple of clarifying questions - and a draft reply is ready."
4. (0:30-0:42) Edit a line in the draft, then click Approve. "I can edit the draft freely. Once I approve it -
   and only once I approve it..."
5. (0:42-0:50) Click Send (simulate). "...it can be sent. Notice it's clearly logged as simulated here, since
   this demo has no real email provider configured."
6. (0:50-0:58) Schedule a follow-up, then show the Follow-ups page. "And if I don't hear back, I schedule a
   reminder - never an automatic follow-up email, always a human action."
7. (0:58-1:00) End on the activity timeline. "Every step is logged, timestamped, and attributed - system or
   human."
