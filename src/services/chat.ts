import { supabase } from '../lib/supabase';
import { messageBody } from '../lib/validation';

export type Message = { id: string; conversation_id: string; sender_id: string; body: string; created_at: string };
export type ConversationSummary = { conversation_id: string; other_user_id: string; other_name: string; updated_at: string };
export type Cursor = { created_at: string; id: string };
export type Person = { id: string; display_name: string; following?: boolean };

const PAGE = 30;
const DUPLICATE_KEY = '23505';

export async function listConversations(): Promise<ConversationSummary[]> {
  const { data, error } = await supabase.rpc('list_conversations');
  if (error) throw error;
  return data ?? [];
}

/** Empty query browses everyone (newest accounts first); a typed name searches. */
export async function listPeople(query: string): Promise<Person[]> {
  const q = query.trim();
  const { data, error } = await supabase.rpc('list_people', { p_query: q.length >= 2 ? q : null, p_limit: 30 });
  if (error) throw error;
  return ((data ?? []) as { user_id: string; display_name: string; followed_by_me: boolean }[])
    .map((p) => ({ id: p.user_id, display_name: p.display_name, following: p.followed_by_me }));
}

export async function startConversation(otherUserId: string): Promise<string> {
  const { data, error } = await supabase.rpc('start_direct_conversation', { other: otherUserId });
  if (error) throw error;
  return data as string;
}

/** Newest-first page. Keyset cursor on (created_at, id): never loads full history. */
export async function listMessages(conversationId: string, before?: Cursor) {
  let q = supabase.from('messages').select('*').eq('conversation_id', conversationId)
    .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(PAGE + 1);
  if (before) q = q.or(`created_at.lt.${before.created_at},and(created_at.eq.${before.created_at},id.lt.${before.id})`);
  const { data, error } = await q;
  if (error) throw error;
  const rows = (data ?? []) as Message[];
  return { rows: rows.slice(0, PAGE), hasMore: rows.length > PAGE };
}

/** The client supplies the message id, so a retried send can never create a duplicate. */
export async function sendMessage(m: { id: string; conversation_id: string; body: string }, senderId: string) {
  const { error } = await supabase.from('messages')
    .insert({ ...m, body: messageBody.parse(m.body), sender_id: senderId });
  if (error && error.code !== DUPLICATE_KEY) throw error;
}

export function subscribeToMessages(conversationId: string, onInsert: (m: Message) => void): () => void {
  const channel = supabase.channel(`messages:${conversationId}`)
    .on('postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
      (p) => onInsert(p.new as Message))
    .subscribe();
  return () => { void supabase.removeChannel(channel); };
}

export async function blockUser(blockerId: string, blockedId: string) {
  const { error } = await supabase.from('user_blocks').insert({ blocker_id: blockerId, blocked_id: blockedId });
  if (error && error.code !== DUPLICATE_KEY) throw error;
}

export async function reportUser(reporterId: string, targetId: string, category: string, description = '') {
  const { error } = await supabase.from('reports')
    .insert({ reporter_id: reporterId, target_user_id: targetId, category, description: description.slice(0, 1000) });
  if (error) throw error;
}
