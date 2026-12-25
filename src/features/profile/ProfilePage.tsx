import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Award, BadgeCheck, Coins, GraduationCap, MessageCircle, Sparkles, Trophy, FileText,
} from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import PollBlock from '../../components/PollBlock';
import ReactionBar from '../../components/ReactionBar';
import {
  clearReaction, follow, getProfilePage, listUserPosts, setReaction, unfollow, voteInPoll,
  type ProfilePage as ProfileData, type ReactionKind, type UserPost,
} from '../../services/social';
import { startConversation } from '../../services/chat';
import { getPlayerBadges, getPlayerRewards, type Badge, type PlayerRewards } from '../../services/rewards';
import { listCertificates, type CertificateSummary } from '../../services/learn';
import { getActivity, type ActivityItem } from '../../services/profile';

type Achievement =
  | { kind: 'badge'; key: string; title: string; detail: string; earnedAt: string }
  | { kind: 'certificate'; key: string; title: string; detail: string; earnedAt: string; code: string };

function activityIcon(kind: ActivityItem['kind']) {
  switch (kind) {
    case 'certificate': return <GraduationCap size={16} aria-hidden="true" />;
    case 'badge': return <Award size={16} aria-hidden="true" />;
    case 'game_win': return <Trophy size={16} aria-hidden="true" />;
    default: return <FileText size={16} aria-hidden="true" />;
  }
}

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const me = useAuth().session!.user.id;
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [posts, setPosts] = useState<UserPost[] | null>(null);
  const [rewards, setRewards] = useState<PlayerRewards | null>(null);
  const [badges, setBadges] = useState<Badge[] | null>(null);
  const [certificates, setCertificates] = useState<CertificateSummary[] | null>(null);
  const [activity, setActivity] = useState<ActivityItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setProfile(null); setPosts(null); setRewards(null); setBadges(null);
    setCertificates(null); setActivity(null); setError(null);
    Promise.all([
      getProfilePage(id), listUserPosts(id, me), getPlayerRewards(id), getPlayerBadges(id),
      listCertificates(id), getActivity(id),
    ])
      .then(([p, userPosts, r, b, certs, act]) => {
        if (!active) return;
        setProfile(p); setPosts(userPosts); setRewards(r); setBadges(b); setCertificates(certs); setActivity(act);
      })
      .catch(() => { if (active) setError('Could not load this profile.'); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function toggleReaction(post: UserPost, kind: ReactionKind) {
    const prevMine = post.reactions.myReaction;
    const counts = { ...post.reactions.counts };
    if (prevMine) counts[prevMine] = Math.max(0, (counts[prevMine] ?? 1) - 1);
    if (prevMine !== kind) counts[kind] = (counts[kind] ?? 0) + 1;
    const nextReactions = { counts, myReaction: prevMine === kind ? null : kind };
    setPosts((prev) => prev?.map((p) => (p.post_id === post.post_id ? { ...p, reactions: nextReactions } : p)) ?? prev);
    const action = prevMine === kind ? clearReaction(post.post_id, me) : setReaction(post.post_id, me, kind);
    void action.catch(() => { /* optimistic update stands; a retry would need a reload */ });
  }

  function onVote(post: UserPost, optionId: string) {
    if (!post.poll) return;
    const prevVote = post.poll.myVote;
    const options = post.poll.options.map((o) => {
      if (o.id === prevVote && o.id !== optionId) return { ...o, votes: Math.max(0, o.votes - 1) };
      if (o.id === optionId && o.id !== prevVote) return { ...o, votes: o.votes + 1 };
      return o;
    });
    const nextPoll = { options, myVote: optionId };
    setPosts((prev) => prev?.map((p) => (p.post_id === post.post_id ? { ...p, poll: nextPoll } : p)) ?? prev);
    void voteInPoll(post.post_id, optionId, me).catch(() => { /* optimistic update stands */ });
  }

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
  const achievements: Achievement[] = [
    ...(badges ?? []).filter((b) => b.earnedAt).map((b): Achievement => ({
      kind: 'badge', key: `badge-${b.code}`, title: b.name, detail: b.description, earnedAt: b.earnedAt!,
    })),
    ...(certificates ?? []).map((c): Achievement => ({
      kind: 'certificate', key: `cert-${c.code}`, title: c.courseTitle, detail: 'Course completed', earnedAt: c.issuedAt, code: c.code,
    })),
  ].sort((a, b) => new Date(b.earnedAt).getTime() - new Date(a.earnedAt).getTime());

  return (
    <section>
      <div className="profile-banner" style={profile.bannerUrl ? { backgroundImage: `url(${profile.bannerUrl})` } : undefined}>
        <div className="profile-head">
          {profile.avatarUrl ? (
            <img className="profile-avatar profile-avatar-img" src={profile.avatarUrl} alt="" />
          ) : (
            <span className="profile-avatar" aria-hidden="true">{profile.display_name.charAt(0).toUpperCase()}</span>
          )}
          <div>
            <h1>
              {profile.display_name}
              {profile.verified && <BadgeCheck className="verified-badge" size={20} aria-label="Verified" />}
            </h1>
            <p className="profile-stats">
              <Link to={`/profile/${id}/followers`} className="profile-stat-link">
                <strong>{profile.follower_count}</strong> follower{profile.follower_count === 1 ? '' : 's'}
              </Link>
              {' · '}
              <Link to={`/profile/${id}/following`} className="profile-stat-link">
                <strong>{profile.following_count}</strong> following
              </Link>
              {profile.follows_me && <span className="follows-you-badge"> · Follows you</span>}
            </p>
          </div>
        </div>
      </div>

      {error && <p role="alert" className="error">{error}</p>}

      {profile.bio && <p className="profile-bio">{profile.bio}</p>}
      {profile.skills.length > 0 && (
        <ul className="skills-chip-list">
          {profile.skills.map((s) => <li key={s} className="skill-chip">{s}</li>)}
        </ul>
      )}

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

      {rewards && (
        <div className="rewards-strip">
          <span className="rewards-pill"><Coins size={16} aria-hidden="true" /> {rewards.coins}</span>
          <span className="rewards-pill"><Sparkles size={16} aria-hidden="true" /> {rewards.xp} XP</span>
        </div>
      )}

      {achievements.length > 0 && (
        <>
          <h2>Achievements</h2>
          <ul className="achievements-grid">
            {achievements.map((a) => (
              a.kind === 'certificate' ? (
                <li key={a.key}>
                  <Link to={`/certificates/${a.code}`} className="achievement-card">
                    <GraduationCap size={18} aria-hidden="true" />
                    <span className="achievement-title">{a.title}</span>
                    <span className="achievement-detail">{a.detail}</span>
                  </Link>
                </li>
              ) : (
                <li key={a.key} className="achievement-card" title={a.detail}>
                  <Award size={18} aria-hidden="true" />
                  <span className="achievement-title">{a.title}</span>
                  <span className="achievement-detail">{a.detail}</span>
                </li>
              )
            ))}
          </ul>
        </>
      )}

      {activity && activity.length > 0 && (
        <>
          <h2>Activity</h2>
          <ul className="activity-list">
            {activity.map((a, i) => (
              <li key={i} className="activity-item">
                <span className="activity-icon" aria-hidden="true">{activityIcon(a.kind)}</span>
                <span className="activity-headline">
                  {a.kind === 'certificate' && a.certificateCode
                    ? <Link to={`/certificates/${a.certificateCode}`}>{a.headline}</Link>
                    : a.headline}
                </span>
                <span className="activity-time">{new Date(a.happenedAt).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        </>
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
              {p.video_url && <video className="post-video" src={p.video_url} controls />}
              {p.audio_url && <audio className="post-audio" src={p.audio_url} controls />}
              {p.poll && <PollBlock poll={p.poll} onVote={(optionId) => onVote(p, optionId)} />}
              <div className="post-actions">
                <ReactionBar reactions={p.reactions} onToggle={(kind) => toggleReaction(p, kind)} />
                <span className="post-action"><MessageCircle aria-hidden="true" size={18} /> {p.comment_count}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
