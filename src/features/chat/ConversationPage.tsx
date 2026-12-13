import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Image as ImageIcon, Mic, Paperclip, Square, Video, X } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import PresenceDot from '../../components/PresenceDot';
import { messageBody } from '../../lib/validation';
import { subscribeTyping } from '../../services/presence';
import {
  blockUser, listMessages, reportUser, sendMessage, subscribeToMessages,
  uploadMessageAudio, uploadMessageFile, uploadMessageImage, uploadMessageVideo,
  type Message,
} from '../../services/chat';

type Item = Message & { status?: 'sending' | 'failed' };
const fromServer = (m: Message): Item => ({ ...m, status: undefined });
const blankMedia = { image_url: null, video_url: null, audio_url: null, file_url: null, file_name: null } as const;

type PendingMedia =
  | { kind: 'image'; file: File; previewUrl: string }
  | { kind: 'video'; file: File; previewUrl: string }
  | { kind: 'file'; file: File; previewUrl: string; name: string }
  | { kind: 'audio'; blob: Blob; ext: string; previewUrl: string };

function captionFor(pending: PendingMedia): string {
  switch (pending.kind) {
    case 'image': return '📷 Photo';
    case 'video': return '🎥 Video';
    case 'file': return `📄 ${pending.name}`;
    case 'audio': return '🎤 Voice note';
  }
}

const REPORT_CATEGORIES = [
  ['harassment', 'Harassment or bullying'],
  ['spam', 'Spam or scam'],
  ['inappropriate_content', 'Inappropriate content'],
  ['other', 'Something else'],
] as const;

