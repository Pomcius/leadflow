-- Fictional demonstration seed data for a real Supabase project.
-- Mirrors the scenarios used by the built-in in-memory demo mode.
-- Safe to run repeatedly against an empty/dev project; do not run against
-- a project already holding real customer data.
--
-- IMPORTANT: never load real customer or personal data through this file
-- or through demo mode. Use fictional data only (see README "Data & privacy").

do $$
declare
  v_lead_id uuid;
  v_draft_id uuid;
begin

  -- 1. High-quality website inquiry, already responded to.
  insert into leads (id, created_at, updated_at, status, full_name, email, company, phone, service_requested, budget_range, timeline, message, consent_given)
  values (gen_random_uuid(), now() - interval '5 days', now() - interval '4 days', 'response_sent',
    'Amara Whitfield', 'amara.whitfield@example.com', 'Whitfield & Co. Interiors', '+1 (555) 340-7712',
    'Website design', '$5,000 - $15,000', 'Within 1 month',
    'Our current site does not work well on mobile and it is costing us bookings. We would like a redesign that looks great on phones and makes it easy for clients to request a consultation.',
    true)
  returning id into v_lead_id;

  insert into ai_analyses (lead_id, summary, requested_service, urgency, budget_category, timeline, timeline_category, lead_quality, lead_quality_reason, extracted_details, missing_information, recommended_next_action, suggested_follow_up_questions, risk_flags, response_draft, is_fallback)
  values (v_lead_id, 'Amara Whitfield is requesting website design with a budget of $5,000 - $15,000 and a timeline of within 1 month.',
    'Website design', 'medium', '5k_15k', 'Within 1 month', 'within_1_month', 'high',
    'Rated high because the message is detailed, a company name was provided, a phone number was provided, a budget range was specified, a timeline was specified.',
    '["Requested service: Website design", "Estimated budget: $5,000 - $15,000", "Company: Whitfield & Co. Interiors"]',
    '[]', 'Send a personalized reply within one business day and propose a discovery call.',
    '["Do you have brand guidelines we should follow?"]', '[]',
    'Hi Amara,\n\nThanks so much for reaching out about a new website! Would Thursday work for a short call?\n\n[Your name]', false);

  insert into response_drafts (id, lead_id, content, created_at, updated_at, approved_at, sent_at, simulated)
  values (gen_random_uuid(), v_lead_id,
    'Hi Amara,\n\nThanks so much for reaching out about a new website for Whitfield & Co. Interiors! Would Thursday afternoon work for a 20-minute call?\n\n[Your name]',
    now() - interval '4 days 12 hours', now() - interval '4 days', now() - interval '4 days', now() - interval '4 days', true)
  returning id into v_draft_id;

  insert into activities (lead_id, type, actor, message, created_at) values
    (v_lead_id, 'inquiry_received', 'system', 'Inquiry received from the public form.', now() - interval '5 days'),
    (v_lead_id, 'analysis_completed', 'system', 'AI analysis completed. Lead quality: high.', now() - interval '4 days 22 hours'),
    (v_lead_id, 'draft_created', 'system', 'Personalized response draft created.', now() - interval '4 days 12 hours'),
    (v_lead_id, 'draft_approved', 'user', 'Draft approved by the business owner.', now() - interval '4 days'),
    (v_lead_id, 'email_sent_simulated', 'user', 'Response sent to the customer (simulated).', now() - interval '4 days');

  -- 2. Urgent automation inquiry, awaiting approval.
  insert into leads (id, created_at, updated_at, status, full_name, email, company, phone, service_requested, budget_range, timeline, message, consent_given)
  values (gen_random_uuid(), now() - interval '2 days', now() - interval '47 hours', 'awaiting_approval',
    'Devon Cruz', 'devon.cruz@example.com', 'Cruz Logistics Group', '+1 (555) 201-4487',
    'Software / automation', '$15,000 - $50,000', 'Immediately',
    'Our order-intake spreadsheet process broke down this week and we are manually re-entering data across three systems, so this is urgent for us.',
    true)
  returning id into v_lead_id;

  insert into ai_analyses (lead_id, summary, requested_service, urgency, budget_category, timeline, timeline_category, lead_quality, lead_quality_reason, extracted_details, missing_information, recommended_next_action, suggested_follow_up_questions, risk_flags, response_draft, is_fallback)
  values (v_lead_id, 'Devon Cruz is requesting software / automation with a budget of $15,000 - $50,000 and a timeline of immediately.',
    'Software / automation', 'high', '15k_50k', 'Immediately', 'immediate', 'high',
    'Rated high because the message is detailed, a company name was provided, a phone number was provided, a budget range was specified, a timeline was specified.',
    '["Requested service: Software / automation", "Company: Cruz Logistics Group"]',
    '[]', 'Respond within a few hours and offer to schedule a call this week.',
    '["Which three systems currently need manual re-entry?"]', '[]',
    'Hi Devon,\n\nThanks so much for reaching out! This looks urgent - would you be free for a call today or tomorrow?\n\n[Your name]', false);

  insert into response_drafts (lead_id, content, created_at, updated_at, approved_at, sent_at, simulated)
  values (v_lead_id, 'Hi Devon,\n\nThanks so much for reaching out! This looks urgent - would you be free for a call today or tomorrow?\n\n[Your name]',
    now() - interval '47 hours', now() - interval '47 hours', null, null, false);

  insert into activities (lead_id, type, actor, message, created_at) values
    (v_lead_id, 'inquiry_received', 'system', 'Inquiry received from the public form.', now() - interval '2 days'),
    (v_lead_id, 'analysis_completed', 'system', 'AI analysis completed. Lead quality: high.', now() - interval '47 hours 30 minutes'),
    (v_lead_id, 'draft_created', 'system', 'Personalized response draft created.', now() - interval '47 hours');

  -- 3. Vague inquiry missing important information.
  insert into leads (id, created_at, updated_at, status, full_name, email, company, phone, service_requested, budget_range, timeline, message, consent_given)
  values (gen_random_uuid(), now() - interval '1 day', now() - interval '23 hours', 'analyzed',
    'Jordan Blake', 'jordan.blake@example.com', null, null,
    'Consulting', 'Not sure yet', 'Not sure yet', 'Hey, was wondering if you do consulting.', true)
  returning id into v_lead_id;

  insert into ai_analyses (lead_id, summary, requested_service, urgency, budget_category, timeline, timeline_category, lead_quality, lead_quality_reason, extracted_details, missing_information, recommended_next_action, suggested_follow_up_questions, risk_flags, response_draft, is_fallback)
  values (v_lead_id, 'Jordan Blake is requesting consulting with a budget of not sure yet and a timeline of not sure yet.',
    'Consulting', 'low', 'unspecified', 'Not sure yet', 'unspecified', 'low',
    'Rated low because key qualifying details are still missing.',
    '["Requested service: Consulting"]',
    '["Company or organization name", "Phone number", "A concrete budget range", "A target timeline"]',
    'Send the suggested clarifying questions before committing to a quote or timeline.',
    '["What budget range are you working with?", "Could you share the name of your business?"]',
    '["The message is very short, which limits how confidently this lead can be qualified."]',
    'Hi Jordan,\n\nThanks for reaching out about consulting! Could you tell me a bit more about your business and goals?\n\n[Your name]', false);

  insert into activities (lead_id, type, actor, message, created_at) values
    (v_lead_id, 'inquiry_received', 'system', 'Inquiry received from the public form.', now() - interval '1 day'),
    (v_lead_id, 'analysis_completed', 'system', 'AI analysis completed. Lead quality: low.', now() - interval '23 hours');

  -- 4. Second awaiting-approval example.
  insert into leads (id, created_at, updated_at, status, full_name, email, company, phone, service_requested, budget_range, timeline, message, consent_given)
  values (gen_random_uuid(), now() - interval '36 hours', now() - interval '30 hours', 'awaiting_approval',
    'Priya Nair', 'priya.nair@example.com', null, null,
    'Marketing services', '$1,000 - $5,000', '1-3 months',
    'We are a small bakery and want to grow our Instagram and local search presence.', true)
  returning id into v_lead_id;

  insert into ai_analyses (lead_id, summary, requested_service, urgency, budget_category, timeline, timeline_category, lead_quality, lead_quality_reason, extracted_details, missing_information, recommended_next_action, suggested_follow_up_questions, risk_flags, response_draft, is_fallback)
  values (v_lead_id, 'Priya Nair is requesting marketing services with a budget of $1,000 - $5,000 and a timeline of 1-3 months.',
    'Marketing services', 'low', '1k_5k', '1-3 months', 'one_to_three_months', 'medium',
    'Rated medium because a budget range was specified, a timeline was specified.',
    '["Requested service: Marketing services"]',
    '["Company or organization name", "Phone number"]',
    'Send a personalized reply within one business day and propose a discovery call.',
    '["Could you share the name of your business?"]', '[]',
    'Hi Priya,\n\nThanks so much for reaching out about marketing! Could you share your business name so I can take a look?\n\n[Your name]', false);

  insert into response_drafts (lead_id, content, created_at, updated_at, approved_at, sent_at, simulated)
  values (v_lead_id, 'Hi Priya,\n\nThanks so much for reaching out about marketing! Could you share your business name so I can take a look?\n\n[Your name]',
    now() - interval '30 hours', now() - interval '30 hours', null, null, false);

  insert into activities (lead_id, type, actor, message, created_at) values
    (v_lead_id, 'inquiry_received', 'system', 'Inquiry received from the public form.', now() - interval '36 hours'),
    (v_lead_id, 'analysis_completed', 'system', 'AI analysis completed. Lead quality: medium.', now() - interval '30 hours 30 minutes'),
    (v_lead_id, 'draft_created', 'system', 'Personalized response draft created.', now() - interval '30 hours');

  -- 5. Response sent, with an overdue follow-up.
  insert into leads (id, created_at, updated_at, status, full_name, email, company, phone, service_requested, budget_range, timeline, message, consent_given)
  values (gen_random_uuid(), now() - interval '9 days', now() - interval '8 days', 'response_sent',
    'Marcus Ellison', 'marcus.ellison@example.com', null, null,
    'Home services', '$1,000 - $5,000', 'Flexible / no rush',
    'Looking to get a quote for regrouting a bathroom and re-caulking the kitchen. No rush on timing.', true)
  returning id into v_lead_id;

  insert into ai_analyses (lead_id, summary, requested_service, urgency, budget_category, timeline, timeline_category, lead_quality, lead_quality_reason, extracted_details, missing_information, recommended_next_action, suggested_follow_up_questions, risk_flags, response_draft, is_fallback)
  values (v_lead_id, 'Marcus Ellison is requesting home services with a budget of $1,000 - $5,000 and a timeline of flexible / no rush.',
    'Home services', 'low', '1k_5k', 'Flexible / no rush', 'flexible', 'medium',
    'Rated medium because a budget range was specified, a timeline was specified.',
    '["Requested service: Home services"]',
    '["Company or organization name", "Phone number"]',
    'Send a personalized reply within one business day and propose a discovery call.',
    '["Could you share the name of your business?"]', '[]',
    'Hi Marcus,\n\nThanks for the details on the regrouting and re-caulking work! Would sometime next week work for an on-site look?\n\n[Your name]', false);

  insert into response_drafts (lead_id, content, created_at, updated_at, approved_at, sent_at, simulated)
  values (v_lead_id, 'Hi Marcus,\n\nThanks for the details on the regrouting and re-caulking work! Would sometime next week work for an on-site look?\n\n[Your name]',
    now() - interval '8 days 12 hours', now() - interval '8 days 8 hours', now() - interval '8 days 8 hours', now() - interval '8 days', true);

  insert into follow_ups (lead_id, due_at, note, status, created_at)
  values (v_lead_id, now() - interval '3 days', 'Check whether Marcus wants to schedule the on-site quote visit.', 'pending', now() - interval '8 days');

  insert into activities (lead_id, type, actor, message, created_at) values
    (v_lead_id, 'inquiry_received', 'system', 'Inquiry received from the public form.', now() - interval '9 days'),
    (v_lead_id, 'analysis_completed', 'system', 'AI analysis completed. Lead quality: medium.', now() - interval '8 days 22 hours'),
    (v_lead_id, 'draft_created', 'system', 'Personalized response draft created.', now() - interval '8 days 12 hours'),
    (v_lead_id, 'draft_approved', 'user', 'Draft approved by the business owner.', now() - interval '8 days 8 hours'),
    (v_lead_id, 'email_sent_simulated', 'user', 'Response sent to the customer (simulated).', now() - interval '8 days'),
    (v_lead_id, 'follow_up_scheduled', 'user', 'Follow-up scheduled.', now() - interval '8 days');

end $$;
