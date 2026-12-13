import { supabase } from '../lib/supabase';

export type PresenceStatus = 'online' | 'away';
export type PresenceMap = Record<string, PresenceStatus>;

const IDLE_MS = 60_000;

/** One app-wide presence channel: every signed-in client tracks its own status
 *  (derived from tab visibility + a short idle timer, not a real-time call) and
 *  receives everyone else's. "Offline" is simply absent from the map -- there is
 *  nothing to store or clean up server-side, the channel's own presence state
 *  already drops a client the moment it disconnects. */
export function subscribePresence(me: string, onChange: (map: PresenceMap) => void): () => void {
  const channel = supabase.channel('presence:app', { config: { presence: { key: me } } });

  function computeMap(): PresenceMap {
    const state = channel.presenceState<{ status: PresenceStatus }>();
    const map: PresenceMap = {};
    for (const [userId, entries] of Object.entries(state)) {
      map[userId] = entries.some((e) => e.status === 'online') ? 'online' : 'away';
    }
    return map;
  }

  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  function track(status: PresenceStatus) { void channel.track({ status }); }

  function resetIdle() {
    track(document.visibilityState === 'visible' ? 'online' : 'away');
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => track('away'), IDLE_MS);
  }

  const onActivity = () => resetIdle();
  const onVisibility = () => resetIdle();

  channel
    .on('presence', { event: 'sync' }, () => onChange(computeMap()))
    .on('presence', { event: 'join' }, () => onChange(computeMap()))
    .on('presence', { event: 'leave' }, () => onChange(computeMap()))
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') resetIdle();
    });

  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pointerdown', onActivity);
  window.addEventListener('keydown', onActivity);

  return () => {
    if (idleTimer) clearTimeout(idleTimer);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pointerdown', onActivity);
    window.removeEventListener('keydown', onActivity);
    void channel.untrack();
    void supabase.removeChannel(channel);
  };
}

/** Ephemeral per-conversation "typing..." signal -- broadcast only, nothing
 *  persisted. Fires at most once every 2s while the composer has text. */
export function subscribeTyping(
  conversationId: string, me: string, onTyping: (userId: string) => void,
): { stop: () => void; notifyTyping: () => void } {
  const channel = supabase.channel(`typing:${conversationId}`)
    .on('broadcast', { event: 'typing' }, (p) => {
      const userId = (p.payload as { user_id?: string }).user_id;
      if (userId && userId !== me) onTyping(userId);
    })
    .subscribe();

  let last = 0;
  function notifyTyping() {
    const now = Date.now();
    if (now - last < 2000) return;
    last = now;
    void channel.send({ type: 'broadcast', event: 'typing', payload: { user_id: me } });
  }

  return { stop: () => void supabase.removeChannel(channel), notifyTyping };
}
