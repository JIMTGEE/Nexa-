import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../app/AuthProvider';
import { messageBody } from '../../lib/validation';
import { blockUser, listMessages, sendMessage, subscribeToMessages, type Message } from '../../services/chat';

type Item = Message & { status?: 'sending' | 'failed' };
const fromServer = (m: Message): Item => ({ ...m, status: undefined });

export default function ConversationPage() {
  const { id = '' } = useParams();
  const { otherId, name } = (useLocation().state ?? {}) as { otherId?: string; name?: string };
  const navigate = useNavigate();
  const me = useAuth().session!.user.id;
  const [items, setItems] = useState<Item[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLLIElement>(null);

  // Merge by id, so realtime echoes, retries and optimistic rows never duplicate.
  const merge = useCallback((incoming: Item[]) => setItems((prev) => {
    const byId = new Map(prev.map((m) => [m.id, m]));
    for (const m of incoming) byId.set(m.id, { ...byId.get(m.id), ...m });
    return [...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  }), []);
  const setStatus = (mid: string, status: Item['status']) =>
    setItems((p) => p.map((m) => (m.id === mid ? { ...m, status } : m)));

  useEffect(() => {
    let active = true;
    setItems([]); setError(null);
    listMessages(id)
      .then((r) => { if (active) { merge(r.rows.map(fromServer)); setHasMore(r.hasMore); } })
      .catch(() => active && setError('Could not load messages.'));
    const stop = subscribeToMessages(id, (m) => merge([fromServer(m)]));
    return () => { active = false; stop(); };
  }, [id, merge]);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [items.length]);

  async function loadEarlier() {
    const first = items[0];
    if (!first) return;
    try {
      const r = await listMessages(id, { created_at: first.created_at, id: first.id });
      merge(r.rows.map(fromServer)); setHasMore(r.hasMore);
    } catch { setError('Could not load earlier messages.'); }
  }

  async function deliver(m: Item) {
    setStatus(m.id, 'sending');
    try { await sendMessage({ id: m.id, conversation_id: id, body: m.body }, me); setStatus(m.id, undefined); }
    catch { setStatus(m.id, 'failed'); }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = messageBody.safeParse(draft);
    if (!parsed.success) return;
    const m: Item = { id: crypto.randomUUID(), conversation_id: id, sender_id: me, body: parsed.data, created_at: new Date().toISOString(), status: 'sending' };
    setDraft(''); merge([m]); void deliver(m);
  }

  async function block() {
    if (!otherId || !window.confirm(`Block ${name ?? 'this person'}? You won’t be able to message each other.`)) return;
    try { await blockUser(me, otherId); navigate('/chats'); } catch { setError('Could not block this person.'); }
  }

  return (
    <section className="convo">
      <header>
        <h1>{name ?? 'Conversation'}</h1>
        {otherId && <button onClick={() => void block()}>Block</button>}
      </header>
      {error && <p role="alert" className="error">{error}</p>}
      {hasMore && <button onClick={() => void loadEarlier()}>Load earlier messages</button>}
      <ol className="messages" role="log" aria-live="polite" aria-label="Messages">
        {items.map((m) => (
          <li key={m.id} className={m.sender_id === me ? 'mine' : 'theirs'}>
            <p>{m.body}</p>
            <small>
              {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              {m.status === 'sending' && ' · Sending'}
              {m.status === 'failed' && <> · Not sent <button className="link" onClick={() => void deliver(m)}>Retry</button></>}
            </small>
          </li>
        ))}
        <li ref={endRef} aria-hidden="true" style={{ padding: 0, height: 0 }} />
      </ol>
      <form onSubmit={onSubmit} className="composer">
        <label className="sr-only" htmlFor="draft">Message</label>
        <input id="draft" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={2000} autoComplete="off" />
        <button className="primary" disabled={!draft.trim()}>Send</button>
      </form>
    </section>
  );
}
