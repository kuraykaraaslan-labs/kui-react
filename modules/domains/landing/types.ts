import { z } from 'zod'
import { IdSchema } from '../common/BaseTypes'

/* =========================================================
   ENUMS
========================================================= */

export const PlanIntervalEnum = z.enum(['MONTHLY', 'YEARLY', 'ONCE'])

export const ButtonVariantEnum = z.enum(['primary', 'secondary', 'ghost', 'outline', 'danger'])

/* =========================================================
   BUILDING BLOCKS
========================================================= */

export const CtaButtonSchema = z.object({
  label: z.string(),
  href: z.string(),
  variant: ButtonVariantEnum.optional(),
  external: z.boolean().optional(),
})

export const NavItemSchema = z.object({
  label: z.string(),
  href: z.string(),
  icon: z.string().optional(),
  badge: z.string().optional(),
})

export const FooterLinkSchema = z.object({
  label: z.string(),
  href: z.string(),
})

export const FooterColumnSchema = z.object({
  title: z.string(),
  links: z.array(FooterLinkSchema),
})

/* =========================================================
   HERO SECTION
========================================================= */

export const HeroSchema = z.object({
  eyebrow: z.string().optional(),
  headline: z.string(),
  subheadline: z.string().optional(),
  primaryCta: CtaButtonSchema.optional(),
  secondaryCta: CtaButtonSchema.optional(),
  image: z.string().nullable().optional(),
  videoUrl: z.string().nullable().optional(),
})

/* =========================================================
   FEATURE
========================================================= */

export const FeatureSchema = z.object({
  featureId: IdSchema,
  icon: z.string().optional(),
  title: z.string(),
  description: z.string(),
  image: z.string().nullable().optional(),
})

/* =========================================================
   PRICING PLAN
   display-oriented; common/subscription/SubscriptionPlanCard
   uses its own local type for the management UI
========================================================= */

export const PricingPlanSchema = z.object({
  planId: IdSchema,
  name: z.string(),
  description: z.string().nullable().optional(),
  price: z.number().nonnegative(),
  currency: z.string().default('USD'),
  interval: PlanIntervalEnum.default('MONTHLY'),
  features: z.array(z.string()).default([]),
  isPopular: z.boolean().optional(),
  /** Priced by the sales team: the card shows "Custom" instead of a price. With more than four plans the grid shows it as a full-width band. */
  contactSales: z.boolean().optional(),
  cta: CtaButtonSchema.optional(),
})

/* =========================================================
   PROMO (time-boxed campaign: banner, top strip, pricing ribbon)
========================================================= */

export const PromoToneEnum = z.enum(['primary', 'success', 'warning', 'info', 'neutral'])

export const PromoImageSchema = z.object({
  src: z.string(),
  /** Empty (the default) marks the image as decorative. */
  alt: z.string().optional(),
  /** A separate crop for phones (below the `sm` breakpoint). */
  mobileSrc: z.string().optional(),
})

export const PromoSchema = z.object({
  id: z.string().optional(),
  eyebrow: z.string().optional(),
  headline: z.string(),
  body: z.string().optional(),
  cta: CtaButtonSchema.optional(),
  image: PromoImageSchema.optional(),
  /** ISO date-time the campaign ends; shows a countdown. */
  endsAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'endsAt must be an ISO date-time').optional(),
  couponCode: z.string().optional(),
  tone: PromoToneEnum.optional(),
})

/* =========================================================
   TICKET PROMO (an event ticket: main part + perforated stub;
   PromoTicket inline, PromoTicketDialog as a popup)
========================================================= */

const DaySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'a day is YYYY-MM-DD')

export const TicketPatternEnum = z.enum(['dots', 'stripes', 'plain'])

export const TicketDetailSchema = z.object({
  /** Small upper-case label ("Dates"); none = a value alone. */
  label: z.string().optional(),
  /** One line each ("3 Feb 08:30-18:00", "4 Feb 09:00-16:00"). */
  values: z.array(z.string()).min(1),
})

export const TicketStubSchema = z.object({
  /** Small line above the big text ("Stand"). */
  label: z.string().optional(),
  /** The big text: a stand or gate number ("317"). Keep it short. */
  big: z.string().optional(),
  /** A pill under it, in the second brand colour ("3-4 Feb 2027"). */
  pill: z.string().optional(),
  /** A small upper-case line under the pill ("London"). */
  line: z.string().optional(),
  /** A link at the bottom of the stub, under the image. */
  link: CtaButtonSchema.optional(),
})

export const TicketEventSchema = z.object({
  /** First and last day (the last included), for the "Add to calendar" file. */
  starts: DaySchema,
  ends: DaySchema.optional(),
  place: z.string().optional(),
  /** Label of the calendar button. */
  label: z.string(),
})

