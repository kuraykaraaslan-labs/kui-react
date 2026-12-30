import { z } from 'zod'
import { MoneySchema } from '../common/MoneyTypes'

/* =========================================================
   CRM — the memory of people and companies: the directory (records with
   an owner, tags and key facts), leads, deals in pipelines, activities on
   one timeline, tasks, merges, segments, the consent ledger, service cases
   and the dashboard figures.

   Generic: no product, site or company name; every text comes from the
   host (`messages`) with English defaults. Admin screens, ported to
   WordPress admin pages by kui-wordpress-saas `kui-crm`.

   Partner scope (owner RD-13 … RD-16): a partner (distributor) sees only
   the records it added; a partner's delete hides the record from that
   partner only, and staff see it with a "removed by <partner>" badge.
========================================================= */

/* ─── shared ─── */

export const CrmToneEnum = z.enum(['neutral', 'primary', 'success', 'warning', 'error', 'info'])

/** A staff user who owns a record, a deal, a lead or a task. */
export const CrmOwnerSchema = z.object({
  id: z.string(),
  name: z.string(),
  avatar: z.string().nullable().optional(),
})

export const CrmTagSchema = z.object({
  id: z.string(),
  label: z.string(),
  tone: CrmToneEnum.optional(),
})

/** One key fact on a record header ("Country: Netherlands", "Lifetime value: €48,200"). */
export const CrmFactSchema = z.object({
  id: z.string(),
  label: z.string(),
  value: z.string(),
  /** Makes the value a link (a website, a mailto:, an order list). */
  href: z.string().optional(),
})

/** A link to another screen: a company, a deal, an order, a serial. */
export const CrmLinkSchema = z.object({
  label: z.string(),
  href: z.string().optional(),
})

/** RD-14: a partner removed the record from its own list. Staff still see it, with this mark. */
export const CrmPartnerRemovalSchema = z.object({
  partnerName: z.string(),
  removedAt: z.string().optional(),
})

/* ─── directory ─── */

export const CrmRecordKindEnum = z.enum(['person', 'company'])
export const CrmCompanyTypeEnum = z.enum(['customer', 'prospect', 'supplier', 'partner', 'other'])

/** What a record header shows of a person or a company. */
export const CrmRecordSchema = z.object({
  id: z.string(),
  kind: CrmRecordKindEnum,
  name: z.string(),
  /** A job title and company for a person, a legal name or industry for a company. */
  subtitle: z.string().optional(),
  /** A photo (person) or a logo (company). */
  avatar: z.string().nullable().optional(),
  /** Company types; several allowed. */
  types: z.array(CrmCompanyTypeEnum).optional(),
  owner: CrmOwnerSchema.optional(),
  tags: z.array(CrmTagSchema).optional(),
  facts: z.array(CrmFactSchema).optional(),
  /** The partner that added the record (partner scope, RD-13). */
  addedByPartner: z.string().optional(),
  removedByPartner: CrmPartnerRemovalSchema.optional(),
  /** Set after a merge: the record lives on as another id. */
  mergedInto: CrmLinkSchema.optional(),
})

/* ─── activities and the timeline ─── */

/** What a timeline row is. The first six are activities; the rest are events written by kui-crm and other plugins. */
export const CrmActivityKindEnum = z.enum([
  'note',
  'task',
  'call',
  'meeting',
  'email',
  'sms',
  'stage',
  'order',
  'payment',
  'shipment',
  'case',
  'consent',
  'form',
  'system',
])

/** The modes of the ActivityComposer. */
export const CrmComposerModeEnum = z.enum(['note', 'task', 'call', 'email', 'sms'])

export const CrmCallOutcomeEnum = z.enum(['reached', 'no_answer', 'left_message', 'wrong_number'])

export const CrmActivitySchema = z.object({
  id: z.string(),
  kind: CrmActivityKindEnum,
  /** ISO time it happened (or is due, for an open task). */
  at: z.string(),
  title: z.string(),
  body: z.string().optional(),
  /** Who did it: a staff user, the customer, a plugin. */
  actor: z.string().optional(),
  outcome: CrmCallOutcomeEnum.optional(),
  /** Opens the source screen (an order, a case, a form message). */
  href: z.string().optional(),
  /** The plugin that wrote it ("Shop", "Forms"). */
  source: z.string().optional(),
})

/* ─── pipelines and deals ─── */

export const CrmStageKindEnum = z.enum(['open', 'won', 'lost'])

export const CrmStageSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Win probability in percent, for the weighted total. */
  probability: z.number().min(0).max(100),
  kind: CrmStageKindEnum.default('open'),
  /** A deal idle longer than this is marked as rotting. */
  rottingDays: z.number().int().positive().optional(),
})

