/** The one shared <audio> element (PlayerProvider) only needs this shape to play
 *  something and show it in NowPlayingBar — it doesn't care whether the item is a
 *  music track, a podcast episode, or an audiobook chapter. Each content type's
 *  service maps its own rows onto this shape so all three can share one queue and
 *  one player, the same way tracks and user playlists already share one. */
export type Playable = {
  id: string;
  title: string;
  artist_name: string;
  artwork_path: string | null;
  playback_reference: string;
  duration_seconds: number | null;
};
