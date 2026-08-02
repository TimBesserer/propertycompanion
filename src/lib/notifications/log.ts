import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import type { TablesInsert } from '@/types/database.types';

export type NotificationChannel = 'email' | 'sms';
export type NotificationStatus = 'queued' | 'sent' | 'failed' | 'skipped' | 'dry_run';

export type NotificationRecord = Omit<TablesInsert<'notifications'>, 'channel' | 'status'> & {
  channel: NotificationChannel;
  status: NotificationStatus;
};

/**
 * Everything we send a member gets a row here, including the ones we chose not
 * to send (`skipped`) and the ones a dry run swallowed (`dry_run`). The admin
 * log is only useful if it's honest about all four outcomes.
 */
export async function logNotification(record: NotificationRecord): Promise<void> {
  try {
    const db = createAdminClient();
    const { error } = await db.from('notifications').insert(record);
    if (error && !isDuplicate(error.message)) {
      console.error('[notifications] log failed', error.message);
    }
  } catch (err) {
    console.error('[notifications] log failed', err);
  }
}

/** Has this exact notification already gone out? Keeps sends idempotent. */
export async function alreadySent(dedupeKey: string): Promise<boolean> {
  try {
    const db = createAdminClient();
    const { data } = await db
      .from('notifications')
      .select('id, status')
      .eq('dedupe_key', dedupeKey)
      .maybeSingle();
    // A previous failure should be retryable; a success or a dry run should not
    // re-send when the same trigger fires twice.
    return Boolean(data && data.status !== 'failed');
  } catch {
    return false;
  }
}

function isDuplicate(message: string): boolean {
  return message.includes('duplicate key') || message.includes('notifications_dedupe_key_key');
}
