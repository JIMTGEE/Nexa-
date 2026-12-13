import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { subscribePresence, type PresenceMap } from '../services/presence';
import { useAuth } from './AuthProvider';

const Ctx = createContext<PresenceMap>({});
/** 'online' | 'away' | 'offline' (absent from the map) for one user id. */
export const usePresenceStatus = (userId: string | undefined) => {
  const map = useContext(Ctx);
  return userId ? (map[userId] ?? 'offline') : 'offline';
};

export function PresenceProvider({ children }: { children: ReactNode }) {
  const me = useAuth().session?.user.id;
  const [map, setMap] = useState<PresenceMap>({});
  useEffect(() => {
    if (!me) return;
    return subscribePresence(me, setMap);
  }, [me]);
  return <Ctx.Provider value={map}>{children}</Ctx.Provider>;
}
