import { z } from 'zod'
import { MoneySchema } from '../common/MoneyTypes'

/* =========================================================
   PARTNER PROGRAMME — a reseller / integrator / distributor programme:
   levels with a discount, an application that is reviewed, a membership
   with a status and a level, a yearly level review, the company's team and,
   for distributors, the integrators that work through them.

   Generic: no product or company name; every text comes from the host.
========================================================= */

/* ─── enums ─── */

/** The application and membership lifecycle (one status per company). */
export const PartnerMembershipStatusEnum = z.enum([
  'draft',
  'submitted',
  'under_review',
  'information_requested',
  'accepted',
  'agreement_pending',
  'declined',
  'active',
  'review_due',
  'suspended',
  'ended',
])

/** What a company applies as (and how it works with the programme). */
export const PartnerApplyingAsEnum = z.enum(['integrator', 'distributor'])

/** A person's role in the partner portal (not the site role). */
export const PartnerPortalRoleEnum = z.enum(['partner_admin', 'member'])

/** A step of the programme or of the application: done, the one in progress, or still ahead. */
export const PartnerStepStateEnum = z.enum(['done', 'current', 'upcoming'])

/** The admin's level decision at a yearly review. */
export const LevelDecisionEnum = z.enum(['keep', 'up', 'down'])

/** Question kinds an application form can ask. */
export const ApplicationQuestionTypeEnum = z.enum(['text', 'textarea', 'select', 'checkbox', 'file'])

/* ─── money ─── */

/**
 * A money value: either already formatted by the host (`"$7,500"`) or `{ amount, currency }` in major units
 * (`{ amount: 7500, currency: 'USD' }`), formatted with `Intl.NumberFormat` and no decimals.
 */
export const PartnerMoneyValueSchema = z.union([z.string(), MoneySchema])

/* ─── levels ─── */

/** A requirement line of a level ("Partner agreement signed", "$7,500 · €6,900 · 250,000 TL a year"). */
export const PartnerRequirementSchema = z.object({
  id: z.string().optional(),
  label: z.string(),
  /** Optional: whether the viewing company already meets it (a check or a dash beside the line). */
  met: z.boolean().optional(),
})

export const PartnerLevelSchema = z.object({
  /** Stable key (`registered`, `certified`, `distributor`). */
  key: z.string(),
  name: z.string(),
  /** Discount in percent (30 = 30 %). */
  discount: z.number().min(0).max(100),
  /** One line under the name ("Every partner starts here"). */
  description: z.string().optional(),
  requirements: z.array(z.union([z.string(), PartnerRequirementSchema])).default([]),
  benefits: z.array(z.string()).default([]),
})

/** A short reference to a level where only its name and discount are shown. */
export const PartnerLevelRefSchema = z.object({
  key: z.string().optional(),
  name: z.string(),
  discount: z.number().min(0).max(100).optional(),
})

/* ─── steps ─── */

export const PartnerStepSchema = z.object({
  key: z.string(),
  label: z.string(),
  description: z.string().optional(),
  state: PartnerStepStateEnum.default('upcoming'),
})

/* ─── application ─── */

export const ApplicationQuestionOptionSchema = z.object({ value: z.string(), label: z.string() })

export const ApplicationQuestionSchema = z.object({
  id: z.string(),
  type: ApplicationQuestionTypeEnum,
  label: z.string(),
  hint: z.string().optional(),
  required: z.boolean().optional(),
  placeholder: z.string().optional(),
  /** `select` only. */
  options: z.array(ApplicationQuestionOptionSchema).optional(),
  /** `text` / `textarea`: the longest answer. */
  maxLength: z.number().int().positive().optional(),
  /** `file`: the accepted types (`.pdf,image/*`) and whether several files may be attached. */
  accept: z.string().optional(),
  multiple: z.boolean().optional(),
  /** Ask only companies applying as one of these (empty or absent: everyone). */
  appliesTo: z.array(PartnerApplyingAsEnum).optional(),
})

/** An answer: text, a select value, a checkbox, or the names of attached files. */
export const ApplicationAnswerSchema = z.union([z.string(), z.boolean(), z.array(z.string())])

export const ApplicationAnswersSchema = z.record(z.string(), ApplicationAnswerSchema)

/** A question from the reviewing team to the applicant. */
export const ApplicationInfoRequestSchema = z.object({
  question: z.string(),
  askedAt: z.union([z.string(), z.date()]).optional(),
  askedBy: z.string().optional(),
})

export const PartnerApplicationSchema = z.object({
  id: z.string(),
  status: PartnerMembershipStatusEnum,
  applyingAs: PartnerApplyingAsEnum,
  /** The applying company and person (shown on the admin side). */
  companyName: z.string().optional(),
  submittedBy: z.string().optional(),
  submittedAt: z.union([z.string(), z.date()]).optional(),
  reviewStartedAt: z.union([z.string(), z.date()]).optional(),
  decidedAt: z.union([z.string(), z.date()]).optional(),
  answers: ApplicationAnswersSchema.default({}),
  /** `information_requested`: the team's question. */
  infoRequest: ApplicationInfoRequestSchema.optional(),
  /** Accepted: the level it was accepted at. */
  acceptedLevel: PartnerLevelRefSchema.optional(),
  /** Declined: the reason, when the team marked it visible to the applicant. */
  declineReason: z.string().optional(),
  /** Declined: from when the company may apply again. */
  reapplyAfter: z.union([z.string(), z.date()]).optional(),
})

