import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, BarChart3, Image as ImageIcon, MessageCircle, Music2, Plus, Send, Video, X } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import PollBlock from '../../components/PollBlock';
import ReactionBar from '../../components/ReactionBar';
import {
  addComment, clearReaction, createPollPost, createPost, listComments, listFeed, setReaction,
  uploadPostAudio, uploadPostImage, uploadPostVideo, voteInPoll,
  type Comment, type FeedPost, type ReactionKind,
} from '../../services/social';

const MAX_POLL_OPTIONS = 4;
type MediaKind = 'image' | 'video' | 'audio';
type PendingMedia = { kind: MediaKind; file: File; previewUrl: string };

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export default function HomePage() {
  const me = useAuth().session!.user.id;
  const [posts, setPosts] = useState<FeedPost[] | null>(null);
  const [content, setContent] = useState('');
  const [media, setMedia] = useState<PendingMedia | null>(null);
  const [pollMode, setPollMode] = useState(false);
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const audioInput = useRef<HTMLInputElement>(null);

  async function loadFeed() {
    try { setPosts(await listFeed(me)); } catch { setError('Could not load the feed.'); }
  }
  useEffect(() => { void loadFeed(); }, []);

  function onPickMedia(kind: MediaKind, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMedia((prev) => { if (prev) URL.revokeObjectURL(prev.previewUrl); return { kind, file, previewUrl: URL.createObjectURL(file) }; });
  }

  function clearMedia() {
    setMedia((prev) => { if (prev) URL.revokeObjectURL(prev.previewUrl); return null; });
    if (imageInput.current) imageInput.current.value = '';
    if (videoInput.current) videoInput.current.value = '';
    if (audioInput.current) audioInput.current.value = '';
  }

  function togglePollMode() {
    setPollMode((prev) => {
      if (!prev) clearMedia();
      return !prev;
    });
    setPollOptions(['', '']);
  }

  function setPollOption(i: number, value: string) {
    setPollOptions((prev) => prev.map((o, idx) => (idx === i ? value : o)));
  }

  function addPollOption() {
    setPollOptions((prev) => (prev.length < MAX_POLL_OPTIONS ? [...prev, ''] : prev));
  }

  function removePollOption(i: number) {
    setPollOptions((prev) => (prev.length > 2 ? prev.filter((_, idx) => idx !== i) : prev));
  }

  const validPollOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
  const canPost = pollMode ? content.trim().length > 0 && validPollOptions.length >= 2 : content.trim().length > 0;

  async function onPost(e: FormEvent) {
    e.preventDefault();
    setPosting(true); setError(null);
    try {
      if (pollMode) {
        await createPollPost(me, content, validPollOptions);
      } else {
        const imagePath = media?.kind === 'image' ? await uploadPostImage(me, media.file) : null;
        const videoPath = media?.kind === 'video' ? await uploadPostVideo(me, media.file) : null;
        const audioPath = media?.kind === 'audio' ? await uploadPostAudio(me, media.file) : null;
        await createPost(me, content, { imagePath, videoPath, audioPath });
      }
      setContent(''); clearMedia(); setPollMode(false); setPollOptions(['', '']);
      await loadFeed();
    }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not post. Try again in a few seconds.'); }
    finally { setPosting(false); }
  }

  function onVote(post: FeedPost, optionId: string) {
    if (!post.poll) return;
    const prevVote = post.poll.myVote;
    const options = post.poll.options.map((o) => {
      if (o.id === prevVote && o.id !== optionId) return { ...o, votes: Math.max(0, o.votes - 1) };
      if (o.id === optionId && o.id !== prevVote) return { ...o, votes: o.votes + 1 };
      return o;
    });
    const nextPoll = { options, myVote: optionId };
    setPosts((prev) => prev?.map((p) => (p.post_id === post.post_id ? { ...p, poll: nextPoll } : p)) ?? prev);
    void voteInPoll(post.post_id, optionId, me).catch(() => void loadFeed());
  }

  function toggleReaction(post: FeedPost, kind: ReactionKind) {
    const prevMine = post.reactions.myReaction;
    const counts = { ...post.reactions.counts };
    if (prevMine) counts[prevMine] = Math.max(0, (counts[prevMine] ?? 1) - 1);
    if (prevMine !== kind) counts[kind] = (counts[kind] ?? 0) + 1;
    const nextReactions = { counts, myReaction: prevMine === kind ? null : kind };
    setPosts((prev) => prev?.map((p) => (p.post_id === post.post_id ? { ...p, reactions: nextReactions } : p)) ?? prev);
    const action = prevMine === kind ? clearReaction(post.post_id, me) : setReaction(post.post_id, me, kind);
    void action.catch(() => void loadFeed());
  }

  function bumpCommentCount(postId: string) {
    setPosts((prev) => prev?.map((p) => (p.post_id === postId ? { ...p, comment_count: p.comment_count + 1 } : p)) ?? prev);
  }

  return (
    <section>
      <p className="home-sub">What's on your mind?</p>

      <form className="composer-card" onSubmit={onPost}>
        <textarea
          value={content} onChange={(e) => setContent(e.target.value)} maxLength={1000}
          placeholder="Share something with Nexa…" aria-label="Write a post" required
        />
        {media && !pollMode && (
          <div className="composer-media-preview">
            {media.kind === 'image' && <img src={media.previewUrl} alt="" />}
            {media.kind === 'video' && <video src={media.previewUrl} controls />}
            {media.kind === 'audio' && <audio src={media.previewUrl} controls />}
            <button type="button" className="icon-btn" aria-label="Remove attachment" onClick={clearMedia}>
              <X aria-hidden="true" size={16} />
            </button>
          </div>
        )}
        {pollMode && (
          <div className="composer-poll">
            {pollOptions.map((value, i) => (
              <div key={i} className="composer-poll-option">
                <input
                  value={value} onChange={(e) => setPollOption(i, e.target.value)} maxLength={80}
                  placeholder={`Option ${i + 1}`} aria-label={`Poll option ${i + 1}`}
                />
                {pollOptions.length > 2 && (
                  <button type="button" className="icon-btn" aria-label="Remove option" onClick={() => removePollOption(i)}>
                    <X aria-hidden="true" size={16} />
                  </button>
                )}
              </div>
            ))}
            {pollOptions.length < MAX_POLL_OPTIONS && (
              <button type="button" className="secondary composer-poll-add" onClick={addPollOption}>
                <Plus aria-hidden="true" size={16} /> Add option
              </button>
            )}
          </div>
        )}
        {error && <p role="alert" className="error">{error}</p>}
        <div className="composer-actions">
          <div className="composer-attach-actions">
            <input
              ref={imageInput} type="file" accept="image/*" onChange={(e) => onPickMedia('image', e)}
              className="sr-only" id="post-image-input"
            />
            <input
              ref={videoInput} type="file" accept="video/*" onChange={(e) => onPickMedia('video', e)}
              className="sr-only" id="post-video-input"
            />
            <input
              ref={audioInput} type="file" accept="audio/*" onChange={(e) => onPickMedia('audio', e)}
              className="sr-only" id="post-audio-input"
            />
            <button
              type="button" className="icon-btn" aria-label="Add a photo" disabled={pollMode}
              onClick={() => imageInput.current?.click()}
            >
              <ImageIcon aria-hidden="true" size={20} />
            </button>
            <button
              type="button" className="icon-btn" aria-label="Add a video" disabled={pollMode}
              onClick={() => videoInput.current?.click()}
            >
              <Video aria-hidden="true" size={20} />
            </button>
            <button
              type="button" className="icon-btn" aria-label="Add audio" disabled={pollMode}
              onClick={() => audioInput.current?.click()}
            >
              <Music2 aria-hidden="true" size={20} />
            </button>
            <button
              type="button" className={`icon-btn${pollMode ? ' active' : ''}`} aria-label="Make a poll" aria-pressed={pollMode}
              onClick={togglePollMode}
            >
              <BarChart3 aria-hidden="true" size={20} />
            </button>
          </div>
          <button className="primary" disabled={posting || !canPost}>
            {posting && <span className="spinner" aria-hidden="true" />}
            Post
          </button>
        </div>
      </form>

      {posts === null ? (
        <p role="status" className="status">Loading…</p>
      ) : posts.length === 0 ? (
        <p className="empty">No posts yet — be the first to share something.</p>
      ) : (
        <ul className="feed">
          {posts.map((post) => (
            <PostCard
              key={post.post_id} post={post} me={me} onToggleReaction={toggleReaction}
              onCommentAdded={bumpCommentCount} onVote={onVote}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function PostCard({
  post, me, onToggleReaction, onCommentAdded, onVote,
}: {
  post: FeedPost; me: string; onToggleReaction: (p: FeedPost, kind: ReactionKind) => void;
  onCommentAdded: (postId: string) => void; onVote: (p: FeedPost, optionId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  async function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next && comments === null) {
      try { setComments(await listComments(post.post_id)); } catch { setComments([]); }
    }
  }

  async function onComment(e: FormEvent) {
    e.preventDefault();
    if (draft.trim().length === 0) return;
    setSending(true);
    try {
      await addComment(post.post_id, me, draft);
      setDraft('');
      setComments(await listComments(post.post_id));
      onCommentAdded(post.post_id);
    } catch { /* keep the draft so the user can retry */ }
    finally { setSending(false); }
  }

  return (
    <li className="post-card">
      <div className="post-head">
        {post.authorAvatarUrl ? (
          <img className="post-avatar post-avatar-img" src={post.authorAvatarUrl} alt="" />
        ) : (
          <span className="post-avatar" aria-hidden="true">{post.author_name.charAt(0).toUpperCase()}</span>
        )}
        <div>
          <Link to={`/profile/${post.author_id}`} className="post-author">
            {post.author_name}
            {post.authorVerified && <BadgeCheck className="verified-badge" size={15} aria-label="Verified" />}
          </Link>
          <p className="post-time">{timeAgo(post.created_at)}</p>
        </div>
      </div>
      <p className="post-content">{post.content}</p>
      {post.image_url && <img className="post-image" src={post.image_url} alt="" loading="lazy" />}
      {post.video_url && <video className="post-video" src={post.video_url} controls />}
      {post.audio_url && <audio className="post-audio" src={post.audio_url} controls />}
      {post.poll && <PollBlock poll={post.poll} onVote={(optionId) => onVote(post, optionId)} />}
      <div className="post-actions">
        <ReactionBar reactions={post.reactions} onToggle={(kind) => onToggleReaction(post, kind)} />
        <button className="post-action" aria-expanded={open} onClick={() => void toggleOpen()}>
          <MessageCircle aria-hidden="true" size={18} /> {post.comment_count}
        </button>
      </div>
      {open && (
        <div className="comments">
          {comments === null ? (
            <p className="status">Loading…</p>
          ) : comments.length === 0 ? (
            <p className="empty">No comments yet.</p>
          ) : (
            comments.map((c) => (
              <p key={c.comment_id} className="comment">
                <Link to={`/profile/${c.author_id}`} className="comment-author">{c.author_name}</Link>
                {c.content}
              </p>
            ))
          )}
          <form className="comment-form" onSubmit={onComment}>
            <input
              value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={500}
              placeholder="Write a comment…" aria-label="Write a comment"
            />
            <button className="icon-btn" disabled={sending} aria-label="Send comment">
              <Send aria-hidden="true" size={18} />
            </button>
          </form>
        </div>
      )}
    </li>
  );
}