/** A Promo drawn as a ticket. `image` goes on the stub; `tone`, `endsAt` and `couponCode` are not drawn. */
export const TicketPromoSchema = PromoSchema.extend({
  /** A small label at the top right ("Trade show"). */
  tag: z.string().optional(),
  points: z.array(z.string()).max(6).optional(),
  details: z.array(TicketDetailSchema).max(3).optional(),
  /** A second, outlined button beside `cta`. */
  secondaryCta: CtaButtonSchema.optional(),
  stub: TicketStubSchema.optional(),
  event: TicketEventSchema.optional(),
  /** The stub's pattern over the brand colour (default dots). */
  pattern: TicketPatternEnum.optional(),
})

/** A picture shown as a popup (PromoImageDialog), with the text and buttons under it when there are any. */
export const ImagePromoSchema = PromoSchema.pick({ id: true, headline: true, body: true, cta: true }).extend({
  /** Without an `alt` the headline describes it. */
  image: PromoImageSchema,
  /** Where the picture itself leads, when there is no `cta`. */
  link: z.object({ href: z.string(), external: z.boolean().optional() }).optional(),
  secondaryCta: CtaButtonSchema.optional(),
})

/* =========================================================
   TESTIMONIAL
========================================================= */

export const TestimonialSchema = z.object({
  testimonialId: IdSchema,
  quote: z.string(),
  authorName: z.string(),
  authorTitle: z.string().nullable().optional(),
  authorAvatar: z.string().nullable().optional(),
  companyName: z.string().nullable().optional(),
  companyLogo: z.string().nullable().optional(),
  rating: z.number().int().min(1).max(5).optional(),
})

/* =========================================================
   FAQ
========================================================= */

export const FaqItemSchema = z.object({
  faqId: IdSchema,
  question: z.string(),
  answer: z.string(),
  category: z.string().nullable().optional(),
})

/* =========================================================
   STAT / SOCIAL PROOF
========================================================= */

export const StatSchema = z.object({
  statId: IdSchema,
  value: z.string(),
  label: z.string(),
  description: z.string().optional(),
})

/* =========================================================
   TEAM MEMBER
========================================================= */

export const SocialLinkSchema = z.object({
  platform: z.string(),
  url: z.string(),
})

export const TeamMemberSchema = z.object({
  memberId: IdSchema,
  name: z.string(),
  role: z.string(),
  bio: z.string().nullable().optional(),
  avatar: z.string().nullable().optional(),
  socialLinks: z.array(SocialLinkSchema).optional(),
})

/* =========================================================
   PARTNER / LOGO STRIP
========================================================= */

export const PartnerLogoSchema = z.object({
  partnerId: IdSchema,
  name: z.string(),
  logo: z.string(),
  url: z.string().nullable().optional(),
})

/* =========================================================
   HOW IT WORKS STEP
========================================================= */

export const HowItWorksStepSchema = z.object({
  stepId: IdSchema,
  order: z.number().int().positive(),
  title: z.string(),
  description: z.string(),
  icon: z.string().optional(),
  image: z.string().nullable().optional(),
})

/* =========================================================
   TYPES
========================================================= */

export type PlanInterval = z.infer<typeof PlanIntervalEnum>
export type ButtonVariant = z.infer<typeof ButtonVariantEnum>
export type CtaButton = z.infer<typeof CtaButtonSchema>
export type NavItem = z.infer<typeof NavItemSchema>
export type FooterLink = z.infer<typeof FooterLinkSchema>
export type FooterColumn = z.infer<typeof FooterColumnSchema>
export type Hero = z.infer<typeof HeroSchema>
export type Feature = z.infer<typeof FeatureSchema>
export type PricingPlan = z.infer<typeof PricingPlanSchema>
export type Testimonial = z.infer<typeof TestimonialSchema>
export type FaqItem = z.infer<typeof FaqItemSchema>
export type Stat = z.infer<typeof StatSchema>
export type SocialLink = z.infer<typeof SocialLinkSchema>
export type TeamMember = z.infer<typeof TeamMemberSchema>
export type PartnerLogo = z.infer<typeof PartnerLogoSchema>
export type HowItWorksStep = z.infer<typeof HowItWorksStepSchema>
export type PromoTone = z.infer<typeof PromoToneEnum>
export type PromoImage = z.infer<typeof PromoImageSchema>
export type Promo = z.infer<typeof PromoSchema>
export type TicketPattern = z.infer<typeof TicketPatternEnum>
export type TicketDetail = z.infer<typeof TicketDetailSchema>
export type TicketStub = z.infer<typeof TicketStubSchema>
export type TicketEvent = z.infer<typeof TicketEventSchema>
export type TicketPromo = z.infer<typeof TicketPromoSchema>
export type ImagePromo = z.infer<typeof ImagePromoSchema>
