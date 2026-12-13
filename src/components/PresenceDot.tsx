import { usePresenceStatus } from '../app/PresenceProvider';

export default function PresenceDot({ userId }: { userId: string | undefined }) {
  const status = usePresenceStatus(userId);
  const label = status === 'online' ? 'Online' : status === 'away' ? 'Away' : 'Offline';
  return <span className={`presence-dot ${status}`} role="status" aria-label={label} title={label} />;
}
