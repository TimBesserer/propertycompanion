import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Staff-editable settings. Read through the service role because `settings`
 * has no anon grant and the marketing site must be able to honour waitlist
 * mode without a signed-in user.
 */
export type SettingKey = 'waitlist_mode' | 'google_review_url' | 'google_review_count' | 'etransfer_email';

const DEFAULTS: Record<SettingKey, unknown> = {
  waitlist_mode: false,
  google_review_url: '',
  google_review_count: 0,
  etransfer_email: 'hello@propertycompanion.ca',
};

export async function getSetting<T>(key: SettingKey): Promise<T> {
  try {
    const db = createAdminClient();
    const { data } = await db.from('settings').select('value').eq('key', key).maybeSingle();
    if (data?.value === undefined || data?.value === null) return DEFAULTS[key] as T;
    return data.value as T;
  } catch {
    // Not configured (offline dev) — fall back to the safe default rather than
    // failing a page render.
    return DEFAULTS[key] as T;
  }
}

export async function getSettings(): Promise<Record<SettingKey, unknown>> {
  try {
    const db = createAdminClient();
    const { data } = await db.from('settings').select('key, value');
    const out = { ...DEFAULTS };
    for (const row of data ?? []) {
      if (row.key in out) out[row.key as SettingKey] = row.value;
    }
    return out;
  } catch {
    return { ...DEFAULTS };
  }
}

export async function setSetting(key: SettingKey, value: unknown): Promise<void> {
  const db = createAdminClient();
  const { error } = await db.from('settings').upsert({ key, value: value as never }, { onConflict: 'key' });
  if (error) throw error;
}

export async function isWaitlistMode(): Promise<boolean> {
  return (await getSetting<boolean>('waitlist_mode')) === true;
}
