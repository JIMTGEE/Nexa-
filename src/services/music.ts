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
