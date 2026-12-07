import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gamepad2, GraduationCap, MessageCircle, Music } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { getMyProfile } from '../../services/account';

const SECTIONS = [
  { to: '/chats', label: 'Chats', desc: 'Pick up where you left off', icon: MessageCircle },
  { to: '/music', label: 'Music', desc: 'Your playlists and the full catalog', icon: Music },
  { to: '/games', label: 'Games', desc: 'A quick round of Goal Rush', icon: Gamepad2 },
  { to: '/learn', label: 'Learn', desc: 'Keep a lesson streak going', icon: GraduationCap },
] as const;

export default function HomePage() {
  const me = useAuth().session!.user.id;
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getMyProfile(me).then((p) => { if (active) setName(p.display_name); }).catch(() => {});
    return () => { active = false; };
  }, [me]);

  return (
    <section>
      <h1 className="home-greeting">{name ? `Hey ${name}` : 'Welcome back'}</h1>
      <p className="home-sub">Everything you need is one tap away.</p>
      <div className="home-grid">
        {SECTIONS.map(({ to, label, desc, icon: Icon }) => (
          <Link key={to} to={to} className="home-card">
            <span className="icon-badge" aria-hidden="true"><Icon size={22} /></span>
            <h3>{label}</h3>
            <p>{desc}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
