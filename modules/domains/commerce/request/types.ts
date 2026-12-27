import { z } from 'zod';

/**
 * Requests a signed-in person sends to the team from their account: a quote request and other kinds a host adds
 * (a deal registration, a booking…). Each kind has its own fields and statuses; the team moves a request along,
 * and a kind may first need a confirmer (e.g. a distributor confirms its integrator's deal registration).
 */

export const REQUEST_FIELD_TYPES = ['text', 'textarea', 'email', 'tel', 'country', 'number', 'checkbox'] as const;

export const RequestFieldSchema = z.object({
  key: z.string().min(1),
  label: z.string(),
  type: z.enum(REQUEST_FIELD_TYPES),
  required: z.boolean().optional(),
  hint: z.string().optional(),
});
export type RequestField = z.infer<typeof RequestFieldSchema>;

export const REQUEST_TONES = ['info', 'primary', 'success', 'warning', 'error', 'neutral'] as const;
export type RequestTone = (typeof REQUEST_TONES)[number];

export const RequestHistoryEntrySchema = z.object({
  id: z.string(),
  at: z.string(),
  status: z.string(),
  /** The status's label; defaults from the status key. */
  statusLabel: z.string().optional(),
  note: z.string().optional(),
});
export type RequestHistoryEntry = z.infer<typeof RequestHistoryEntrySchema>;

export const MemberRequestSchema = z.object({
  id: z.string(),
  title: z.string(),
  /** The kind's name ("Quote request", "Deal registration"). */
  kindLabel: z.string(),
  status: z.string(),
  /** Overrides the default label and tone of the status (a kind's own statuses). */
  statusLabel: z.string().optional(),
  tone: z.enum(REQUEST_TONES).optional(),
  createdAt: z.string(),
  /** In a protecting status: protected (until a date, or open-ended). */
  protected: z.boolean().optional(),
  protectedUntil: z.string().nullable().optional(),
  fields: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
  products: z.array(z.object({ qty: z.number(), title: z.string() })).optional(),
  history: z.array(RequestHistoryEntrySchema).optional(),
});
export type MemberRequest = z.input<typeof MemberRequestSchema>;

export type RequestFormValues = Record<string, string | boolean>;