/** What a reviewer decides on an application. */
export const ApplicationDecisionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('accept'), levelKey: z.string() }),
  z.object({
    action: z.literal('decline'),
    reason: z.string(),
    showReason: z.boolean(),
    reapplyAfter: z.string().optional(),
  }),
  z.object({ action: z.literal('ask'), question: z.string() }),
])

/* ─── membership ─── */

export const PartnerContactSchema = z.object({
  name: z.string(),
  email: z.string().optional(),
  phone: z.string().optional(),
  avatar: z.string().nullable().optional(),
})

export const PartnerMembershipSchema = z.object({
  status: PartnerMembershipStatusEnum,
  level: PartnerLevelRefSchema,
  /** The level the company was accepted at, and when. */
  acceptedLevel: PartnerLevelRefSchema.optional(),
  acceptedAt: z.union([z.string(), z.date()]).optional(),
  memberSince: z.union([z.string(), z.date()]).optional(),
  nextReviewAt: z.union([z.string(), z.date()]).optional(),
  /** Ended: when the membership ended. */
  endedAt: z.union([z.string(), z.date()]).optional(),
  /** Suspended: the reason, when visible to the partner. */
  suspensionReason: z.string().optional(),
  accountManager: PartnerContactSchema.optional(),
})

/** One append-only history line: a status or level change. `from` / `to` are display labels. */
export const MembershipHistoryEntrySchema = z.object({
  id: z.string(),
  at: z.union([z.string(), z.date()]),
  kind: z.enum(['status', 'level']),
  from: z.string().optional(),
  to: z.string(),
  by: z.string().optional(),
  note: z.string().optional(),
})

/* ─── progress and review ─── */

/** Purchases of the last twelve months in one currency against the next level's threshold (major units). */
export const PartnerPurchaseFigureSchema = z.object({
  currency: z.string(),
  total: z.number().nonnegative(),
  /** Absent at the top level (no further threshold). */
  threshold: z.number().nonnegative().optional(),
  /** The currency's label when the code alone is not enough ("TL"). */
  label: z.string().optional(),
})

export const PartnerActivityCheckSchema = z.object({
  id: z.string(),
  label: z.string(),
  met: z.boolean(),
  hint: z.string().optional(),
})

export const PartnerCertifiedFigureSchema = z.object({
  count: z.number().int().nonnegative(),
  required: z.number().int().nonnegative().optional(),
})

export const PartnerProgressSchema = z.object({
  currentLevel: PartnerLevelRefSchema,
  /** null / absent: the top level is reached. */
  nextLevel: PartnerLevelRefSchema.nullable().optional(),
  purchases: z.array(PartnerPurchaseFigureSchema).default([]),
  certified: PartnerCertifiedFigureSchema.optional(),
  activity: z.array(PartnerActivityCheckSchema).default([]),
  /** "Last 12 months" or a concrete period, shown above the figures. */
  periodLabel: z.string().optional(),
})

/** A partner's figures for the yearly level review (admin). */
export const PartnerLevelReviewSchema = z.object({
  partnerName: z.string(),
  currentLevelKey: z.string(),
  suggestedLevelKey: z.string().optional(),
  purchases: z.array(PartnerPurchaseFigureSchema).default([]),
  certified: PartnerCertifiedFigureSchema.optional(),
  activity: z.array(PartnerActivityCheckSchema).default([]),
  periodLabel: z.string().optional(),
  reviewDueAt: z.union([z.string(), z.date()]).optional(),
})

export const LevelReviewDecisionSchema = z.object({
  decision: LevelDecisionEnum,
  /** The level the partner ends up at. */
  levelKey: z.string(),
  note: z.string(),
})

/* ─── dashboard ─── */

/** The company as its own dashboard shows it. */
export const PartnerCompanySchema = z.object({
  name: z.string(),
  /** Picture address; absent: the company's initial. */
  logo: z.string().nullable().optional(),
  /** What the company is in the programme ("Distributor"). */
  typeLabel: z.string().optional(),
  status: PartnerMembershipStatusEnum,
  country: z.string().optional(),
  website: z.string().optional(),
})

