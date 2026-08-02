import { describe, expect, it } from 'vitest';
import { channelsFor, skipReason } from '@/lib/notifications/recipients';
import { toE164 } from '@/lib/sms/send';
import type { Profile } from '@/types/domain';

function profile(overrides: Partial<Profile>): Profile {
  return {
    id: 'p1',
    user_id: 'u1',
    role: 'client',
    full_name: 'Margaret Kowalchuk',
    phone: '705-555-0141',
    email: 'margaret.k@example.com',
    contact_pref: 'text',
    sms_opt_out: false,
    created_at: '2026-09-01T00:00:00Z',
    updated_at: '2026-09-01T00:00:00Z',
    ...overrides,
  };
}

describe('toE164', () => {
  it('normalises the ways a Canadian number gets typed', () => {
    expect(toE164('705-555-0141')).toBe('+17055550141');
    expect(toE164('(705) 555-0141')).toBe('+17055550141');
    expect(toE164('1 705 555 0141')).toBe('+17055550141');
    expect(toE164('+17055550141')).toBe('+17055550141');
  });

  it('refuses anything that is not a phone number', () => {
    expect(toE164('555-0141')).toBeNull();
    expect(toE164('')).toBeNull();
    expect(toE164(null)).toBeNull();
  });
});

describe('channelsFor — preference', () => {
  it('honours a text preference when there is a mobile', () => {
    expect(channelsFor(profile({ contact_pref: 'text' }))).toEqual(['sms']);
  });

  it('honours an email preference when there is an email', () => {
    expect(channelsFor(profile({ contact_pref: 'email' }))).toEqual(['email']);
  });

  it('still sends the written record to someone who prefers a phone call', () => {
    expect(channelsFor(profile({ contact_pref: 'phone' }))).toEqual(['email']);
    expect(channelsFor(profile({ contact_pref: 'phone', email: null }))).toEqual(['sms']);
  });
});

describe('channelsFor — hard fallback', () => {
  it('falls back to SMS when there is no email on file', () => {
    expect(channelsFor(profile({ contact_pref: 'email', email: null }))).toEqual(['sms']);
  });

  it('falls back to email when there is no mobile', () => {
    expect(channelsFor(profile({ contact_pref: 'text', phone: null }))).toEqual(['email']);
    expect(channelsFor(profile({ contact_pref: 'text', phone: '555-0141' }))).toEqual(['email']);
  });

  it('returns nothing when there is no way to reach them', () => {
    expect(channelsFor(profile({ email: null, phone: null }))).toEqual([]);
  });
});

describe('channelsFor — opt-out is absolute', () => {
  it('never texts a profile that replied STOP, whatever the preference says', () => {
    expect(channelsFor(profile({ contact_pref: 'text', sms_opt_out: true }))).toEqual(['email']);
  });

  it('sends nothing at all to an opted-out profile with no email', () => {
    expect(channelsFor(profile({ contact_pref: 'text', sms_opt_out: true, email: null }))).toEqual([]);
  });
});

describe('skipReason', () => {
  it('tells staff what to do instead', () => {
    expect(skipReason(profile({ email: null, phone: null }))).toMatch(/ring them/);
    expect(skipReason(profile({ email: null, sms_opt_out: true }))).toMatch(/STOP/);
  });
});
