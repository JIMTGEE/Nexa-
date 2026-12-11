import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Image as ImageIcon, MessageCircle, Send, X } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import {
  addComment, createPost, likePost, listComments, listFeed, unlikePost, uploadPostImage,
  type Comment, type FeedPost,
} from '../../services/social';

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
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function loadFeed() {
    try { setPosts(await listFeed()); } catch { setError('Could not load the feed.'); }
  }
  useEffect(() => { void loadFeed(); }, []);

  function onPickImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setImage(file);
    setImagePreview((prev) => { if (prev) URL.revokeObjectURL(prev); return file ? URL.createObjectURL(file) : null; });
  }

  function clearImage() {
    setImage(null);
    setImagePreview((prev) => { if (prev) URL.revokeObjectURL(prev); return null; });
    if (fileInput.current) fileInput.current.value = '';
  }

  async function onPost(e: FormEvent) {
    e.preventDefault();
    setPosting(true); setError(null);
    try {
      const imagePath = image ? await uploadPostImage(me, image) : null;
      await createPost(me, content, imagePath);
      setContent(''); clearImage(); await loadFeed();
    }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not post. Try again in a few seconds.'); }
    finally { setPosting(false); }
  }

  function toggleLike(post: FeedPost) {
    setPosts((prev) => prev?.map((p) => (p.post_id === post.post_id
      ? { ...p, liked_by_me: !p.liked_by_me, like_count: p.like_count + (p.liked_by_me ? -1 : 1) }
      : p)) ?? prev);
    const action = post.liked_by_me ? unlikePost(post.post_id, me) : likePost(post.post_id, me);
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
        {imagePreview && (
          <div className="composer-image-preview">
            <img src={imagePreview} alt="" />
            <button type="button" className="icon-btn" aria-label="Remove image" onClick={clearImage}>
              <X aria-hidden="true" size={16} />
            </button>
          </div>
        )}
        {error && <p role="alert" className="error">{error}</p>}
        <div className="composer-actions">
          <input
            ref={fileInput} type="file" accept="image/*" onChange={onPickImage}
            className="sr-only" id="post-image-input"
          />
          <button type="button" className="icon-btn" aria-label="Add a photo" onClick={() => fileInput.current?.click()}>
            <ImageIcon aria-hidden="true" size={20} />
          </button>
          <button className="primary" disabled={posting || content.trim().length === 0}>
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
            <PostCard key={post.post_id} post={post} me={me} onToggleLike={toggleLike} onCommentAdded={bumpCommentCount} />
          ))}
        </ul>
      )}
    </section>
  );
}

function PostCard({
  post, me, onToggleLike, onCommentAdded,
}: {
  post: FeedPost; me: string; onToggleLike: (p: FeedPost) => void; onCommentAdded: (postId: string) => void;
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
        <span className="post-avatar" aria-hidden="true">{post.author_name.charAt(0).toUpperCase()}</span>
        <div>
          <Link to={`/profile/${post.author_id}`} className="post-author">{post.author_name}</Link>
          <p className="post-time">{timeAgo(post.created_at)}</p>
        </div>
      </div>
      <p className="post-content">{post.content}</p>
      {post.image_url && <img className="post-image" src={post.image_url} alt="" loading="lazy" />}
      <div className="post-actions">
        <button
          className={`post-action${post.liked_by_me ? ' liked' : ''}`} aria-pressed={post.liked_by_me}
          onClick={() => onToggleLike(post)}
        >
          <Heart aria-hidden="true" size={18} /> {post.like_count}
        </button>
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
