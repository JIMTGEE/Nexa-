import { supabase } from '../lib/supabase';

export type NotificationKind = 'reaction' | 'comment' | 'follow' | 'message' | 'game_challenge' | 'game_turn' | 'game_result';

export type NotificationRow = {
  id: string;
  recipient_id: string;
  actor_id: string;
  kind: NotificationKind;
  post_id: string | null;
  comment_id: string | null;
  conversation_id: string | null;
  reaction: string | null;
  match_id: string | null;
  read_at: string | null;
  created_at: string;
};

export type NotificationItem = NotificationRow & { actor_name: string };

const PAGE = 30;

export async function listNotifications(me: string, limit = PAGE): Promise<NotificationItem[]> {
  const { data, error } = await supabase.from('notifications').select('*')
    .eq('recipient_id', me).order('created_at', { ascending: false }).limit(limit);
  if (error) throw error;
  const rows = (data ?? []) as NotificationRow[];
  if (rows.length === 0) return [];

  const actorIds = Array.from(new Set(rows.map((r) => r.actor_id)));
  const { data: profileRows, error: profileError } = await supabase
    .from('profiles').select('id, display_name').in('id', actorIds);
  if (profileError) throw profileError;
  const nameById = new Map((profileRows ?? []).map((p) => [(p as { id: string }).id, (p as { display_name: string }).display_name]));

  return rows.map((r) => ({ ...r, actor_name: nameById.get(r.actor_id) ?? 'Someone' }));
}

export async function getUnreadNotificationCount(me: string): Promise<number> {
  const { count, error } = await supabase.from('notifications')
    .select('id', { count: 'exact', head: true }).eq('recipient_id', me).is('read_at', null);
  if (error) throw error;
  return count ?? 0;
}

export async function markNotificationRead(id: string): Promise<void> {
  const { error } = await supabase.from('notifications')
    .update({ read_at: new Date().toISOString() }).eq('id', id).is('read_at', null);
  if (error) throw error;
}

export async function markAllNotificationsRead(me: string): Promise<void> {
  const { error } = await supabase.from('notifications')
    .update({ read_at: new Date().toISOString() }).eq('recipient_id', me).is('read_at', null);
  if (error) throw error;
}

export function subscribeToNotifications(me: string, onInsert: (n: NotificationRow) => void): () => void {
  const channel = supabase.channel(`notifications:${me}`)
    .on('postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'notifications', filter: `recipient_id=eq.${me}` },
      (p) => onInsert(p.new as NotificationRow))
    .subscribe();
  return () => { void supabase.removeChannel(channel); };
}

/** Short, type-specific sentence for a notification. */
export function describeNotification(n: NotificationItem): string {
  switch (n.kind) {
    case 'reaction': return `${n.actor_name} reacted to your post`;
    case 'comment': return `${n.actor_name} commented on your post`;
    case 'follow': return `${n.actor_name} started following you`;
    case 'message': return `${n.actor_name} sent you a message`;
    case 'game_challenge': return `${n.actor_name} challenged you to a game`;
    case 'game_turn': return `It's your turn against ${n.actor_name}`;
    case 'game_result': return `Your game with ${n.actor_name} is over`;
    default: return `${n.actor_name} did something`;
  }
}