/** A partner's year. A figure the host leaves out is not shown, so nothing has to be invented. */
export const PartnerYearFiguresSchema = z.object({
  /** Won projects, this year and in all. */
  completed: z.object({ year: z.number().int().nonnegative(), total: z.number().int().nonnegative() }),
  /** Open projects, and every registration ever made. */
  open: z.object({ count: z.number().int().nonnegative(), registered: z.number().int().nonnegative() }),
  /** Renewals this year, and customer packages that end within `days`. */
  renewals: z.object({
    year: z.number().int().nonnegative(),
    ending: z.number().int().nonnegative(),
    days: z.number().int().positive(),
  }).optional(),
  /** List price less price paid, one amount per currency. */
  gain: z.object({ year: z.array(PartnerMoneyValueSchema), total: z.array(PartnerMoneyValueSchema) }).optional(),
  level: PartnerLevelRefSchema.optional(),
  memberSince: z.union([z.string(), z.date()]).optional(),
  nextReviewAt: z.union([z.string(), z.date()]).optional(),
})

/** A registered deal on the dashboard. */
export const PartnerProjectSchema = z.object({
  id: z.string(),
  customer: z.string(),
  country: z.string().optional(),
  statusLabel: z.string(),
  tone: z.enum(['success', 'info', 'warning', 'error', 'neutral', 'primary']).default('neutral'),
  date: z.union([z.string(), z.date()]),
  /** The integrator that registered it, when it is not the company itself. */
  registeredBy: z.string().optional(),
})

/** A customer's package that ends soon. */
export const PartnerRenewalSchema = z.object({
  id: z.string(),
  packageName: z.string(),
  /** The end of its code, never the whole code. */
  codeHint: z.string().optional(),
  endsAt: z.union([z.string(), z.date()]),
})

/* ─── people ─── */

export const PartnerPersonSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: PartnerPortalRoleEnum,
  /** When the person was certified (absent: not certified). */
  certifiedAt: z.union([z.string(), z.date()]).optional(),
  /** The course or certificate name. */
  certification: z.string().optional(),
  avatar: z.string().nullable().optional(),
})

/** An integrator working through a distributor. */
export const PartnerIntegratorSchema = z.object({
  id: z.string(),
  name: z.string(),
  level: PartnerLevelRefSchema.optional(),
  status: PartnerMembershipStatusEnum,
  openRegistrations: z.number().int().nonnegative().default(0),
  country: z.string().optional(),
  /** The discount the distributor passes on (its own record). */
  passedOnDiscount: z.number().min(0).max(100).optional(),
})

/* ─── types ─── */

export type PartnerMembershipStatus = z.infer<typeof PartnerMembershipStatusEnum>
export type PartnerApplyingAs = z.infer<typeof PartnerApplyingAsEnum>
export type PartnerPortalRole = z.infer<typeof PartnerPortalRoleEnum>
export type PartnerStepState = z.infer<typeof PartnerStepStateEnum>
export type LevelDecision = z.infer<typeof LevelDecisionEnum>
export type ApplicationQuestionType = z.infer<typeof ApplicationQuestionTypeEnum>
export type PartnerMoneyValue = z.infer<typeof PartnerMoneyValueSchema>
export type PartnerRequirement = z.infer<typeof PartnerRequirementSchema>
export type PartnerLevel = z.input<typeof PartnerLevelSchema>
export type PartnerLevelRef = z.infer<typeof PartnerLevelRefSchema>
export type PartnerStep = z.input<typeof PartnerStepSchema>
export type ApplicationQuestionOption = z.infer<typeof ApplicationQuestionOptionSchema>
export type ApplicationQuestion = z.infer<typeof ApplicationQuestionSchema>
export type ApplicationAnswer = z.infer<typeof ApplicationAnswerSchema>
export type ApplicationAnswers = z.infer<typeof ApplicationAnswersSchema>
export type ApplicationInfoRequest = z.infer<typeof ApplicationInfoRequestSchema>
export type PartnerApplication = z.input<typeof PartnerApplicationSchema>
export type ApplicationDecision = z.infer<typeof ApplicationDecisionSchema>
export type PartnerContact = z.infer<typeof PartnerContactSchema>
export type PartnerMembership = z.infer<typeof PartnerMembershipSchema>
export type MembershipHistoryEntry = z.infer<typeof MembershipHistoryEntrySchema>
export type PartnerPurchaseFigure = z.infer<typeof PartnerPurchaseFigureSchema>
export type PartnerActivityCheck = z.infer<typeof PartnerActivityCheckSchema>
export type PartnerCertifiedFigure = z.infer<typeof PartnerCertifiedFigureSchema>
export type PartnerProgress = z.input<typeof PartnerProgressSchema>
export type PartnerLevelReview = z.input<typeof PartnerLevelReviewSchema>
export type LevelReviewDecision = z.infer<typeof LevelReviewDecisionSchema>
export type PartnerPerson = z.infer<typeof PartnerPersonSchema>
export type PartnerIntegrator = z.input<typeof PartnerIntegratorSchema>
export type PartnerCompany = z.infer<typeof PartnerCompanySchema>
export type PartnerYearFigures = z.infer<typeof PartnerYearFiguresSchema>
export type PartnerProject = z.input<typeof PartnerProjectSchema>
export type PartnerRenewal = z.infer<typeof PartnerRenewalSchema>