/** Where a quote stands; `superseded` is one a newer version replaced. */
export const CrmQuoteStatusEnum = z.enum([
  'draft', 'approval', 'approved', 'sent', 'accepted', 'ordered', 'paid', 'expired', 'superseded', 'withdrawn',
])

/** A deal's current quote, as its card shows it. */
export const CrmDealQuoteSchema = z.object({
  number: z.string(),
  version: z.number().int().positive().optional(),
  status: CrmQuoteStatusEnum,
})

/** A deal's next open activity: the one due first. */
export const CrmDealActivitySchema = z.object({
  kind: z.enum(['task', 'call', 'meeting', 'email']),
  /** What to do; the kind's name when absent. */
  subject: z.string().optional(),
  /** ISO time or date; absent means planned without a date. */
  dueAt: z.string().optional(),
})

export const CrmDealSchema = z.object({
  id: z.string(),
  title: z.string(),
  stageId: z.string(),
  value: MoneySchema,
  company: z.string().optional(),
  person: z.string().optional(),
  owner: CrmOwnerSchema.optional(),
  /** ISO date. */
  expectedClose: z.string().optional(),
  /** Days since the last activity. */
  idleDays: z.number().int().nonnegative().optional(),
  /** The partner of a registered deal (kui-partners). */
  partner: z.string().optional(),
  nextStep: z.string().optional(),
  tags: z.array(CrmTagSchema).optional(),
  /** 0 (none) to 3 stars. */
  priority: z.number().int().min(0).max(3).optional(),
  quote: CrmDealQuoteSchema.optional(),
  nextActivity: CrmDealActivitySchema.optional(),
})

/* ─── leads ─── */

export const CrmLeadStatusEnum = z.enum(['new', 'contacted', 'qualified', 'converted', 'disqualified', 'spam'])

export const CrmLeadSchema = z.object({
  id: z.string(),
  name: z.string(),
  company: z.string().optional(),
  email: z.string().optional(),
  /** Where it came from ("Contact form", "AI chat", "Quote request"). */
  source: z.string(),
  status: CrmLeadStatusEnum,
  score: z.number().optional(),
  hot: z.boolean().optional(),
  owner: CrmOwnerSchema.optional(),
  /** ISO time. */
  createdAt: z.string(),
  /** ISO time the first response is due (SLA). */
  slaDueAt: z.string().optional(),
  firstResponseAt: z.string().optional(),
  value: MoneySchema.optional(),
  products: z.array(z.string()).optional(),
  country: z.string().optional(),
  campaign: z.string().optional(),
})

/* ─── tasks ─── */

export const CrmTaskKindEnum = z.enum(['task', 'call', 'meeting', 'email'])
export const CrmTaskPriorityEnum = z.enum(['low', 'normal', 'high'])

export const CrmTaskSchema = z.object({
  id: z.string(),
  subject: z.string(),
  kind: CrmTaskKindEnum.default('task'),
  /** ISO time. */
  dueAt: z.string(),
  doneAt: z.string().optional(),
  owner: CrmOwnerSchema.optional(),
  /** The record, deal or case it belongs to. */
  related: CrmLinkSchema.optional(),
  priority: CrmTaskPriorityEnum.optional(),
})

/* ─── merge ─── */

/** One field of a merge: the two records' values side by side. */
export const CrmMergeFieldSchema = z.object({
  key: z.string(),
  label: z.string(),
  left: z.string().nullable(),
  right: z.string().nullable(),
})

export const CrmMergeSideEnum = z.enum(['left', 'right'])

/* ─── segments ─── */

export const CrmSegmentFieldTypeEnum = z.enum(['text', 'number', 'choice', 'date', 'boolean'])

export const CrmSegmentOperatorEnum = z.enum([
  'is',
  'is_not',
  'contains',
  'eq',
  'gt',
  'lt',
  'before',
  'after',
  'in_last_days',
  'is_true',
  'is_false',
  'is_set',
  'is_empty',
])

export const CrmSegmentFieldSchema = z.object({
  key: z.string(),
  label: z.string(),
  type: CrmSegmentFieldTypeEnum,
  options: z.array(z.object({ value: z.string(), label: z.string() })).optional(),
})

export const CrmSegmentJoinEnum = z.enum(['and', 'or'])

export const CrmSegmentConditionSchema = z.object({
  id: z.string(),
  field: z.string(),
  operator: CrmSegmentOperatorEnum,
  value: z.string().default(''),
})

export const CrmSegmentGroupSchema = z.object({
  id: z.string(),
  /** How the rows of this group combine. */
  join: CrmSegmentJoinEnum,
  conditions: z.array(CrmSegmentConditionSchema),
})

