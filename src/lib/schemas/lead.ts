import { z } from 'zod';
import { SERVICE_VALUES } from './lead-options';

/**
 * One schema, used by the client form and the server action. Kept forgiving:
 * the audience is 65+ and phone-first, so we ask for as little as possible and
 * never reject somebody for formatting their phone number their own way.
 */

export { SERVICE_OPTIONS, LEGACY_SERVICE_OPTIONS, AREA_OPTIONS, serviceLabel } from './lead-options';
export type { CurrentServiceValue, ServiceValue } from './lead-options';

/** A phone number with at least 10 digits in it, however they typed it. */
const phone = z
  .string()
  .trim()
  .min(1, 'We need a phone number so we can call you back.')
  .refine((v) => (v.match(/\d/g) ?? []).length >= 10, 'That doesn’t look like a full phone number.');

const optionalEmail = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v === '' ? undefined : v))
  .refine((v) => v === undefined || z.string().email().safeParse(v).success, 'That doesn’t look like an email address.');

export const reserveSchema = z.object({
  name: z.string().trim().min(2, 'Please tell us your name.').max(120),
  phone,
  email: optionalEmail,
  address: z.string().trim().min(4, 'Please give us the property address.').max(300),
  area: z.enum(['soo', 'st_joseph'], { message: 'Please choose an area.' }),
  /** Current choices plus the legacy ones, so older leads and old links still parse. */
  service_interest: z.enum(SERVICE_VALUES),
  heard_from: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(2000).optional(),
  /** Shown when the "it's my parents' place" box is ticked. */
  parents_address: z.string().trim().max(300).optional(),
  parents_contact: z.string().trim().max(300).optional(),
  /** Honeypot — humans never fill this in. */
  company: z.string().max(0).optional(),
});

export type ReserveInput = z.infer<typeof reserveSchema>;

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please tell us your name.').max(120),
  phone,
  email: optionalEmail,
  message: z.string().trim().min(4, 'Tell us a little about what you need.').max(2000),
  company: z.string().max(0).optional(),
});

export type ContactInput = z.infer<typeof contactSchema>;
