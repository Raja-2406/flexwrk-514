import { getSupabaseAdmin } from '../config/supabase.js';

interface NotificationPayload {
  userId: string;
  type: string;
  title: string;
  body: string;
  link?: string;
}

/**
 * Persists an in-app notification row for a user; Supabase Realtime delivers it live.
 */
export async function createNotification(payload: NotificationPayload): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from('notifications').insert({
    user_id: payload.userId,
    type: payload.type,
    title: payload.title,
    body: payload.body,
    link: payload.link ?? '',
  });
  if (error) {
    console.warn('[Notification insert failed]', error.message);
  }
}
