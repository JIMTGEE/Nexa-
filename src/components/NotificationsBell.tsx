import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useAuth } from '../app/AuthProvider';
import { getUnreadNotificationCount, subscribeToNotifications } from '../services/notifications';

export default function NotificationsBell() {
  const me = useAuth().session!.user.id;
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getUnreadNotificationCount(me).then((n) => { if (!cancelled) setCount(n); }).catch(() => {});
    const unsubscribe = subscribeToNotifications(me, () => setCount((c) => c + 1));
    return () => { cancelled = true; unsubscribe(); };
  }, [me]);

  return (
    <Link to="/notifications" className="notif-bell" aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}>
      <Bell aria-hidden="true" size={20} />
      {count > 0 && <span className="notif-badge">{count > 9 ? '9+' : count}</span>}
    </Link>
  );
}
