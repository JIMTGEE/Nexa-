import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, MessageCircle } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import {
  follow, getProfilePage, listUserPosts, unfollow,
  type ProfilePage as ProfileData, type UserPost,
} from '../../services/social';
import { startConversation } from '../../services/chat';

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const me = useAuth().session!.user.id;
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [posts, setPosts] = useState<UserPost[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setProfile(null); setPosts(null); setError(null);
    Promise.all([getProfilePage(id), listUserPosts(id)])
      .then(([p, userPosts]) => { if (active) { setProfile(p); setPosts(userPosts); } })
      .catch(() => { if (active) setError('Could not load this profile.'); });
    return () => { active = false; };
  }, [id]);

  async function toggleFollow() {
    if (!profile || !id) return;
    setBusy(true);
    const wasFollowing = profile.followed_by_me;
    setProfile({ ...profile, followed_by_me: !wasFollowing, follower_count: profile.follower_count + (wasFollowing ? -1 : 1) });
    try { wasFollowing ? await unfollow(me, id) : await follow(me, id); }
    catch { setError('Could not update follow status.'); setProfile(profile); }
    finally { setBusy(false); }
  }

  async function message() {
    if (!id || !profile) return;
    try { navigate(`/chats/${await startConversation(id)}`, { state: { otherId: id, name: profile.display_name } }); }
    catch { setError('You can’t message this person.'); }
  }

  if (error && !profile) return <section><p role="alert" className="error">{error}</p></section>;
  if (!profile) return <p role="status" className="status">Loading…</p>;

  const isMe = id === me;

  return (
    <section>
      <div className="profile-head">
        <span className="profile-avatar" aria-hidden="true">{profile.display_name.charAt(0).toUpperCase()}</span>
        <div>
          <h1>{profile.display_name}</h1>
          <p className="profile-stats">
            <strong>{profile.follower_count}</strong> follower{profile.follower_count === 1 ? '' : 's'}
            {' · '}
            <strong>{profile.following_count}</strong> following
            {profile.follows_me && <span className="follows-you-badge"> · Follows you</span>}
          </p>
        </div>
      </div>

      {error && <p role="alert" className="error">{error}</p>}

      {isMe ? (
        <Link to="/settings" className="link">Edit profile</Link>
      ) : (
        <div className="profile-actions">
          <button
            className={profile.followed_by_me ? 'secondary' : 'primary'} disabled={busy}
            onClick={() => void toggleFollow()}
          >
            {profile.followed_by_me ? 'Following' : 'Follow'}
          </button>
          <button className="secondary" onClick={() => void message()}>Message</button>
        </div>
      )}

      <h2>Posts</h2>
      {posts === null ? (
        <p role="status" className="status">Loading…</p>
      ) : posts.length === 0 ? (
        <p className="empty">No posts yet.</p>
      ) : (
        <ul className="feed">
          {posts.map((p) => (
            <li key={p.post_id} className="post-card">
              <p className="post-time">{new Date(p.created_at).toLocaleString()}</p>
              <p className="post-content">{p.content}</p>
              {p.image_url && <img className="post-image" src={p.image_url} alt="" loading="lazy" />}
              <div className="post-actions">
                <span className="post-action"><Heart aria-hidden="true" size={18} /> {p.like_count}</span>
                <span className="post-action"><MessageCircle aria-hidden="true" size={18} /> {p.comment_count}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
