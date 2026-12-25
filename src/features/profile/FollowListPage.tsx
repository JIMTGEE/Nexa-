import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Users } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { follow, unfollow } from '../../services/social';
import { listFollowers, listFollowing, type FollowEntry } from '../../services/profile';

/** One page serves both /profile/:id/followers and /profile/:id/following --
 *  same list shape and actions, so a path check picks which RPC to call. */
export default function FollowListPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const me = useAuth().session!.user.id;
  const mode: 'followers' | 'following' = location.pathname.endsWith('/following') ? 'following' : 'followers';
  const [entries, setEntries] = useState<FollowEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setEntries(null);
    setError(null);
    (mode === 'following' ? listFollowing(id) : listFollowers(id))
      .then((rows) => { if (active) setEntries(rows); })
      .catch(() => { if (active) setError('Could not load this list.'); });
    return () => { active = false; };
  }, [id, mode]);

  async function toggleFollow(entry: FollowEntry) {
    setEntries((prev) => prev?.map((e) => (e.userId === entry.userId ? { ...e, followedByMe: !e.followedByMe } : e)) ?? prev);
    try {
      if (entry.followedByMe) await unfollow(me, entry.userId);
      else await follow(me, entry.userId);
    } catch {
      setEntries((prev) => prev?.map((e) => (e.userId === entry.userId ? { ...e, followedByMe: entry.followedByMe } : e)) ?? prev);
      setError('Could not update follow status.');
    }
  }

  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><Users size={20} /></span>
        <h1>{mode === 'following' ? 'Following' : 'Followers'}</h1>
      </div>
      <Link to={`/profile/${id}`} className="link">Back to profile</Link>
      {error && <p role="alert" className="error">{error}</p>}
      {entries === null ? (
        <p role="status" className="status">Loading…</p>
      ) : entries.length === 0 ? (
        <p className="empty">{mode === 'following' ? 'Not following anyone yet.' : 'No followers yet.'}</p>
      ) : (
        <ul className="list">
          {entries.map((entry) => (
            <li key={entry.userId} className="person-row">
              <span className="person-identity">
                {entry.avatarUrl ? (
                  <img className="person-avatar" src={entry.avatarUrl} alt="" />
                ) : (
                  <span className="person-avatar person-avatar-fallback" aria-hidden="true">
                    {entry.displayName.charAt(0).toUpperCase()}
                  </span>
                )}
                <Link to={`/profile/${entry.userId}`} className="person-name">{entry.displayName}</Link>
              </span>
              {entry.userId !== me && (
                <div className="person-actions">
                  <button className={entry.followedByMe ? 'secondary' : 'primary'} onClick={() => void toggleFollow(entry)}>
                    {entry.followedByMe ? 'Following' : 'Follow'}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
