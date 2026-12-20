import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Gamepad2, Heart, MessageCircle, UserPlus } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import {
  describeNotification, listNotifications, markAllNotificationsRead, markNotificationRead,
  type NotificationItem,
} from '../../services/notifications';

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

function iconFor(kind: NotificationItem['kind']) {
  switch (kind) {
    case 'reaction': return Heart;
    case 'comment': return MessageCircle;
    case 'follow': return UserPlus;
    case 'message': return MessageCircle;
    case 'game_challenge':
    case 'game_turn':
    case 'game_result': return Gamepad2;
    default: return Bell;
  }
}

function linkFor(n: NotificationItem, me: string): string {
  switch (n.kind) {
    case 'follow': return `/profile/${n.actor_id}`;
    case 'message': return n.conversation_id ? `/chats/${n.conversation_id}` : '/chats';
    case 'game_challenge':
    case 'game_turn':
    case 'game_result': return n.match_id ? `/games/match/${n.match_id}` : '/games/challenges';
    case 'reaction':
    case 'comment':
    default: return `/profile/${me}`;
  }
}

export default function NotificationsPage() {
  const me = useAuth().session!.user.id;
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listNotifications(me).then(setItems).catch(() => setError('Could not load notifications.'));
  }, [me]);

  const unreadCount = items?.filter((n) => !n.read_at).length ?? 0;

  async function onOpen(n: NotificationItem) {
    if (n.read_at) return;
    setItems((prev) => prev && prev.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)));
    try { await markNotificationRead(n.id); } catch { /* optimistic update stands; next load will reconcile */ }
  }

  async function onMarkAllRead() {
    setItems((prev) => prev && prev.map((x) => (x.read_at ? x : { ...x, read_at: new Date().toISOString() })));
    try { await markAllNotificationsRead(me); } catch { setError('Could not mark all as read.'); }
  }

  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><Bell size={20} /></span>
        <h1>Notifications</h1>
        {unreadCount > 0 && (
          <button type="button" className="secondary notif-mark-all" onClick={() => void onMarkAllRead()}>
            Mark all read
          </button>
        )}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {items === null ? (
        <p role="status" className="status">Loading…</p>
      ) : items.length === 0 ? (
        <p className="empty">No notifications yet.</p>
      ) : (
        <ul className="notif-list">
          {items.map((n) => {
            const Icon = iconFor(n.kind);
            return (
              <li key={n.id}>
                <Link
                  to={linkFor(n, me)} onClick={() => void onOpen(n)}
                  className={`notif-item${n.read_at ? '' : ' unread'}`}
                >
                  <span className="icon-badge" aria-hidden="true"><Icon size={18} /></span>
                  <span className="notif-body">
                    <span className="notif-text">{describeNotification(n)}</span>
                    <span className="notif-time">{timeAgo(n.created_at)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
