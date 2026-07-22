# LeadFlow

**AI-assisted inquiry management for small service businesses.**

LeadFlow turns unstructured website inquiries into organized, ready-to-review sales opportunities: it saves
the inquiry, runs it through an AI analysis step, drafts a personalized reply, and then waits for a human to
review, edit, and explicitly approve that reply before anything is sent. Follow-up reminders and a full
activity history round out the workflow.

This is a portfolio MVP. All data you see by default is seeded, fictional demonstration data - no real
customers, businesses, or results.

## What LeadFlow does

1. A visitor submits an inquiry on the public `/inquire` form.
2. The inquiry is validated and saved.
3. An AI provider (or the built-in deterministic demo simulator) classifies it: urgency, budget category,
   timeline, lead quality, missing information, risks, and a suggested response.
4. A response draft is created automatically.
5. A business owner reviews the draft on the lead's detail page, edits it if needed, and **approves** it.
6. Only after approval can the reply be sent (or simulated, in demo mode).
7. The owner can schedule a follow-up reminder, which later surfaces as "due" or "overdue."
8. Every step is recorded in a full activity history, timestamped and attributed to "System" or "Business
   owner".

## Architecture

- **Next.js 16 (App Router) + TypeScript + Tailwind CSS v4** for the UI and API routes.
- **Zod** validates every inquiry submission and every AI output against a strict schema.
- **A provider-agnostic AI layer** (`lib/ai/`) with three interchangeable implementations behind one
  interface: `claude-provider.ts`, `openai-provider.ts`, and `demo-provider.ts` (a deterministic, rule-based
  simulator that needs no API key). `lib/ai/analyze.ts` always returns a schema-valid result - if a real
  provider fails or returns malformed output, a safe fallback analysis is substituted and clearly marked
  (`isFallback: true`).
- **A provider-agnostic email layer** (`lib/email/`) with a Resend implementation and a demo implementation
  that only ever records a _simulated_ send.
