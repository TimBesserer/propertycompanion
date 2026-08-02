import { describe, expect, it } from 'vitest';
import { reserveSchema, contactSchema } from '@/lib/schemas/lead';
import { serviceLabel } from '@/lib/schemas/lead-options';

const validReservation = {
  name: 'Margaret Kowalchuk',
  phone: '705-555-0141',
  email: 'margaret.k@example.com',
  address: '412 Wellington Street East',
  area: 'soo' as const,
  service_interest: 'seasons_plus' as const,
};

describe('reserveSchema', () => {
  it('accepts a normal reservation', () => {
    expect(reserveSchema.safeParse(validReservation).success).toBe(true);
  });

  it('accepts a phone-only senior with no email', () => {
    const { email: _email, ...withoutEmail } = validReservation;
    expect(reserveSchema.safeParse(withoutEmail).success).toBe(true);
    expect(reserveSchema.safeParse({ ...validReservation, email: '' }).success).toBe(true);
  });

  it('accepts any phone formatting a person might actually type', () => {
    for (const phone of ['705-555-0141', '(705) 555-0141', '7055550141', '+1 705 555 0141', '705.555.0141']) {
      expect(reserveSchema.safeParse({ ...validReservation, phone }).success).toBe(true);
    }
  });

  it('rejects a phone number that is too short to call back', () => {
    const result = reserveSchema.safeParse({ ...validReservation, phone: '555-0141' });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].message).toMatch(/full phone number/);
  });

  it('rejects a malformed email rather than silently dropping it', () => {
    expect(reserveSchema.safeParse({ ...validReservation, email: 'not-an-email' }).success).toBe(false);
  });

  it('requires a name, an address and a real area', () => {
    expect(reserveSchema.safeParse({ ...validReservation, name: 'M' }).success).toBe(false);
    expect(reserveSchema.safeParse({ ...validReservation, address: '' }).success).toBe(false);
    expect(reserveSchema.safeParse({ ...validReservation, area: 'toronto' }).success).toBe(false);
  });

  it('rejects a filled honeypot', () => {
    expect(reserveSchema.safeParse({ ...validReservation, company: 'Acme' }).success).toBe(false);
  });
});

describe('contactSchema', () => {
  it('needs a name, a phone and something to say', () => {
    expect(
      contactSchema.safeParse({ name: 'Doug LeBlanc', phone: '705-555-0162', message: 'Can you do my mother?' })
        .success,
    ).toBe(true);
    expect(contactSchema.safeParse({ name: 'Doug LeBlanc', phone: '705-555-0162', message: 'hi' }).success).toBe(false);
  });
});

describe('serviceLabel', () => {
  it('turns stored values into words a person reads', () => {
    expect(serviceLabel('seasons_plus')).toBe('Seasons+ membership (my home)');
    expect(serviceLabel('contact')).toBe('Message from the contact page');
    expect(serviceLabel(null)).toBe('Not specified');
  });

  it('marks waitlist leads clearly', () => {
    expect(serviceLabel('waitlist:seasons')).toBe('Spring waitlist — Seasons membership (my home)');
  });
});