export const CrmSegmentSchema = z.object({
  /** How the groups combine. */
  join: CrmSegmentJoinEnum,
  groups: z.array(CrmSegmentGroupSchema),
})

/* ─── consent ─── */

export const CrmConsentChannelEnum = z.enum(['email', 'sms', 'call', 'whatsapp'])
export const CrmConsentPurposeEnum = z.enum(['marketing', 'service'])
export const CrmConsentSourceEnum = z.enum(['form', 'checkout', 'newsletter', 'staff', 'import', 'unsubscribe', 'platform'])

/** One append-only row of the consent ledger. The latest row per channel and purpose is the state. */
export const CrmConsentRowSchema = z.object({
  id: z.string(),
  channel: CrmConsentChannelEnum,
  purpose: CrmConsentPurposeEnum,
  granted: z.boolean(),
  source: CrmConsentSourceEnum,
  /** ISO time. */
  at: z.string(),
  /** The text shown when it was given. */
  text: z.string().optional(),
  language: z.string().optional(),
  /** The page or the staff user. */
  by: z.string().optional(),
  /** Fit for an İYS upload (Turkish commercial messages). */
  iysReady: z.boolean().optional(),
})

/* ─── service cases ─── */

export const CrmCaseStatusEnum = z.enum(['new', 'open', 'waiting', 'resolved', 'closed'])
export const CrmCasePriorityEnum = z.enum(['low', 'normal', 'high', 'urgent'])

export const CrmCaseSchema = z.object({
  id: z.string(),
  number: z.string(),
  subject: z.string(),
  status: CrmCaseStatusEnum,
  priority: CrmCasePriorityEnum,
  category: z.string().optional(),
  customer: z.string(),
  order: CrmLinkSchema.optional(),
  serial: CrmLinkSchema.optional(),
  /** ISO time the next SLA step is due. */
  slaDueAt: z.string().optional(),
})

export const CrmCaseMessageSchema = z.object({
  id: z.string(),
  author: z.string(),
  avatar: z.string().nullable().optional(),
  from: z.enum(['staff', 'customer']),
  body: z.string(),
  /** ISO time. */
  at: z.string(),
  /** Staff-only note: never shown to the customer. */
  internal: z.boolean().optional(),
})

export const CrmCannedReplySchema = z.object({
  id: z.string(),
  label: z.string(),
  body: z.string(),
})

/* ─── code cases: a case's checklist and a partner's case rate ─── */

/**
 * Where one item of a case stands: `done` (it is there), `missing` (not there and it counts towards a complete case)
 * or `optional` (not there and it does not count). An optional item that is there is `done`.
 */
export const CrmCaseItemStateEnum = z.enum(['done', 'missing', 'optional'])

/** One item of a case's checklist ("Customer", "System photos", "Invoice"). The host decides the items and their states. */
export const CrmCaseItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  state: CrmCaseItemStateEnum,
  /**
   * Whether the item counts towards a complete case. Default: `done` and `missing` count, `optional` does not. Set it
   * to `true` on an optional item that should count, or to `false` on a done item that is only optional.
   */
  counts: z.boolean().optional(),
  /** The count in words, the host's plural ("3 photos", "1 file"). */
  countLabel: z.string().optional(),
  /** A line under the label ("Label and serial number readable"). */
  hint: z.string().optional(),
  /** A link or button on the row ("Add", "Replace"): a link with `href`, else a button calling `onItemAction`. */
  action: z.object({ label: z.string(), href: z.string().optional() }).optional(),
})

/** One partner's code figures for the case rate. Counts of codes, except `complete` and `cases`, which count cases. */
export const CrmCaseRateFiguresSchema = z.object({
  /** Codes the partner bought. */
  bought: z.number().int().nonnegative(),
  /** Codes used (redeemed or spent). */
  used: z.number().int().nonnegative(),
  /** Used codes that a case covers. */
  withCase: z.number().int().nonnegative(),
  /** Cases with every item that counts. */
  complete: z.number().int().nonnegative(),
  /** All the partner's cases; when given, the complete figure reads "4 of 6". */
  cases: z.number().int().nonnegative().optional(),
  /** Flags waiting for a person's review. */
  openFlags: z.number().int().nonnegative().optional(),
})

/* ─── partner portal: "My customers" ─── */

/** A customer a partner added. Only partner-scoped fields: no owner, no staff notes, no other partner's data. */
export const PartnerCustomerSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: CrmRecordKindEnum,
  contact: z.string().optional(),
  email: z.string().optional(),
  country: z.string().optional(),
  /** What the partner calls the relationship. */
  stage: z.enum(['prospect', 'customer']),
  /** ISO date. */
  addedAt: z.string(),
  openDeals: z.number().int().nonnegative().optional(),
  /** Protected deal registration until this ISO date. */
  protectedUntil: z.string().optional(),
})

