import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { listConversations, searchPeople, startConversation, type ConversationSummary, type Person } from '../../services/chat';

export default function ChatsPage() {
  const me = useAuth().session!.user.id;
  const navigate = useNavigate();
  const [convos, setConvos] = useState<ConversationSummary[] | null>(null);
  const [query, setQuery] = useState('');
  const [people, setPeople] = useState<Person[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { listConversations().then(setConvos).catch(() => setError('Could not load your chats.')); }, []);
  useEffect(() => {
    const t = setTimeout(() => searchPeople(query, me).then(setPeople).catch(() => setError('Search failed.')), 250);
    return () => clearTimeout(t);
  }, [query, me]);

  async function open(p: Person) {
    try { navigate(`/chats/${await startConversation(p.id)}`, { state: { otherId: p.id, name: p.display_name } }); }
    catch { setError('You can’t message this person.'); }
  }

  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><MessageCircle size={20} /></span>
        <h1>Chats</h1>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      <label>Find someone by name
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      {people.length > 0 && (
        <ul className="list">
          {people.map((p) => (
            <li key={p.id} className="person-row">
              <Link to={`/profile/${p.id}`} className="person-name">{p.display_name}</Link>
              <button onClick={() => void open(p)}>Message</button>
            </li>
          ))}
        </ul>
      )}
      {convos === null ? <p role="status" className="status">Loading…</p>
        : convos.length === 0 ? <p className="empty">No chats yet. Search for a name above to start one.</p>
        : (
          <ul className="list">
            {convos.map((c) => (
              <li key={c.conversation_id}>
                <Link to={`/chats/${c.conversation_id}`} state={{ otherId: c.other_user_id, name: c.other_name }}>{c.other_name}</Link>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}
