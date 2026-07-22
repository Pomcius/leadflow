-- LeadFlow initial schema
-- Run against a Supabase (Postgres) project. See README.md "Supabase setup"
-- for how to apply this via the Supabase CLI or SQL editor.

create extension if not exists "pgcrypto";

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ---------------------------------------------------------------------------
-- leads
-- ---------------------------------------------------------------------------
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'new' check (status in (
    'new', 'analyzed', 'awaiting_approval', 'response_approved', 'response_sent',
    'follow_up_due', 'qualified', 'closed', 'archived'
  )),
  full_name text not null,
  email text not null,
  company text,
  phone text,
  service_requested text not null,
  budget_range text not null,
  timeline text not null,
  message text not null,
  consent_given boolean not null default false
);

create index if not exists leads_status_idx on leads (status);
create index if not exists leads_created_at_idx on leads (created_at desc);
create index if not exists leads_email_idx on leads (email);

drop trigger if exists leads_set_updated_at on leads;
create trigger leads_set_updated_at
  before update on leads
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- ai_analyses (one per lead; re-analysis overwrites the prior row)
-- ---------------------------------------------------------------------------
create table if not exists ai_analyses (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null unique references leads (id) on delete cascade,
  created_at timestamptz not null default now(),
  summary text not null,
  requested_service text not null,
  urgency text not null check (urgency in ('low', 'medium', 'high')),
  budget_category text not null check (budget_category in (
    'under_1k', '1k_5k', '5k_15k', '15k_50k', 'over_50k', 'unspecified'
  )),
  timeline text not null,
  timeline_category text not null check (timeline_category in (
    'immediate', 'within_1_month', 'one_to_three_months', 'three_to_six_months', 'flexible', 'unspecified'
  )),
  lead_quality text not null check (lead_quality in ('low', 'medium', 'high')),
  lead_quality_reason text not null,
  extracted_details jsonb not null default '[]',
  missing_information jsonb not null default '[]',
  recommended_next_action text not null,
  suggested_follow_up_questions jsonb not null default '[]',
  risk_flags jsonb not null default '[]',
  response_draft text not null,
  is_fallback boolean not null default false
);

create index if not exists ai_analyses_lead_id_idx on ai_analyses (lead_id);

-- ---------------------------------------------------------------------------
-- response_drafts (one per lead; editable until sent)
-- ---------------------------------------------------------------------------
create table if not exists response_drafts (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null unique references leads (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  approved_at timestamptz,
  sent_at timestamptz,
  simulated boolean not null default false
);

create index if not exists response_drafts_lead_id_idx on response_drafts (lead_id);

drop trigger if exists response_drafts_set_updated_at on response_drafts;
create trigger response_drafts_set_updated_at
  before update on response_drafts
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- follow_ups
-- ---------------------------------------------------------------------------
create table if not exists follow_ups (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads (id) on delete cascade,
  due_at timestamptz not null,
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'completed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists follow_ups_lead_id_idx on follow_ups (lead_id);
create index if not exists follow_ups_due_at_idx on follow_ups (due_at) where status = 'pending';

-- ---------------------------------------------------------------------------
-- activities (append-only audit log; never updated or deleted by the app)
-- ---------------------------------------------------------------------------
create table if not exists activities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads (id) on delete cascade,
  type text not null check (type in (
    'inquiry_received', 'analysis_started', 'analysis_completed', 'analysis_failed',
    'draft_created', 'draft_edited', 'draft_approved', 'email_sent', 'email_sent_simulated',
    'follow_up_scheduled', 'follow_up_completed', 'status_changed'
  )),
  actor text not null check (actor in ('system', 'user')),
  message text not null,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activities_lead_id_created_at_idx on activities (lead_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
--
-- The MVP dashboard has no authentication yet (see README "Known MVP
-- limitations"), so the app talks to Supabase using the service_role key
-- from trusted server-side code only - it is never exposed to the browser.
-- RLS is still enabled with a deny-by-default policy set so that if a
-- public anon/authenticated key is ever wired up (e.g. once Supabase Auth
-- is added), nothing is readable or writable until explicit policies are
-- added for the appropriate authenticated business-owner role.
-- ---------------------------------------------------------------------------
alter table leads enable row level security;
alter table ai_analyses enable row level security;
alter table response_drafts enable row level security;
alter table follow_ups enable row level security;
alter table activities enable row level security;
