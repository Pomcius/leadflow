import { z } from "zod";
import {
  ACTIVITY_ACTORS,
  ACTIVITY_TYPES,
  BUDGET_CATEGORIES,
  FOLLOW_UP_STATUSES,
  LEAD_STATUSES,
  LEAD_QUALITY_LEVELS,
  TIMELINE_CATEGORIES,
  URGENCY_LEVELS,
} from "@/lib/constants";

/**
 * Public inquiry submission schema.
 *
 * `honeypot` must always arrive empty - it is a hidden field real visitors
 * never see or fill in. `consent` must be explicitly true; we never assume
 * consent by omission.
 */
export const InquiryInputSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(120, "Name is too long."),
  email: z.string().trim().email("Enter a valid email address.").max(200),
  company: z.string().trim().max(160).optional().or(z.literal("")),
  phone: z
    .string()
    .trim()
    .max(40)
    .regex(/^[0-9+\-()\s.]*$/, "Enter a valid phone number.")
    .optional()
    .or(z.literal("")),
  serviceRequested: z.string().trim().min(2, "Select or describe the service you need.").max(120),
  budgetRange: z.string().trim().min(1, "Select an estimated budget.").max(60),
  timeline: z.string().trim().min(1, "Select a desired timeline.").max(60),
  message: z
    .string()
    .trim()
    .min(20, "Please add a few more details (at least 20 characters).")
    .max(4000, "Message is too long (4000 characters max)."),
  consent: z.literal(true, {
    message: "You must consent to be contacted about this inquiry.",
  }),
  // No length constraint here on purpose: a filled honeypot must still pass
  // schema validation so the API route can pretend success and silently
  // discard it (see app/api/inquiries/route.ts), rather than returning a
  // distinguishing validation error that would teach bots which field to
  // leave blank.
  honeypot: z.string().max(4000).optional().default(""),
});
export type InquiryInput = z.infer<typeof InquiryInputSchema>;

/**
 * Structured AI analysis output. The AI's only job is to fill this shape -
 * it never receives instructions to take actions, only to classify and
 * summarize. See lib/ai/prompt.ts for the prompt-injection-resistant framing.
 */
export const AIAnalysisSchema = z.object({
  summary: z.string().trim().min(1).max(600),
  requestedService: z.string().trim().min(1).max(160),
  urgency: z.enum(URGENCY_LEVELS),
  budgetCategory: z.enum(BUDGET_CATEGORIES),
  timeline: z.string().trim().min(1).max(120),
  timelineCategory: z.enum(TIMELINE_CATEGORIES),
  leadQuality: z.enum(LEAD_QUALITY_LEVELS),
  leadQualityReason: z.string().trim().min(1).max(400),
  extractedDetails: z.array(z.string().trim().min(1).max(240)).max(12),
  missingInformation: z.array(z.string().trim().min(1).max(240)).max(12),
  recommendedNextAction: z.string().trim().min(1).max(300),
  suggestedFollowUpQuestions: z.array(z.string().trim().min(1).max(240)).max(8),
  riskFlags: z.array(z.string().trim().min(1).max(240)).max(8),
  responseDraft: z.string().trim().min(1).max(3000),
  isFallback: z.boolean().default(false),
});
export type AIAnalysisResult = z.infer<typeof AIAnalysisSchema>;

export const ActivityTypeSchema = z.enum(ACTIVITY_TYPES);
export const ActivityActorSchema = z.enum(ACTIVITY_ACTORS);

export const ActivitySchema = z.object({
  id: z.string(),
  leadId: z.string(),
  type: ActivityTypeSchema,
  actor: ActivityActorSchema,
  message: z.string(),
  createdAt: z.string(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});
export type Activity = z.infer<typeof ActivitySchema>;

export const FollowUpStatusSchema = z.enum(FOLLOW_UP_STATUSES);

export const FollowUpSchema = z.object({
  id: z.string(),
  leadId: z.string(),
  dueAt: z.string(),
  note: z.string().max(400),
  status: FollowUpStatusSchema,
  createdAt: z.string(),
  completedAt: z.string().nullable(),
});
export type FollowUp = z.infer<typeof FollowUpSchema>;

export const ResponseDraftSchema = z.object({
  id: z.string(),
  leadId: z.string(),
  content: z.string().max(3000),
  createdAt: z.string(),
  updatedAt: z.string(),
  approvedAt: z.string().nullable(),
  sentAt: z.string().nullable(),
  simulated: z.boolean(),
});
export type ResponseDraft = z.infer<typeof ResponseDraftSchema>;

export const LeadStatusSchema = z.enum(LEAD_STATUSES);
export type LeadStatus = z.infer<typeof LeadStatusSchema>;

export const LeadSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  status: LeadStatusSchema,
  fullName: z.string(),
  email: z.string(),
  company: z.string().nullable(),
  phone: z.string().nullable(),
  serviceRequested: z.string(),
  budgetRange: z.string(),
  timeline: z.string(),
  message: z.string(),
  consentGiven: z.boolean(),
});
export type Lead = z.infer<typeof LeadSchema>;

/** Full lead aggregate as shown in the dashboard, including related records. */
export const LeadWithRelationsSchema = LeadSchema.extend({
  analysis: AIAnalysisSchema.nullable(),
  draft: ResponseDraftSchema.nullable(),
  followUps: z.array(FollowUpSchema),
  activities: z.array(ActivitySchema),
  effectiveStatus: LeadStatusSchema,
});
export type LeadWithRelations = z.infer<typeof LeadWithRelationsSchema>;

export const ScheduleFollowUpInputSchema = z.object({
  dueAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid date."),
  note: z.string().trim().max(400).optional().default(""),
});

export const UpdateDraftInputSchema = z.object({
  content: z.string().trim().min(1, "Draft cannot be empty.").max(3000),
});

export const FollowUpActionInputSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("complete") }),
  z.object({
    action: z.literal("reschedule"),
    dueAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid date."),
  }),
]);

export const LeadStatusActionInputSchema = z.object({
  action: z.enum(["qualify", "close", "archive"]),
});
