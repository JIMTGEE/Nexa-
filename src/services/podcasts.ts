import { supabase } from '../lib/supabase';
import type { Playable } from './playable';

export type ShowSummary = { id: string; slug: string; title: string; hostName: string; description: string };
export type EpisodeProgress = { positionSeconds: number; completed: boolean };
export type Episode = Playable & { episodeNumber: number; publishedAt: string; progress: EpisodeProgress | null };
export type ShowDetail = ShowSummary & { episodes: Episode[] };

type ShowRow = { id: string; slug: string; title: string; host_name: string; description: string };
type EpisodeRow = { id: string; title: string; playback_reference: string; duration_seconds: number | null; episode_number: number; published_at: string };
type ProgressRow = { episode_id: string; position_seconds: number; completed: boolean };

export async function listShows(): Promise<ShowSummary[]> {
  const { data, error } = await supabase
    .from('podcast_shows').select('id, slug, title, host_name, description').order('created_at');
  if (error) throw error;
  return ((data ?? []) as ShowRow[]).map((s) => ({ id: s.id, slug: s.slug, title: s.title, hostName: s.host_name, description: s.description }));
}

/** Episodes come back mapped onto the shared Playable shape (title/artist_name/etc.)
 *  so a show's whole episode list can be handed straight to player.play() -- the
 *  show's own title stands in for "artist_name" in the now-playing bar. */
export async function getShow(slug: string, userId: string): Promise<ShowDetail> {
  const { data: show, error: showError } = await supabase
    .from('podcast_shows').select('id, slug, title, host_name, description').eq('slug', slug).single();
  if (showError) throw showError;
  const s = show as ShowRow;

  const { data: episodeRows, error: episodeError } = await supabase
    .from('podcast_episodes')
    .select('id, title, playback_reference, duration_seconds, episode_number, published_at')
    .eq('show_id', s.id).order('episode_number');
  if (episodeError) throw episodeError;

  const episodeIds = ((episodeRows ?? []) as EpisodeRow[]).map((e) => e.id);
  const { data: progressRows, error: progressError } = episodeIds.length
    ? await supabase.from('podcast_progress').select('episode_id, position_seconds, completed').eq('user_id', userId).in('episode_id', episodeIds)
    : { data: [] as ProgressRow[], error: null };
  if (progressError) throw progressError;
  const progressByEpisode = new Map(((progressRows ?? []) as ProgressRow[]).map((p) => [p.episode_id, { positionSeconds: p.position_seconds, completed: p.completed }]));

  return {
    id: s.id, slug: s.slug, title: s.title, hostName: s.host_name, description: s.description,
    episodes: ((episodeRows ?? []) as EpisodeRow[]).map((e) => ({
      id: e.id, title: e.title, artist_name: s.title, artwork_path: null,
      playback_reference: e.playback_reference, duration_seconds: e.duration_seconds,
      episodeNumber: e.episode_number, publishedAt: e.published_at,
      progress: progressByEpisode.get(e.id) ?? null,
    })),
  };
}

export async function saveEpisodeProgress(userId: string, episodeId: string, positionSeconds: number, completed: boolean): Promise<void> {
  const { error } = await supabase.from('podcast_progress').upsert({
    user_id: userId, episode_id: episodeId, position_seconds: Math.max(0, Math.floor(positionSeconds)),
    completed, updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}
