import { supabase } from '../lib/supabase';
import { messageBody } from '../lib/validation';
import { avatarUrl } from './social';

export type MessageMedia = {
  image_url: string | null; video_url: string | null; audio_url: string | null;
  file_url: string | null; file_name: string | null;
};
type MessageRow = {
  id: string; conversation_id: string; sender_id: string; body: string; created_at: string;
  image_path: string | null; video_path: string | null; audio_path: string | null;
  file_path: string | null; file_name: string | null;
};
export type Message = { id: string; conversation_id: string; sender_id: string; body: string; created_at: string } & MessageMedia;
export type ConversationSummary = { conversation_id: string; other_user_id: string; other_name: string; updated_at: string };
export type Cursor = { created_at: string; id: string };
export type Person = { id: string; display_name: string; following?: boolean; avatarUrl?: string | null };

const PAGE = 30;
const DUPLICATE_KEY = '23505';
const MEDIA_BUCKET = 'message-media';
const SIGNED_URL_TTL = 3600;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
const MAX_FILE_BYTES = 15 * 1024 * 1024;

export async function listConversations(): Promise<ConversationSummary[]> {
  const { data, error } = await supabase.rpc('list_conversations');
  if (error) throw error;
  return data ?? [];
}

/** Empty query browses everyone (newest accounts first); a typed name searches.
 *  list_people doesn't carry avatars (same reasoning as everywhere else in this
 *  round), so they're merged in with a direct profiles select. */
export async function listPeople(query: string): Promise<Person[]> {
  const q = query.trim();
  const { data, error } = await supabase.rpc('list_people', { p_query: q.length >= 2 ? q : null, p_limit: 30 });
  if (error) throw error;
  const rows = (data ?? []) as { user_id: string; display_name: string; followed_by_me: boolean }[];
  if (rows.length === 0) return [];
  const { data: avatarRows, error: avatarError } = await supabase
    .from('profiles').select('id, avatar_path').in('id', rows.map((r) => r.user_id));
  if (avatarError) throw avatarError;
  const pathById = new Map((avatarRows ?? []).map((p) => [(p as { id: string }).id, (p as { avatar_path: string | null }).avatar_path]));
  return rows.map((p) => ({
    id: p.user_id, display_name: p.display_name, following: p.followed_by_me,
    avatarUrl: avatarUrl(pathById.get(p.user_id)),
  }));
}

export async function startConversation(otherUserId: string): Promise<string> {
  const { data, error } = await supabase.rpc('start_direct_conversation', { other: otherUserId });
  if (error) throw error;
  return data as string;
}

/** message-media is a *private* bucket (DMs, unlike public posts), so URLs are
 *  short-lived signed URLs rather than permanent public ones -- batched in one
 *  call per page/insert rather than one round trip per attachment. */
async function enrichMessages(rows: MessageRow[]): Promise<Message[]> {
  const paths = Array.from(new Set(
    rows.flatMap((r) => [r.image_path, r.video_path, r.audio_path, r.file_path])
      .filter((p): p is string => p !== null),
  ));
  const urlByPath = new Map<string, string>();
  if (paths.length > 0) {
    const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(paths, SIGNED_URL_TTL);
    if (error) throw error;
    for (const r of data ?? []) { if (r.path && r.signedUrl) urlByPath.set(r.path, r.signedUrl); }
  }
  return rows.map((r) => ({
    id: r.id, conversation_id: r.conversation_id, sender_id: r.sender_id, body: r.body, created_at: r.created_at,
    image_url: r.image_path ? (urlByPath.get(r.image_path) ?? null) : null,
    video_url: r.video_path ? (urlByPath.get(r.video_path) ?? null) : null,
    audio_url: r.audio_path ? (urlByPath.get(r.audio_path) ?? null) : null,
    file_url: r.file_path ? (urlByPath.get(r.file_path) ?? null) : null,
    file_name: r.file_name,
  }));
}

/** Newest-first page. Keyset cursor on (created_at, id): never loads full history. */
export async function listMessages(conversationId: string, before?: Cursor) {
  let q = supabase.from('messages').select('*').eq('conversation_id', conversationId)
    .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(PAGE + 1);
  if (before) q = q.or(`created_at.lt.${before.created_at},and(created_at.eq.${before.created_at},id.lt.${before.id})`);
  const { data, error } = await q;
  if (error) throw error;
  const rows = (data ?? []) as MessageRow[];
  const page = rows.slice(0, PAGE);
  return { rows: await enrichMessages(page), hasMore: rows.length > PAGE };
}

function extOf(file: File, fallback: string): string {
  return file.name.includes('.') ? file.name.split('.').pop()! : fallback;
}

function mediaPath(conversationId: string, userId: string, ext: string): string {
  return `${conversationId}/${userId}/${crypto.randomUUID()}.${ext}`;
}

export async function uploadMessageImage(conversationId: string, userId: string, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  if (file.size > MAX_IMAGE_BYTES) throw new Error('Images must be 5MB or smaller.');
  const path = mediaPath(conversationId, userId, extOf(file, 'jpg'));
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file);
  if (error) throw error;
  return path;
}

export async function uploadMessageVideo(conversationId: string, userId: string, file: File): Promise<string> {
  if (!file.type.startsWith('video/')) throw new Error('Please choose a video file.');
  if (file.size > MAX_VIDEO_BYTES) throw new Error('Videos must be 25MB or smaller.');
  const path = mediaPath(conversationId, userId, extOf(file, 'mp4'));
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file);
  if (error) throw error;
  return path;
}

export async function uploadMessageFile(conversationId: string, userId: string, file: File): Promise<string> {
  if (file.size > MAX_FILE_BYTES) throw new Error('Files must be 15MB or smaller.');
  const path = mediaPath(conversationId, userId, extOf(file, 'bin'));
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file);
  if (error) throw error;
  return path;
}

/** Voice notes come from MediaRecorder, which yields a Blob (no filename), so the
 *  extension is supplied by the caller instead of sniffed from a File. */
export async function uploadMessageAudio(conversationId: string, userId: string, blob: Blob, ext = 'webm'): Promise<string> {
  if (blob.size > MAX_AUDIO_BYTES) throw new Error('Voice notes must be 10MB or smaller.');
  const path = mediaPath(conversationId, userId, ext);
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, blob);
  if (error) throw error;
  return path;
}

/** The client supplies the message id, so a retried send can never create a duplicate. */
export async function sendMessage(
  m: { id: string; conversation_id: string; body: string },
  senderId: string,
  media?: {
    imagePath?: string | null; videoPath?: string | null; audioPath?: string | null;
    filePath?: string | null; fileName?: string | null;
  },
) {
  const { error } = await supabase.from('messages').insert({
    ...m, body: messageBody.parse(m.body), sender_id: senderId,
    image_path: media?.imagePath ?? null, video_path: media?.videoPath ?? null, audio_path: media?.audioPath ?? null,
    file_path: media?.filePath ?? null, file_name: media?.fileName ?? null,
  });
  if (error && error.code !== DUPLICATE_KEY) throw error;
}

export function subscribeToMessages(conversationId: string, onInsert: (m: Message) => void): () => void {
  const channel = supabase.channel(`messages:${conversationId}`)
    .on('postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` },
      (p) => { void enrichMessages([p.new as MessageRow]).then(([m]) => m && onInsert(m)); })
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