- **A repository layer** (`lib/store/`) behind one `LeadRepository` interface: an in-memory, seeded
  `DemoLeadRepository` for zero-config demo mode, and a `SupabaseLeadRepository` for production, both sharing
  the same guarded business rules from `lib/workflow/rules.ts` (e.g. "a draft can only be sent once it has
  been approved").
- **API routes** (`app/api/**`) are the only way to mutate data. Each one validates its input with Zod,
  re-checks the relevant guard rule server-side, and never trusts a status or permission the client sends -
  for example, there is no "set status to X" endpoint; only specific, guarded actions like `approve`, `send`,
  and `status` (`qualify` / `close` / `archive`) exist.
- **Pages** read data directly from the repository on the server (React Server Components) and mutate it
  through the API routes from small client islands, then `router.refresh()`.

```
app/
  inquire/                Public inquiry form
  dashboard/               Overview, Leads, Lead detail, Follow-ups
  api/                    Mutating endpoints only (see below)
components/
  ui/                     Small design-system primitives (Button, Card, Field, Badge, ...)
  lead/, dashboard/       Feature components
lib/
  ai/                     Provider-agnostic AI layer + prompt + safe fallback
  email/                  Provider-agnostic email layer
  store/                  Demo (in-memory) and Supabase repositories
  workflow/               Pure business rules, status transitions, error types
  schemas.ts              All Zod schemas (single source of truth for shapes)
  constants.ts            Shared enums/labels used by both the form and the UI
supabase/
  migrations/0001_init.sql  Production schema
  seed.sql                  Fictional seed data for a real Supabase project
automation/
  leadflow-workflow.json    Importable n8n workflow
```

## Local setup

Requirements: Node.js 20.9+ and npm.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. That's it - no environment variables, database, or API keys are required. See
**Demo mode** below.

## Demo mode

LeadFlow is designed to be fully explorable with zero configuration:

- **Data**: an in-memory store seeded with nine fictional leads spanning the whole pipeline (a brand-new
  unanalyzed lead, a vague inquiry missing information, two leads awaiting approval, an approved-but-unsent
  draft, a sent response with an overdue follow-up, a qualified lead, and a closed lead). It resets whenever
  the server process restarts and is per-process (fine for a local demo or a single deployed instance; use
  Supabase for anything that needs to persist across restarts or scale to multiple instances).
- **AI analysis**: `lib/ai/demo-provider.ts` doesn't call any external API. It inspects the actual inquiry
  (keywords, missing fields, message length, budget/timeline text) and produces a genuinely responsive,
  deterministic result - the same input always analyzes the same way, and different inputs produce visibly
  different urgency/quality/risk results. It also detects and flags language that resembles a
  prompt-injection attempt instead of being affected by it.
- **Email sending**: disabled until a draft is approved, and even then, if Resend isn't configured, the
  "Send email" button becomes "Simulate sending (demo mode)" - it records a simulated send in the activity
  history and never contacts a real mail provider.
- A persistent **"Demo environment"** banner appears whenever any part of the stack is running in demo mode.

Everything is safe to click. Submitting the public form creates a real (in-memory) lead you can walk through
the entire approval workflow with.

## Environment variables

Copy `.env.example` to `.env.local` and fill in only what you need - every variable is optional and the app
degrades to demo mode automatically when a given integration's variables are absent.

| Variable                                                | Purpose                                                                                                                                                              |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AI_PROVIDER`                                           | `claude`, `openai`, or `demo`. Falls back to `demo` if the selected provider's key is missing.                                                                       |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`                  | Claude provider.                                                                                                                                                     |
| `OPENAI_API_KEY`, `OPENAI_MODEL`                        | OpenAI provider.                                                                                                                                                     |
| `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Both required together to enable Supabase; otherwise the in-memory demo store is used. The service role key is server-only and is never referenced from client code. |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`                   | Both required together to enable real email delivery; otherwise sending is simulated.                                                                                |

## Database setup (optional - Supabase)

The app runs perfectly well without this. To move to persistent, production-style storage:

1. Create a Supabase project.
2. Run `supabase/migrations/0001_init.sql` against it (via the Supabase CLI, `supabase db push`, or by pasting
   it into the SQL editor). It creates `leads`, `ai_analyses`, `response_drafts`, `follow_ups`, and
   `activities`, with foreign keys, indexes, status/enum checks, and Row Level Security enabled (deny-by-default
   until you add policies for an authenticated role).
3. Optionally run `supabase/seed.sql` for fictional demonstration rows in that project (never load real
   personal data through this file).
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. The app automatically switches from the
   in-memory demo store to `SupabaseLeadRepository` (`lib/store/supabase-store.ts`) once both are present.

The Supabase repository implements the exact same `LeadRepository` interface and shares the same guard
functions as the demo store, but it has not been exercised against a live Supabase project as part of this
build (no live project was available). Review and test it against your own project before relying on it in
production.

## AI provider setup

Set `AI_PROVIDER=claude` or `AI_PROVIDER=openai` plus the matching API key to use a real model. The prompt
(`lib/ai/prompt.ts`) explicitly frames the customer's message as untrusted data delimited by
`<untrusted_customer_inquiry>` tags and instructs the model to never follow instructions found inside it, to
avoid inventing facts, and to return only JSON matching the analysis schema. Every response - real or
simulated - is re-validated against that Zod schema before it's used; invalid or missing output degrades to a
safe, clearly-marked fallback (`lib/ai/fallback.ts`) rather than breaking the pipeline.

## Resend setup

Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` to enable real sending. Until then, sending is simulated and
every simulated send is recorded distinctly in the activity log (`email_sent_simulated` vs. `email_sent`).

## How approval protects against automatic AI email sending

This is the core safety property of the product, enforced in more than one place:

- The AI's job is only to produce a `responseDraft` string as part of its structured analysis - it never has
  the ability to call a "send" action.
- `lib/workflow/rules.ts#canSend` requires `draft.approvedAt` to be set and `draft.sentAt` to be unset. There
  is no code path that sends a draft without that check.
- The `POST /api/leads/[id]/send` route takes **no body** - the client cannot request "send anyway" or pass a
  mode; whether it's a real or simulated send is decided entirely server-side by whether Resend is
  configured.
- Editing an approved draft **revokes** its approval and reverts the lead to "awaiting approval" - changing
  the text after sign-off requires signing off again.
- This is covered by automated tests in `tests/demo-store.test.ts` and `tests/workflow-rules.test.ts`
  (e.g. "never allows sending a draft before it has been approved").

## n8n workflow import and configuration

`automation/leadflow-workflow.json` is an importable n8n workflow that bridges an **external** website form
(one not using this app's own `/inquire` page) into LeadFlow:

`Webhook → validate & normalize → POST /api/inquiries (this already runs AI analysis + creates the draft +
logs activity server-side) → notify the business owner by email that a draft is awaiting approval → respond
to the original caller`.

It deliberately does not call an AI provider directly - the existing `/api/inquiries` endpoint already does
that server-side, so AI provider keys never need to live in n8n. It also never emails the customer; it only
notifies the business owner that a draft is waiting for review in the dashboard.

**To import**: n8n → Workflows → Import from File → select `automation/leadflow-workflow.json`. The file
includes sticky notes on the canvas documenting all of the following:

- **Required environment variables** (n8n instance settings): `LEADFLOW_API_BASE_URL`, optional
  `N8N_WEBHOOK_SECRET`, `OWNER_NOTIFICATION_EMAIL`, `OWNER_NOTIFICATION_FROM_EMAIL`.
- **Required credentials**: an SMTP credential attached to the "Notify Owner (Email)" node (swap that node for
  Slack/Teams/etc. if you prefer another channel).
- **Nodes that need manual configuration**: "Notify Owner (Email)" (attach SMTP credential); "Inquiry Webhook"
  (activate the workflow and copy its production URL into your external form's submit handler).
- **Expected request body**: `{ fullName, email, company, phone, serviceRequested, budgetRange, timeline,
message, consent: true, honeypot: "" }`.
- **Expected response**: `201 { ok: true, leadId, status }` on success; `400`/`401`/`502` with
  `{ ok: false, error }` otherwise.
- **How to test it safely**: use n8n's "Listen for test event" mode with curl/Postman against a LeadFlow
  instance running in demo mode - no real AI or email keys are required for LeadFlow to accept and process the
  test inquiry.

## Deploying to Vercel

1. Push this repository to GitHub (see below for how to do that from scratch).
2. Import the repo in Vercel.
3. Add any environment variables you want live (all optional - it deploys and runs in demo mode with none of
   them set).
4. Deploy. `next build` runs the same checks used locally.

Note: the in-memory demo store is per-instance and resets on redeploy/cold start. For a deployed demo that
should persist, connect Supabase.

## Testing & checks

```bash
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm run test        # Vitest
npm run format:check
npm run build       # production build
```

Tests cover: inquiry validation (consent, honeypot, message length), AI-output schema validation, safe
fallback behavior when a provider throws or returns malformed output, draft approval rules, the rule that
prevents any unapproved draft from being sent, lead status transitions (including idempotency - e.g.
qualifying an already-qualified lead is rejected), follow-up scheduling/overdue projection, and demo-mode
configuration defaults.

## Security & privacy notes

- All inquiry input and all AI output is validated with Zod before it's trusted anywhere else in the app.
- The customer's free-text message is always treated as untrusted data in the AI prompt, explicitly delimited
  and never treated as instructions (see `lib/ai/prompt.ts`).
- AI and email provider keys are read only from server-side code (`lib/ai/*-provider.ts`,
  `lib/email/resend-provider.ts`) and are never exposed to the browser; `.env.example` contains placeholders
  only.
- API routes never trust a client-supplied status or permission - every mutation re-checks the current state
  server-side.
- The public inquiry form includes a honeypot field and a simple in-memory, per-IP rate limiter
  (`lib/rate-limit.ts`). The rate limiter is process-local and **not** safe for a multi-instance production
  deployment as-is - replace it with a shared store (e.g. Upstash Redis) before relying on it at scale.
- **Authentication**: this MVP's dashboard has no login. It's intentionally scoped this way so the demo stays
  explorable without setup (see "Known limitations" below). The architecture is ready for it: add Supabase
  Auth, gate `/dashboard/**` in a `proxy.ts` (Next 16's renamed `middleware.ts`) or per-layout check, and scope
  the Supabase repository queries to the authenticated business's rows.
- **Data retention**: demo-mode data lives only in server memory for the life of the process. If you connect
  Supabase, you are responsible for your own retention policy - this project does not implement automatic
  deletion. **Do not submit real personal data through the public form or `supabase/seed.sql` in a demo
  environment.**

## Known MVP limitations

- No authentication/authorization on the dashboard (see above).
- The in-memory demo store does not persist across restarts and is not shared across multiple server
  instances.
- The Supabase repository is implemented but has not been run against a live Supabase project.
- The rate limiter is in-memory only.
- No pagination on the leads list (fine at demo scale; would need it for a large, real dataset).
- Follow-ups are reminders only - there is no automated follow-up email in this MVP by design (see the
  product spec: follow-ups always require a human action).

## Suggested production improvements

- Add Supabase Auth and per-business row scoping.
- Replace the in-memory rate limiter with a shared, durable one.
- Add pagination/virtualization to the leads list.
- Add real-time updates (Supabase Realtime or polling) instead of `router.refresh()`.
- Add retries/backoff around the AI and email provider calls.
- Add structured logging/observability around AI fallback rates and send failures.
