import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import PresenceDot from '../../components/PresenceDot';
import { listConversations, listPeople, startConversation, type ConversationSummary, type Person } from '../../services/chat';
import { follow, unfollow } from '../../services/social';

export default function ChatsPage() {
  const me = useAuth().session!.user.id;
  const navigate = useNavigate();
  const [convos, setConvos] = useState<ConversationSummary[] | null>(null);
  const [query, setQuery] = useState('');
  const [people, setPeople] = useState<Person[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { listConversations().then(setConvos).catch(() => setError('Could not load your chats.')); }, []);
  useEffect(() => {
    const t = setTimeout(() => listPeople(query).then(setPeople).catch(() => setError('Could not load people.')), 250);
    return () => clearTimeout(t);
  }, [query]);

  async function open(p: Person) {
    try { navigate(`/chats/${await startConversation(p.id)}`, { state: { otherId: p.id, name: p.display_name } }); }
    catch { setError('You can’t message this person.'); }
  }

  async function toggleFollow(p: Person) {
    const wasFollowing = Boolean(p.following);
    setPeople((prev) => prev && prev.map((x) => (x.id === p.id ? { ...x, following: !wasFollowing } : x)));
    try { wasFollowing ? await unfollow(me, p.id) : await follow(me, p.id); }
    catch {
      setError('Could not update follow status.');
      setPeople((prev) => prev && prev.map((x) => (x.id === p.id ? { ...x, following: wasFollowing } : x)));
    }
  }

  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><MessageCircle size={20} /></span>
        <h1>Chats</h1>
      </div>
      {error && <p role="alert" className="error">{error}</p>}

      <h2>People on Nexa</h2>
      <label>Find someone by name
        <input type="search" placeholder="Search, or leave blank to browse everyone" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      {people === null ? (
        <p role="status" className="status">Loading…</p>
      ) : people.length === 0 ? (
        <p className="empty">No one found.</p>
      ) : (
        <ul className="list">
          {people.map((p) => (
            <li key={p.id} className="person-row">
              <span className="person-identity">
                <PresenceDot userId={p.id} />
                <Link to={`/profile/${p.id}`} className="person-name">{p.display_name}</Link>
              </span>
              <div className="person-actions">
                <button className={p.following ? 'secondary' : 'primary'} onClick={() => void toggleFollow(p)}>
                  {p.following ? 'Following' : 'Follow'}
                </button>
                <button className="icon-btn" aria-label={`Message ${p.display_name}`} onClick={() => void open(p)}>
                  <MessageCircle size={18} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2>Your chats</h2>
      {convos === null ? <p role="status" className="status">Loading…</p>
        : convos.length === 0 ? <p className="empty">No chats yet. Follow or message someone above to start one.</p>
        : (
          <ul className="list">
            {convos.map((c) => (
              <li key={c.conversation_id}>
                <Link to={`/chats/${c.conversation_id}`} state={{ otherId: c.other_user_id, name: c.other_name }}>
                  <PresenceDot userId={c.other_user_id} /> {c.other_name}
                </Link>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}