export default function ConversationPage() {
  const { id = '' } = useParams();
  const { otherId, name } = (useLocation().state ?? {}) as { otherId?: string; name?: string };
  const navigate = useNavigate();
  const me = useAuth().session!.user.id;
  const [items, setItems] = useState<Item[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [draft, setDraft] = useState('');
  const [media, setMedia] = useState<PendingMedia | null>(null);
  const [recording, setRecording] = useState(false);
  const [typingUntil, setTypingUntil] = useState(0);
  const [, forceTick] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportCategory, setReportCategory] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportSent, setReportSent] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const endRef = useRef<HTMLLIElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const pendingMediaRef = useRef<Map<string, PendingMedia>>(new Map());
  const typingApiRef = useRef<{ stop: () => void; notifyTyping: () => void } | null>(null);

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

  // Typing indicator: ephemeral broadcast, nothing persisted. Re-check every
  // 500ms so the "typing…" line clears itself ~3s after the last signal.
  useEffect(() => {
    const api = subscribeTyping(id, me, () => setTypingUntil(Date.now() + 3000));
    typingApiRef.current = api;
    return () => { api.stop(); typingApiRef.current = null; };
  }, [id, me]);
  useEffect(() => {
    if (typingUntil === 0) return;
    const t = setInterval(() => forceTick((n) => n + 1), 500);
    return () => clearInterval(t);
  }, [typingUntil]);
  const showTyping = typingUntil > Date.now();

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

  /** Leaves status 'sending' on success rather than clearing it: the realtime
   *  echo (fromServer) will overwrite this same id with the enriched row --
   *  real signed media URLs included -- and clear the status itself. */
  async function deliverMedia(m: Item, pending: PendingMedia) {
    setStatus(m.id, 'sending');
    try {
      let media: Parameters<typeof sendMessage>[2];
      if (pending.kind === 'image') media = { imagePath: await uploadMessageImage(id, me, pending.file) };
      else if (pending.kind === 'video') media = { videoPath: await uploadMessageVideo(id, me, pending.file) };
      else if (pending.kind === 'file') media = { filePath: await uploadMessageFile(id, me, pending.file), fileName: pending.name };
      else media = { audioPath: await uploadMessageAudio(id, me, pending.blob, pending.ext) };
      await sendMessage({ id: m.id, conversation_id: id, body: m.body }, me, media);
      pendingMediaRef.current.delete(m.id);
    } catch { setStatus(m.id, 'failed'); }
  }

  function retry(m: Item) {
    const pending = pendingMediaRef.current.get(m.id);
    if (pending) void deliverMedia(m, pending);
    else void deliver(m);
  }

  function clearMedia() {
    if (media) URL.revokeObjectURL(media.previewUrl);
    setMedia(null);
    if (imageInput.current) imageInput.current.value = '';
    if (videoInput.current) videoInput.current.value = '';
    if (fileInput.current) fileInput.current.value = '';
  }

  function onPickFile(kind: 'image' | 'video' | 'file', e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (media) URL.revokeObjectURL(media.previewUrl);
    const previewUrl = URL.createObjectURL(file);
    setMedia(kind === 'file' ? { kind, file, previewUrl, name: file.name } : { kind, file, previewUrl });
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recordedChunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) recordedChunksRef.current.push(e.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordedChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const ext = (recorder.mimeType || 'audio/webm').includes('ogg') ? 'ogg' : 'webm';
        setMedia({ kind: 'audio', blob, ext, previewUrl: URL.createObjectURL(blob) });
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError('Microphone access was denied or is unavailable.');
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    setRecording(false);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (media) {
      const pending = media;
      const caption = text.length > 0 ? messageBody.parse(text) : captionFor(pending);
      const newId = crypto.randomUUID();
      const m: Item = {
        id: newId, conversation_id: id, sender_id: me, body: caption, created_at: new Date().toISOString(),
        status: 'sending', ...blankMedia,
      };
      pendingMediaRef.current.set(newId, pending);
      setDraft(''); clearMedia(); merge([m]); void deliverMedia(m, pending);
      return;
    }
    const parsed = messageBody.safeParse(text);
    if (!parsed.success) return;
    const m: Item = {
      id: crypto.randomUUID(), conversation_id: id, sender_id: me, body: parsed.data, created_at: new Date().toISOString(),
      status: 'sending', ...blankMedia,
    };
    setDraft(''); merge([m]); void deliver(m);
  }

  async function block() {
    if (!otherId || !window.confirm(`Block ${name ?? 'this person'}? You won’t be able to message each other.`)) return;
    try { await blockUser(me, otherId); navigate('/chats'); } catch { setError('Could not block this person.'); }
  }

  async function submitReport(e: FormEvent) {
    e.preventDefault();
    if (!otherId || !reportCategory) return;
    setReportSubmitting(true); setReportError(null);
    try {
      await reportUser(me, otherId, reportCategory, reportDescription);
      setReportSent(true); setReportOpen(false); setReportCategory(''); setReportDescription('');
    } catch {
      setReportError('Could not send the report — try again.');
    } finally {
      setReportSubmitting(false);
    }
  }

  return (
    <section className="convo">
      <header>
        <h1>
          {otherId && <PresenceDot userId={otherId} />}
          {otherId ? <Link to={`/profile/${otherId}`} className="convo-title-link">{name ?? 'Conversation'}</Link> : (name ?? 'Conversation')}
        </h1>
        {otherId && (
          <div className="convo-actions">
            <button onClick={() => { setReportOpen((o) => !o); setReportSent(false); }}>Report</button>
            <button onClick={() => void block()}>Block</button>
          </div>
        )}
      </header>
      {error && <p role="alert" className="error">{error}</p>}
      {reportSent && <p role="status" className="notice">Report sent. Thanks for letting us know.</p>}
      {reportOpen && (
        <form onSubmit={(e) => void submitReport(e)} className="report-form">
          <label>Reason
            <select value={reportCategory} onChange={(e) => setReportCategory(e.target.value)} required>
              <option value="" disabled>Choose a reason</option>
              {REPORT_CATEGORIES.map(([value, categoryLabel]) => (
                <option key={value} value={value}>{categoryLabel}</option>
              ))}
            </select>
          </label>
          <label>Details (optional)
            <textarea
              value={reportDescription} maxLength={1000} rows={3}
              onChange={(e) => setReportDescription(e.target.value)}
            />
          </label>
          {reportError && <p role="alert" className="error">{reportError}</p>}
          <div className="report-form-actions">
            <button type="button" onClick={() => setReportOpen(false)}>Cancel</button>
            <button className="primary" disabled={reportSubmitting || !reportCategory}>
              {reportSubmitting ? 'Sending…' : 'Send report'}
            </button>
          </div>
        </form>
      )}
      {hasMore && <button onClick={() => void loadEarlier()}>Load earlier messages</button>}
      <ol className="messages" role="log" aria-live="polite" aria-label="Messages">
        {items.map((m) => (
          <li key={m.id} className={m.sender_id === me ? 'mine' : 'theirs'}>
            {m.image_url && <img className="msg-image" src={m.image_url} alt="" loading="lazy" />}
            {m.video_url && <video className="msg-video" src={m.video_url} controls />}
            {m.audio_url && <audio className="msg-audio" src={m.audio_url} controls />}
            {m.file_url && (
              <a className="msg-file" href={m.file_url} target="_blank" rel="noreferrer">
                <Paperclip aria-hidden="true" size={16} /> {m.file_name ?? 'File'}
              </a>
            )}
            <p>{m.body}</p>
            <small>
              {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              {m.status === 'sending' && ' · Sending'}
              {m.status === 'failed' && <> · Not sent <button className="link" onClick={() => retry(m)}>Retry</button></>}
            </small>
          </li>
        ))}
        <li ref={endRef} aria-hidden="true" style={{ padding: 0, height: 0 }} />
      </ol>
      {showTyping && <p className="typing-indicator" aria-live="polite">{name ?? 'They'} are typing…</p>}
      {media && (
        <div className="composer-media-preview">
          {media.kind === 'image' && <img src={media.previewUrl} alt="" />}
          {media.kind === 'video' && <video src={media.previewUrl} controls />}
          {media.kind === 'audio' && <audio src={media.previewUrl} controls />}
          {media.kind === 'file' && <span className="composer-file-chip"><Paperclip aria-hidden="true" size={16} /> {media.name}</span>}
          <button type="button" className="icon-btn" aria-label="Remove attachment" onClick={clearMedia}>
            <X aria-hidden="true" size={16} />
          </button>
        </div>
      )}
      <form onSubmit={onSubmit} className="composer">
        <input
          ref={imageInput} type="file" accept="image/*" className="sr-only"
          onChange={(e) => onPickFile('image', e)}
        />
        <input
          ref={videoInput} type="file" accept="video/*" className="sr-only"
          onChange={(e) => onPickFile('video', e)}
        />
        <input
          ref={fileInput} type="file" className="sr-only"
          onChange={(e) => onPickFile('file', e)}
        />
        <button
          type="button" className="icon-btn" aria-label="Add a photo" disabled={recording}
          onClick={() => imageInput.current?.click()}
        >
          <ImageIcon aria-hidden="true" size={20} />
        </button>
        <button
          type="button" className="icon-btn" aria-label="Add a video" disabled={recording}
          onClick={() => videoInput.current?.click()}
        >
          <Video aria-hidden="true" size={20} />
        </button>
        <button
          type="button" className="icon-btn" aria-label="Add a file" disabled={recording}
          onClick={() => fileInput.current?.click()}
        >
          <Paperclip aria-hidden="true" size={20} />
        </button>
        <button
          type="button" className={`icon-btn${recording ? ' active' : ''}`}
          aria-label={recording ? 'Stop recording' : 'Record a voice note'}
          onClick={() => (recording ? stopRecording() : void startRecording())}
        >
          {recording ? <Square aria-hidden="true" size={18} /> : <Mic aria-hidden="true" size={20} />}
        </button>
        <label className="sr-only" htmlFor="draft">Message</label>
        <input
          id="draft" value={draft} maxLength={2000} autoComplete="off"
          onChange={(e) => { setDraft(e.target.value); if (e.target.value.trim()) typingApiRef.current?.notifyTyping(); }}
        />
        <button className="primary" disabled={recording || (!draft.trim() && !media)}>Send</button>
      </form>
    </section>
  );
}
