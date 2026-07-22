import type { Activity, AIAnalysisResult, FollowUp, Lead, ResponseDraft } from "@/lib/schemas";

// All names, companies, and figures below are fictional demonstration data
// invented for this MVP. None represent real people, businesses, or results.

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}
function daysAgo(days: number): string {
  return hoursAgo(days * 24);
}

export interface SeedBundle {
  lead: Lead;
  analysis: AIAnalysisResult | null;
  draft: ResponseDraft | null;
  followUps: FollowUp[];
  activities: Activity[];
}

let activityCounter = 0;
function activity(
  leadId: string,
  type: Activity["type"],
  actor: Activity["actor"],
  message: string,
  createdAt: string,
): Activity {
  activityCounter += 1;
  return { id: `act_${activityCounter}`, leadId, type, actor, message, createdAt };
}

export function buildSeedData(): SeedBundle[] {
  const bundles: SeedBundle[] = [];

  // 1. Brand new, unanalyzed lead (top of funnel).
  {
    const id = "ld_001";
    const createdAt = hoursAgo(1);
    bundles.push({
      lead: {
        id,
        createdAt,
        updatedAt: createdAt,
        status: "new",
        fullName: "Sophie Tran",
        email: "sophie.tran@example.com",
        company: null,
        phone: null,
        serviceRequested: "Photography",
        budgetRange: "$1,000 - $5,000",
        timeline: "Within 1 month",
        message:
          "Hi! I'm getting married in the spring and I'm looking for someone to shoot the ceremony and reception. I love candid, documentary-style photos rather than posed ones. Do you have availability and could you share some pricing packages?",
        consentGiven: true,
      },
      analysis: null,
      draft: null,
      followUps: [],
      activities: [
        activity(id, "inquiry_received", "system", "Inquiry received from the public form.", createdAt),
      ],
    });
  }

  // 2. Vague inquiry missing important information.
  {
    const id = "ld_002";
    const createdAt = daysAgo(1);
    const analyzedAt = hoursAgo(23);
    const analysis: AIAnalysisResult = {
      summary:
        "Jordan Blake is requesting consulting with a budget of not sure yet and a timeline of not sure yet.",
      requestedService: "Consulting",
      urgency: "low",
      budgetCategory: "unspecified",
      timeline: "Not sure yet",
      timelineCategory: "unspecified",
      leadQuality: "low",
      leadQualityReason: "Rated low because key qualifying details are still missing.",
      extractedDetails: [
        "Requested service: Consulting",
        "Estimated budget: Not sure yet",
        "Desired timeline: Not sure yet",
        'In their own words: "Hey, was wondering if you do consulting."',
      ],
      missingInformation: [
        "Company or organization name",
        "Phone number",
        "A concrete budget range",
        "A target timeline",
      ],
      recommendedNextAction:
        "Send the suggested clarifying questions before committing to a quote or timeline.",
      suggestedFollowUpQuestions: [
        "What budget range are you working with for this project?",
        "Is there a target start date or deadline we should plan around?",
        "Could you share the name of your business?",
        "What does success look like for you with consulting?",
      ],
      riskFlags: ["The message is very short, which limits how confidently this lead can be qualified."],
      responseDraft:
        "Hi Jordan,\n\nThanks so much for reaching out about consulting!\nI've had a look at your message and would love to help. To make sure I put together the right plan for you, could you share company or organization name, phone number, a concrete budget range and a target timeline?\n\nIn the meantime, would you be open to a short call this week to talk through the details?\n\nLooking forward to hearing from you,\n[Your name]",
      isFallback: false,
    };
    bundles.push({
      lead: {
        id,
        createdAt,
        updatedAt: analyzedAt,
        status: "analyzed",
        fullName: "Jordan Blake",
        email: "jordan.blake@example.com",
        company: null,
        phone: null,
        serviceRequested: "Consulting",
        budgetRange: "Not sure yet",
        timeline: "Not sure yet",
        message: "Hey, was wondering if you do consulting.",
        consentGiven: true,
      },
      analysis,
      draft: null,
      followUps: [],
      activities: [
        activity(id, "inquiry_received", "system", "Inquiry received from the public form.", createdAt),
        activity(id, "analysis_started", "system", "AI analysis started.", hoursAgo(23.1)),
        activity(
          id,
          "analysis_completed",
          "system",
          "AI analysis completed using the demo simulator. Lead quality: low.",
          analyzedAt,
        ),
      ],
    });
  }

  // 3. Urgent automation inquiry, drafted and awaiting approval.
  {
    const id = "ld_003";
    const createdAt = daysAgo(2);
    const analyzedAt = daysAgo(2) + "";
    const draftCreatedAt = hoursAgo(47);
    const analysis: AIAnalysisResult = {
      summary:
        "Devon Cruz is requesting software / automation with a budget of $15,000 - $50,000 and a timeline of immediately.",
      requestedService: "Software / automation",
      urgency: "high",
      budgetCategory: "15k_50k",
      timeline: "Immediately",
      timelineCategory: "immediate",
      leadQuality: "high",
      leadQualityReason:
        "Rated high because the message is detailed, a company name was provided, a phone number was provided, a budget range was specified, a timeline was specified.",
      extractedDetails: [
        "Requested service: Software / automation",
        "Estimated budget: $15,000 - $50,000",
        "Desired timeline: Immediately",
        "Company: Cruz Logistics Group",
        'In their own words: "Our order-intake spreadsheet process broke down this week and we are manually re-entering data across three systems, so this is urgent for us."',
      ],
      missingInformation: [],
      recommendedNextAction: "Respond within a few hours and offer to schedule a call this week.",
      suggestedFollowUpQuestions: [
        "What does success look like for you with software / automation?",
        "Which three systems currently need manual re-entry?",
        "Who on your team would be the main point of contact for this project?",
      ],
      riskFlags: [],
      responseDraft:
        "Hi Devon,\n\nThanks so much for reaching out about software / automation! Based on what you've shared, this looks like a great fit for what we do.\nI've had a look at your message and would love to help.\n\nIn the meantime, would you be open to a short call this week to talk through the details?\n\nLooking forward to hearing from you,\n[Your name]",
      isFallback: false,
    };
    const draft: ResponseDraft = {
      id: "draft_003",
      leadId: id,
      content: analysis.responseDraft,
      createdAt: draftCreatedAt,
      updatedAt: draftCreatedAt,
      approvedAt: null,
      sentAt: null,
      simulated: false,
    };
    bundles.push({
      lead: {
        id,
        createdAt,
        updatedAt: draftCreatedAt,
        status: "awaiting_approval",
        fullName: "Devon Cruz",
        email: "devon.cruz@example.com",
        company: "Cruz Logistics Group",
        phone: "+1 (555) 201-4487",
        serviceRequested: "Software / automation",
        budgetRange: "$15,000 - $50,000",
        timeline: "Immediately",
        message:
          "Our order-intake spreadsheet process broke down this week and we are manually re-entering data across three systems, so this is urgent for us. We need someone to help automate our order intake and inventory sync. Budget is flexible within reason - we just need this fixed fast.",
        consentGiven: true,
      },
      analysis,
      draft,
      followUps: [],
      activities: [
        activity(id, "inquiry_received", "system", "Inquiry received from the public form.", createdAt),
        activity(id, "analysis_started", "system", "AI analysis started.", daysAgo(2)),
        activity(
          id,
          "analysis_completed",
          "system",
          "AI analysis completed using the demo simulator. Lead quality: high.",
          hoursAgo(47.5),
        ),
        activity(id, "draft_created", "system", "Personalized response draft created.", draftCreatedAt),
      ],
    });
    void analyzedAt;
  }

  // 4. High-quality website inquiry, already responded to.
  {
    const id = "ld_004";
    const createdAt = daysAgo(5);
    const draftCreatedAt = daysAgo(4);
    const approvedAt = daysAgo(4);
    const sentAt = daysAgo(4);
    const analysis: AIAnalysisResult = {
      summary:
        "Amara Whitfield is requesting website design with a budget of $5,000 - $15,000 and a timeline of within 1 month.",
      requestedService: "Website design",
      urgency: "medium",
      budgetCategory: "5k_15k",
      timeline: "Within 1 month",
      timelineCategory: "within_1_month",
      leadQuality: "high",
      leadQualityReason:
        "Rated high because the message is detailed, a company name was provided, a phone number was provided, a budget range was specified, a timeline was specified.",
      extractedDetails: [
        "Requested service: Website design",
        "Estimated budget: $5,000 - $15,000",
        "Desired timeline: Within 1 month",
        "Company: Whitfield & Co. Interiors",
        'In their own words: "Our current site does not work well on mobile and it is costing us bookings."',
      ],
      missingInformation: [],
      recommendedNextAction:
        "Send a personalized reply within one business day and propose a discovery call.",
      suggestedFollowUpQuestions: [
        "What does success look like for you with website design?",
        "Do you have brand guidelines or a style guide we should follow?",
        "Who will be providing photography and copy for the new site?",
      ],
      riskFlags: [],
      responseDraft:
        "Hi Amara,\n\nThanks so much for reaching out about website design! Based on what you've shared, this looks like a great fit for what we do.\nI've had a look at your message and would love to help.\n\nIn the meantime, would you be open to a short call this week to talk through the details?\n\nLooking forward to hearing from you,\n[Your name]",
      isFallback: false,
    };
    const draft: ResponseDraft = {
      id: "draft_004",
      leadId: id,
      content:
        "Hi Amara,\n\nThanks so much for reaching out about a new website for Whitfield & Co. Interiors! A mobile-friendly redesign focused on bookings sounds very achievable within a month.\n\nWould Thursday afternoon work for a 20-minute call to walk through your goals and current site?\n\nLooking forward to it,\n[Your name]",
      createdAt: draftCreatedAt,
      updatedAt: approvedAt,
      approvedAt,
      sentAt,
      simulated: true,
    };
    bundles.push({
      lead: {
        id,
        createdAt,
        updatedAt: sentAt,
        status: "response_sent",
        fullName: "Amara Whitfield",
        email: "amara.whitfield@example.com",
        company: "Whitfield & Co. Interiors",
        phone: "+1 (555) 340-7712",
        serviceRequested: "Website design",
        budgetRange: "$5,000 - $15,000",
        timeline: "Within 1 month",
        message:
          "Our current site does not work well on mobile and it is costing us bookings. We would like a redesign that looks great on phones and makes it easy for clients to request a consultation. We are hoping to launch within the next month if possible.",
        consentGiven: true,
      },
      analysis,
      draft,
      followUps: [],
      activities: [
        activity(id, "inquiry_received", "system", "Inquiry received from the public form.", createdAt),
        activity(id, "analysis_started", "system", "AI analysis started.", daysAgo(5)),
        activity(
          id,
          "analysis_completed",
          "system",
          "AI analysis completed using the demo simulator. Lead quality: high.",
          daysAgo(4.9),
        ),
        activity(id, "draft_created", "system", "Personalized response draft created.", draftCreatedAt),
        activity(
          id,
          "draft_edited",
          "user",
          "Draft edited by the business owner before approval.",
          daysAgo(4.1),
        ),
        activity(id, "draft_approved", "user", "Draft approved by the business owner.", approvedAt),
        activity(
          id,
          "email_sent_simulated",
          "user",
          "Response sent to the customer (simulated - no email provider configured).",
          sentAt,
        ),
      ],
    });
  }

  // 5. Awaiting response approval (second example, different profile).
  {
    const id = "ld_005";
    const createdAt = daysAgo(1.5);
    const draftCreatedAt = hoursAgo(30);
    const analysis: AIAnalysisResult = {
      summary:
        "Priya Nair is requesting marketing services with a budget of $1,000 - $5,000 and a timeline of 1-3 months.",
      requestedService: "Marketing services",
      urgency: "low",
      budgetCategory: "1k_5k",
      timeline: "1-3 months",
      timelineCategory: "one_to_three_months",
      leadQuality: "medium",
      leadQualityReason: "Rated medium because a budget range was specified, a timeline was specified.",
      extractedDetails: [
        "Requested service: Marketing services",
        "Estimated budget: $1,000 - $5,000",
        "Desired timeline: 1-3 months",
        'In their own words: "We are a small bakery and want to grow our Instagram and local search presence."',
      ],
      missingInformation: ["Company or organization name", "Phone number"],
      recommendedNextAction:
        "Send a personalized reply within one business day and propose a discovery call.",
      suggestedFollowUpQuestions: [
        "What budget range are you working with for this project?",
        "Could you share the name of your business?",
        "What does success look like for you with marketing services?",
      ],
      riskFlags: [],
      responseDraft:
        "Hi Priya,\n\nThanks so much for reaching out about marketing services!\nI've had a look at your message and would love to help. To make sure I put together the right plan for you, could you share company or organization name and phone number?\n\nIn the meantime, would you be open to a short call this week to talk through the details?\n\nLooking forward to hearing from you,\n[Your name]",
      isFallback: false,
    };
    const draft: ResponseDraft = {
      id: "draft_005",
      leadId: id,
      content: analysis.responseDraft,
      createdAt: draftCreatedAt,
      updatedAt: draftCreatedAt,
      approvedAt: null,
      sentAt: null,
      simulated: false,
    };
    bundles.push({
      lead: {
        id,
        createdAt,
        updatedAt: draftCreatedAt,
        status: "awaiting_approval",
        fullName: "Priya Nair",
        email: "priya.nair@example.com",
        company: null,
        phone: null,
        serviceRequested: "Marketing services",
        budgetRange: "$1,000 - $5,000",
        timeline: "1-3 months",
        message:
          "We are a small bakery and want to grow our Instagram and local search presence. Not sure what's realistic on our budget but would love some guidance.",
        consentGiven: true,
      },
      analysis,
      draft,
      followUps: [],
      activities: [
        activity(id, "inquiry_received", "system", "Inquiry received from the public form.", createdAt),
        activity(id, "analysis_started", "system", "AI analysis started.", daysAgo(1.49)),
        activity(
          id,
          "analysis_completed",
          "system",
          "AI analysis completed using the demo simulator. Lead quality: medium.",
          hoursAgo(30.2),
        ),
        activity(id, "draft_created", "system", "Personalized response draft created.", draftCreatedAt),
      ],
    });
  }

  // 6. Response approved, not yet sent.
  {
    const id = "ld_006";
    const createdAt = daysAgo(3);
    const draftCreatedAt = daysAgo(2.5);
    const approvedAt = hoursAgo(20);
    const analysis: AIAnalysisResult = {
      summary:
        "Elena Voss is requesting consulting with a budget of over $50,000 and a timeline of within 1 month.",
      requestedService: "Consulting",
      urgency: "medium",
      budgetCategory: "over_50k",
      timeline: "Within 1 month",
      timelineCategory: "within_1_month",
      leadQuality: "high",
      leadQualityReason:
        "Rated high because the message is detailed, a company name was provided, a phone number was provided, a budget range was specified, a timeline was specified.",
      extractedDetails: [
        "Requested service: Consulting",
        "Estimated budget: Over $50,000",
        "Desired timeline: Within 1 month",
        "Company: Voss & Partners",
        'In their own words: "We are restructuring our operations team and need outside guidance to avoid costly mistakes."',
      ],
      missingInformation: [],
      recommendedNextAction:
        "Send a personalized reply within one business day and propose a discovery call.",
      suggestedFollowUpQuestions: [
        "What does success look like for you with consulting?",
        "Who else on your leadership team would be involved?",
      ],
      riskFlags: [],
      responseDraft:
        "Hi Elena,\n\nThanks so much for reaching out about consulting! Based on what you've shared, this looks like a great fit for what we do.\nI've had a look at your message and would love to help.\n\nIn the meantime, would you be open to a short call this week to talk through the details?\n\nLooking forward to hearing from you,\n[Your name]",
      isFallback: false,
    };
    const draft: ResponseDraft = {
      id: "draft_006",
      leadId: id,
      content: analysis.responseDraft,
      createdAt: draftCreatedAt,
      updatedAt: approvedAt,
      approvedAt,
      sentAt: null,
      simulated: false,
    };
    bundles.push({
      lead: {
        id,
        createdAt,
        updatedAt: approvedAt,
        status: "response_approved",
        fullName: "Elena Voss",
        email: "elena.voss@example.com",
        company: "Voss & Partners",
        phone: "+1 (555) 662-9034",
        serviceRequested: "Consulting",
        budgetRange: "Over $50,000",
        timeline: "Within 1 month",
        message:
          "We are restructuring our operations team and need outside guidance to avoid costly mistakes. Looking for someone who has done this before in a similar-sized company.",
        consentGiven: true,
      },
      analysis,
      draft,
      followUps: [],
      activities: [
        activity(id, "inquiry_received", "system", "Inquiry received from the public form.", createdAt),
        activity(id, "analysis_started", "system", "AI analysis started.", daysAgo(3)),
        activity(
          id,
          "analysis_completed",
          "system",
          "AI analysis completed using the demo simulator. Lead quality: high.",
          daysAgo(2.9),
        ),
        activity(id, "draft_created", "system", "Personalized response draft created.", draftCreatedAt),
        activity(id, "draft_approved", "user", "Draft approved by the business owner.", approvedAt),
      ],
    });
  }

  // 7. Response sent, with an overdue follow-up.
  {
    const id = "ld_007";
    const createdAt = daysAgo(9);
    const draftCreatedAt = daysAgo(8.5);
    const approvedAt = daysAgo(8.3);
    const sentAt = daysAgo(8);
    const followUpCreatedAt = daysAgo(8);
    const analysis: AIAnalysisResult = {
      summary:
        "Marcus Ellison is requesting home services with a budget of $1,000 - $5,000 and a timeline of flexible / no rush.",
      requestedService: "Home services",
      urgency: "low",
      budgetCategory: "1k_5k",
      timeline: "Flexible / no rush",
      timelineCategory: "flexible",
      leadQuality: "medium",
      leadQualityReason: "Rated medium because a budget range was specified, a timeline was specified.",
      extractedDetails: [
        "Requested service: Home services",
        "Estimated budget: $1,000 - $5,000",
        "Desired timeline: Flexible / no rush",
        'In their own words: "Looking to get a quote for regrouting a bathroom and re-caulking the kitchen."',
      ],
      missingInformation: ["Company or organization name", "Phone number"],
      recommendedNextAction:
        "Send a personalized reply within one business day and propose a discovery call.",
      suggestedFollowUpQuestions: ["Could you share the name of your business?"],
      riskFlags: [],
      responseDraft:
        "Hi Marcus,\n\nThanks so much for reaching out about home services!\nI've had a look at your message and would love to help.\n\nIn the meantime, would you be open to a short call this week to talk through the details?\n\nLooking forward to hearing from you,\n[Your name]",
      isFallback: false,
    };
    const draft: ResponseDraft = {
      id: "draft_007",
      leadId: id,
      content:
        "Hi Marcus,\n\nThanks for the details on the regrouting and re-caulking work! I'd like to come by for a quick on-site look before quoting - would sometime next week work?\n\nBest,\n[Your name]",
      createdAt: draftCreatedAt,
      updatedAt: approvedAt,
      approvedAt,
      sentAt,
      simulated: true,
    };
    bundles.push({
      lead: {
        id,
        createdAt,
        updatedAt: sentAt,
        status: "response_sent",
        fullName: "Marcus Ellison",
        email: "marcus.ellison@example.com",
        company: null,
        phone: null,
        serviceRequested: "Home services",
        budgetRange: "$1,000 - $5,000",
        timeline: "Flexible / no rush",
        message:
          "Looking to get a quote for regrouting a bathroom and re-caulking the kitchen. No rush on timing.",
        consentGiven: true,
      },
      analysis,
      draft,
      followUps: [
        {
          id: "fu_007_1",
          leadId: id,
          dueAt: daysAgo(3),
          note: "Check whether Marcus wants to schedule the on-site quote visit.",
          status: "pending",
          createdAt: followUpCreatedAt,
          completedAt: null,
        },
      ],
      activities: [
        activity(id, "inquiry_received", "system", "Inquiry received from the public form.", createdAt),
        activity(id, "analysis_started", "system", "AI analysis started.", daysAgo(9)),
        activity(
          id,
          "analysis_completed",
          "system",
          "AI analysis completed using the demo simulator. Lead quality: medium.",
          daysAgo(8.9),
        ),
        activity(id, "draft_created", "system", "Personalized response draft created.", draftCreatedAt),
        activity(
          id,
          "draft_edited",
          "user",
          "Draft edited by the business owner before approval.",
          daysAgo(8.4),
        ),
        activity(id, "draft_approved", "user", "Draft approved by the business owner.", approvedAt),
        activity(
          id,
          "email_sent_simulated",
          "user",
          "Response sent to the customer (simulated - no email provider configured).",
          sentAt,
        ),
        activity(
          id,
          "follow_up_scheduled",
          "user",
          "Follow-up scheduled for " + new Date(daysAgo(3)).toLocaleDateString() + ".",
          followUpCreatedAt,
        ),
      ],
    });
  }

  // 8. Qualified lead.
  {
    const id = "ld_008";
    const createdAt = daysAgo(12);
    const sentAt = daysAgo(11);
    const qualifiedAt = daysAgo(6);
    const analysis: AIAnalysisResult = {
      summary:
        "Tom Alvarez is requesting cleaning services with a budget of $1,000 - $5,000 and a timeline of within 1 month.",
      requestedService: "Cleaning services",
      urgency: "medium",
      budgetCategory: "1k_5k",
      timeline: "Within 1 month",
      timelineCategory: "within_1_month",
      leadQuality: "high",
      leadQualityReason:
        "Rated high because the message is detailed, a company name was provided, a phone number was provided, a budget range was specified, a timeline was specified.",
      extractedDetails: [
        "Requested service: Cleaning services",
        "Estimated budget: $1,000 - $5,000",
        "Desired timeline: Within 1 month",
        "Company: Alvarez Family Dentistry",
      ],
      missingInformation: [],
      recommendedNextAction:
        "Send a personalized reply within one business day and propose a discovery call.",
      suggestedFollowUpQuestions: ["How many rooms or square footage need regular service?"],
      riskFlags: [],
      responseDraft:
        "Hi Tom,\n\nThanks so much for reaching out about cleaning services! Based on what you've shared, this looks like a great fit for what we do.\n\nLooking forward to hearing from you,\n[Your name]",
      isFallback: false,
    };
    const draft: ResponseDraft = {
      id: "draft_008",
      leadId: id,
      content: analysis.responseDraft,
      createdAt: daysAgo(11.5),
      updatedAt: daysAgo(11.2),
      approvedAt: daysAgo(11.2),
      sentAt,
      simulated: true,
    };
    bundles.push({
      lead: {
        id,
        createdAt,
        updatedAt: qualifiedAt,
        status: "qualified",
        fullName: "Tom Alvarez",
        email: "tom.alvarez@example.com",
        company: "Alvarez Family Dentistry",
        phone: "+1 (555) 118-2290",
        serviceRequested: "Cleaning services",
        budgetRange: "$1,000 - $5,000",
        timeline: "Within 1 month",
        message: "We need a recurring evening cleaning service for our dental office, 3 times a week.",
        consentGiven: true,
      },
      analysis,
      draft,
      followUps: [
        {
          id: "fu_008_1",
          leadId: id,
          dueAt: daysAgo(9),
          note: "Confirm contract start date.",
          status: "completed",
          createdAt: daysAgo(11),
          completedAt: daysAgo(9),
        },
      ],
      activities: [
        activity(id, "inquiry_received", "system", "Inquiry received from the public form.", createdAt),
        activity(
          id,
          "analysis_completed",
          "system",
          "AI analysis completed using the demo simulator. Lead quality: high.",
          daysAgo(11.8),
        ),
        activity(id, "draft_created", "system", "Personalized response draft created.", daysAgo(11.5)),
        activity(id, "draft_approved", "user", "Draft approved by the business owner.", daysAgo(11.2)),
        activity(
          id,
          "email_sent_simulated",
          "user",
          "Response sent to the customer (simulated - no email provider configured).",
          sentAt,
        ),
        activity(
          id,
          "follow_up_scheduled",
          "user",
          "Follow-up scheduled for " + new Date(daysAgo(9)).toLocaleDateString() + ".",
          daysAgo(11),
        ),
        activity(id, "follow_up_completed", "user", "Follow-up marked complete.", daysAgo(9)),
        activity(id, "status_changed", "user", "Lead marked as qualified.", qualifiedAt),
      ],
    });
  }

  // 9. Closed lead (full lifecycle, for a terminal-state example).
  {
    const id = "ld_009";
    const createdAt = daysAgo(20);
    const sentAt = daysAgo(19);
    const closedAt = daysAgo(14);
    const analysis: AIAnalysisResult = {
      summary:
        "Grace Whitman is requesting cleaning services with a budget of under $1,000 and a timeline of immediately.",
      requestedService: "Cleaning services",
      urgency: "high",
      budgetCategory: "under_1k",
      timeline: "Immediately",
      timelineCategory: "immediate",
      leadQuality: "low",
      leadQualityReason: "Rated low because key qualifying details are still missing.",
      extractedDetails: [
        "Requested service: Cleaning services",
        "Estimated budget: Under $1,000",
        "Desired timeline: Immediately",
      ],
      missingInformation: ["Company or organization name", "Phone number"],
      recommendedNextAction: "Respond within a few hours and offer to schedule a call this week.",
      suggestedFollowUpQuestions: ["What size is the space that needs cleaning?"],
      riskFlags: [],
      responseDraft:
        "Hi Grace,\n\nThanks so much for reaching out about cleaning services!\n\nLooking forward to hearing from you,\n[Your name]",
      isFallback: false,
    };
    const draft: ResponseDraft = {
      id: "draft_009",
      leadId: id,
      content: analysis.responseDraft,
      createdAt: daysAgo(19.5),
      updatedAt: daysAgo(19.2),
      approvedAt: daysAgo(19.2),
      sentAt,
      simulated: true,
    };
    bundles.push({
      lead: {
        id,
        createdAt,
        updatedAt: closedAt,
        status: "closed",
        fullName: "Grace Whitman",
        email: "grace.whitman@example.com",
        company: null,
        phone: null,
        serviceRequested: "Cleaning services",
        budgetRange: "Under $1,000",
        timeline: "Immediately",
        message: "Need a one-time deep clean this weekend if possible, budget is tight.",
        consentGiven: true,
      },
      analysis,
      draft,
      followUps: [],
      activities: [
        activity(id, "inquiry_received", "system", "Inquiry received from the public form.", createdAt),
        activity(
          id,
          "analysis_completed",
          "system",
          "AI analysis completed using the demo simulator. Lead quality: low.",
          daysAgo(19.8),
        ),
        activity(id, "draft_created", "system", "Personalized response draft created.", daysAgo(19.5)),
        activity(id, "draft_approved", "user", "Draft approved by the business owner.", daysAgo(19.2)),
        activity(
          id,
          "email_sent_simulated",
          "user",
          "Response sent to the customer (simulated - no email provider configured).",
          sentAt,
        ),
        activity(
          id,
          "status_changed",
          "user",
          "Lead closed - budget did not align with services offered.",
          closedAt,
        ),
      ],
    });
  }

  return bundles;
}