/* ─── dashboard ─── */

export const CrmKpiSchema = z.object({
  id: z.string(),
  label: z.string(),
  value: z.string(),
  delta: z
    .object({
      /** Signed text ("+12 %", "−3"). */
      value: z.string(),
      direction: z.enum(['up', 'down', 'flat']),
      /** Whether this direction is good news (colours the delta). */
      good: z.boolean().optional(),
      /** The period it compares with ("vs last month"). */
      period: z.string().optional(),
    })
    .optional(),
})

export const CrmFigureRowSchema = z.object({
  id: z.string(),
  label: z.string(),
  value: z.number().nonnegative(),
  /** Beside the label (a count, a share). */
  meta: z.string().optional(),
  href: z.string().optional(),
})

/* ─── inferred types ─── */

export type CrmTone = z.infer<typeof CrmToneEnum>
export type CrmOwner = z.infer<typeof CrmOwnerSchema>
export type CrmTag = z.infer<typeof CrmTagSchema>
export type CrmFact = z.infer<typeof CrmFactSchema>
export type CrmLink = z.infer<typeof CrmLinkSchema>
export type CrmPartnerRemoval = z.infer<typeof CrmPartnerRemovalSchema>
export type CrmRecordKind = z.infer<typeof CrmRecordKindEnum>
export type CrmCompanyType = z.infer<typeof CrmCompanyTypeEnum>
export type CrmRecord = z.infer<typeof CrmRecordSchema>
export type CrmActivityKind = z.infer<typeof CrmActivityKindEnum>
export type CrmComposerMode = z.infer<typeof CrmComposerModeEnum>
export type CrmCallOutcome = z.infer<typeof CrmCallOutcomeEnum>
export type CrmActivity = z.infer<typeof CrmActivitySchema>
export type CrmStageKind = z.infer<typeof CrmStageKindEnum>
export type CrmStage = z.input<typeof CrmStageSchema>
export type CrmQuoteStatus = z.infer<typeof CrmQuoteStatusEnum>
export type CrmDealQuote = z.infer<typeof CrmDealQuoteSchema>
export type CrmDealActivity = z.infer<typeof CrmDealActivitySchema>
export type CrmDeal = z.infer<typeof CrmDealSchema>
export type CrmLeadStatus = z.infer<typeof CrmLeadStatusEnum>
export type CrmLead = z.infer<typeof CrmLeadSchema>
export type CrmTaskKind = z.infer<typeof CrmTaskKindEnum>
export type CrmTaskPriority = z.infer<typeof CrmTaskPriorityEnum>
export type CrmTask = z.input<typeof CrmTaskSchema>
export type CrmMergeField = z.infer<typeof CrmMergeFieldSchema>
export type CrmMergeSide = z.infer<typeof CrmMergeSideEnum>
export type CrmSegmentFieldType = z.infer<typeof CrmSegmentFieldTypeEnum>
export type CrmSegmentOperator = z.infer<typeof CrmSegmentOperatorEnum>
export type CrmSegmentField = z.infer<typeof CrmSegmentFieldSchema>
export type CrmSegmentJoin = z.infer<typeof CrmSegmentJoinEnum>
export type CrmSegmentCondition = z.infer<typeof CrmSegmentConditionSchema>
export type CrmSegmentGroup = z.infer<typeof CrmSegmentGroupSchema>
export type CrmSegment = z.infer<typeof CrmSegmentSchema>
export type CrmConsentChannel = z.infer<typeof CrmConsentChannelEnum>
export type CrmConsentPurpose = z.infer<typeof CrmConsentPurposeEnum>
export type CrmConsentSource = z.infer<typeof CrmConsentSourceEnum>
export type CrmConsentRow = z.infer<typeof CrmConsentRowSchema>
export type CrmCaseStatus = z.infer<typeof CrmCaseStatusEnum>
export type CrmCasePriority = z.infer<typeof CrmCasePriorityEnum>
export type CrmCase = z.infer<typeof CrmCaseSchema>
export type CrmCaseMessage = z.infer<typeof CrmCaseMessageSchema>
export type CrmCannedReply = z.infer<typeof CrmCannedReplySchema>
export type CrmCaseItemState = z.infer<typeof CrmCaseItemStateEnum>
export type CrmCaseItem = z.infer<typeof CrmCaseItemSchema>
export type CrmCaseRateFigures = z.infer<typeof CrmCaseRateFiguresSchema>
export type PartnerCustomer = z.infer<typeof PartnerCustomerSchema>
export type CrmKpi = z.infer<typeof CrmKpiSchema>
export type CrmFigureRow = z.infer<typeof CrmFigureRowSchema>
