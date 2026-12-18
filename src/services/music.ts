import { supabase } from '../lib/supabase';
import type { Playable } from './playable';

export type Track = Playable;
export type PlaylistSummary = { id: string; title: string; description: string | null };
export type Playlist = PlaylistSummary & { tracks: Track[] };

const TRACK_FIELDS = 'id, title, artist_name, artwork_path, playback_reference, duration_seconds';

export async function listTracks(): Promise<Track[]> {
  const { data, error } = await supabase.from('tracks').select(TRACK_FIELDS).order('published_at');
  if (error) throw error;
  return (data ?? []) as Track[];
}

export async function listPlaylists(): Promise<PlaylistSummary[]> {
  const { data, error } = await supabase.from('playlists').select('id, title, description').order('published_at');
  if (error) throw error;
  return (data ?? []) as PlaylistSummary[];
}

export async function getPlaylist(id: string): Promise<Playlist> {
  const { data: playlist, error: playlistError } = await supabase
    .from('playlists').select('id, title, description').eq('id', id).single();
  if (playlistError) throw playlistError;

  const { data: rows, error: tracksError } = await supabase
    .from('playlist_tracks')
    .select(`position, tracks (${TRACK_FIELDS})`)
    .eq('playlist_id', id)
    .order('position');
  if (tracksError) throw tracksError;

  const tracks = ((rows ?? []) as unknown as { tracks: Track }[]).map((r) => r.tracks);
  return { ...(playlist as PlaylistSummary), tracks };
}

// --- User-owned playlists: private to the owner, built from the same catalog above. ---

export type UserPlaylistSummary = { id: string; title: string; trackCount: number };
export type UserPlaylist = { id: string; title: string; isShared: boolean; tracks: Track[] };

export async function listMyPlaylists(ownerId: string): Promise<UserPlaylistSummary[]> {
  const { data, error } = await supabase
    .from('user_playlists')
    .select('id, title, user_playlist_tracks(count)')
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as unknown as { id: string; title: string; user_playlist_tracks: { count: number }[] }[])
    .map((p) => ({ id: p.id, title: p.title, trackCount: p.user_playlist_tracks[0]?.count ?? 0 }));
}

export async function createMyPlaylist(ownerId: string, title: string): Promise<string> {
  const { data, error } = await supabase.from('user_playlists').insert({ owner_id: ownerId, title }).select('id').single();
  if (error) throw error;
  return (data as { id: string }).id;
}

export async function renameMyPlaylist(id: string, title: string): Promise<void> {
  const { error } = await supabase.from('user_playlists').update({ title }).eq('id', id);
  if (error) throw error;
}

export async function deleteMyPlaylist(id: string): Promise<void> {
  const { error } = await supabase.from('user_playlists').delete().eq('id', id);
  if (error) throw error;
}

export async function getMyPlaylist(id: string): Promise<UserPlaylist> {
  const { data: playlist, error: playlistError } = await supabase
    .from('user_playlists').select('id, title, is_shared').eq('id', id).single();
  if (playlistError) throw playlistError;
  const p = playlist as { id: string; title: string; is_shared: boolean };

  const { data: rows, error: tracksError } = await supabase
    .from('user_playlist_tracks')
    .select(`added_at, tracks (${TRACK_FIELDS})`)
    .eq('playlist_id', id)
    .order('added_at');
  if (tracksError) throw tracksError;

  const tracks = ((rows ?? []) as unknown as { tracks: Track }[]).map((r) => r.tracks);
  return { id: p.id, title: p.title, isShared: p.is_shared, tracks };
}

export async function setPlaylistShared(id: string, isShared: boolean): Promise<void> {
  const { error } = await supabase.from('user_playlists').update({ is_shared: isShared }).eq('id', id);
  if (error) throw error;
}

// --- Shared playlists: view-only. A playlist's owner can mark it shared (is_shared
// on user_playlists, 0024); once shared, any signed-in user can view it (but not
// edit it) via this lookup -- RLS enforces the "view-only" half, not this function. ---

export type SharedPlaylist = { id: string; title: string; ownerName: string; tracks: Track[] };

export async function getSharedPlaylist(id: string): Promise<SharedPlaylist> {
  const { data: playlist, error: playlistError } = await supabase
    .from('user_playlists').select('id, title, owner_id, is_shared').eq('id', id).single();
  if (playlistError) throw playlistError;
  const p = playlist as { id: string; title: string; owner_id: string; is_shared: boolean };
  if (!p.is_shared) throw new Error('This playlist is not shared.');

  const [{ data: rows, error: tracksError }, { data: owner, error: ownerError }] = await Promise.all([
    supabase.from('user_playlist_tracks').select(`added_at, tracks (${TRACK_FIELDS})`).eq('playlist_id', id).order('added_at'),
    supabase.from('profiles').select('display_name').eq('id', p.owner_id).maybeSingle(),
  ]);
  if (tracksError) throw tracksError;
  if (ownerError) throw ownerError;

  const tracks = ((rows ?? []) as unknown as { tracks: Track }[]).map((r) => r.tracks);
  return { id: p.id, title: p.title, ownerName: (owner as { display_name: string } | null)?.display_name ?? 'A Nexa user', tracks };
}

const DUPLICATE_KEY = '23505';

export async function addTrackToMyPlaylist(playlistId: string, trackId: string): Promise<void> {
  const { error } = await supabase.from('user_playlist_tracks').insert({ playlist_id: playlistId, track_id: trackId });
  if (error && error.code !== DUPLICATE_KEY) throw error;
}

export async function removeTrackFromMyPlaylist(playlistId: string, trackId: string): Promise<void> {
  const { error } = await supabase.from('user_playlist_tracks').delete().eq('playlist_id', playlistId).eq('track_id', trackId);
  if (error) throw error;
}
