import { supabase } from '../lib/supabase';

export type Track = {
  id: string;
  title: string;
  artist_name: string;
  artwork_path: string | null;
  playback_reference: string;
  duration_seconds: number | null;
};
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
export type UserPlaylist = { id: string; title: string; tracks: Track[] };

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
    .from('user_playlists').select('id, title').eq('id', id).single();
  if (playlistError) throw playlistError;

  const { data: rows, error: tracksError } = await supabase
    .from('user_playlist_tracks')
    .select(`added_at, tracks (${TRACK_FIELDS})`)
    .eq('playlist_id', id)
    .order('added_at');
  if (tracksError) throw tracksError;

  const tracks = ((rows ?? []) as unknown as { tracks: Track }[]).map((r) => r.tracks);
  return { ...(playlist as { id: string; title: string }), tracks };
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
