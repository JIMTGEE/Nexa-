import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Settings as SettingsIcon } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { signOut } from '../../services/auth';
import {
  deleteAccount, getMyProfile, updateAvatarPath, updateBannerPath, updateBio, updateDisplayName,
  updateSkills, uploadAvatar, uploadBanner,
} from '../../services/account';
import { avatarUrl, bannerUrl } from '../../services/social';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';
type DeleteState = 'idle' | 'confirming' | 'deleting' | 'error';
type ImageState = 'idle' | 'uploading' | 'error';

const MAX_SKILLS = 15;

export default function SettingsPage() {
  const me = useAuth().session!.user.id;
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [bioText, setBioText] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [bannerPath, setBannerPath] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [avatarState, setAvatarState] = useState<ImageState>('idle');
  const [bannerState, setBannerState] = useState<ImageState>('idle');
  const [deleteState, setDeleteState] = useState<DeleteState>('idle');
  const avatarInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    getMyProfile(me)
      .then((p) => {
        if (!active) return;
        setName(p.display_name); setBioText(p.bio ?? ''); setSkills(p.skills);
        setAvatarPath(p.avatar_path); setBannerPath(p.banner_path); setLoaded(true);
      })
      .catch(() => active && setLoadError('Could not load your profile.'));
    return () => { active = false; };
  }, [me]);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setSaveState('saving');
    try {
      await Promise.all([updateDisplayName(me, name), updateBio(me, bioText), updateSkills(me, skills)]);
      setSaveState('saved');
    } catch { setSaveState('error'); }
  }

  function addSkill() {
    const parsed = skillInput.trim();
    if (!parsed || skills.length >= MAX_SKILLS || skills.includes(parsed)) { setSkillInput(''); return; }
    setSkills((prev) => [...prev, parsed]);
    setSkillInput('');
    setSaveState('idle');
  }

  function removeSkill(skill: string) {
    setSkills((prev) => prev.filter((s) => s !== skill));
    setSaveState('idle');
  }

  async function onAvatarSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarState('uploading');
    try {
      const path = await uploadAvatar(me, file);
      await updateAvatarPath(me, path);
      setAvatarPath(path);
      setAvatarState('idle');
    } catch { setAvatarState('error'); }
  }

  async function onBannerSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBannerState('uploading');
    try {
      const path = await uploadBanner(me, file);
      await updateBannerPath(me, path);
      setBannerPath(path);
      setBannerState('idle');
    } catch { setBannerState('error'); }
  }

  async function confirmDelete() {
    setDeleteState('deleting');
    try {
      await deleteAccount();
      await signOut();
      navigate('/sign-in', { replace: true });
    } catch {
      setDeleteState('error');
    }
  }

  return (
    <section>
      <div className="page-head">
        <span className="icon-badge" aria-hidden="true"><SettingsIcon size={20} /></span>
        <h1>Settings</h1>
      </div>

      <h2>Profile</h2>
      {loadError && <p role="alert" className="error">{loadError}</p>}
      {loaded && (
        <>
          <div className="settings-image-row">
            <div>
              {bannerPath ? (
                <img className="settings-banner-preview" src={bannerUrl(bannerPath) ?? undefined} alt="" />
              ) : (
                <div className="settings-banner-preview settings-banner-empty" aria-hidden="true" />
              )}
              <button
                type="button" className="secondary" disabled={bannerState === 'uploading'}
                onClick={() => bannerInput.current?.click()}
              >
                {bannerState === 'uploading' ? 'Uploading…' : 'Change banner'}
              </button>
              <input ref={bannerInput} type="file" accept="image/*" hidden onChange={(e) => void onBannerSelected(e)} />
              {bannerState === 'error' && <p role="alert" className="error">Could not upload that image.</p>}
            </div>
            <div>
              {avatarPath ? (
                <img className="settings-avatar-preview" src={avatarUrl(avatarPath) ?? undefined} alt="" />
              ) : (
                <span className="profile-avatar settings-avatar-preview" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
              )}
              <button
                type="button" className="secondary" disabled={avatarState === 'uploading'}
                onClick={() => avatarInput.current?.click()}
              >
                {avatarState === 'uploading' ? 'Uploading…' : 'Change photo'}
              </button>
              <input ref={avatarInput} type="file" accept="image/*" hidden onChange={(e) => void onAvatarSelected(e)} />
              {avatarState === 'error' && <p role="alert" className="error">Could not upload that image.</p>}
            </div>
          </div>

          <form onSubmit={(e) => void saveProfile(e)}>
            <label>Display name
              <input
                value={name} maxLength={40} required
                onChange={(e) => { setName(e.target.value); setSaveState('idle'); }}
              />
            </label>
            <label>Bio
              <textarea
                value={bioText} maxLength={300} rows={3} placeholder="Say something about yourself…"
                onChange={(e) => { setBioText(e.target.value); setSaveState('idle'); }}
              />
            </label>
            <label>Skills
              <div className="skill-input-row">
                <input
                  value={skillInput} maxLength={40} placeholder="Add a skill and press Enter"
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }}
                />
                <button type="button" className="secondary" onClick={addSkill} disabled={skills.length >= MAX_SKILLS}>Add</button>
              </div>
            </label>
            {skills.length > 0 && (
              <ul className="skills-chip-list skills-chip-list-editable">
                {skills.map((s) => (
                  <li key={s} className="skill-chip">
                    {s}
                    <button type="button" aria-label={`Remove ${s}`} onClick={() => removeSkill(s)}>×</button>
                  </li>
                ))}
              </ul>
            )}
            {saveState === 'saved' && <p role="status" className="notice">Saved.</p>}
            {saveState === 'error' && <p role="alert" className="error">Could not save — try again.</p>}
            <button className="primary" disabled={saveState === 'saving'}>
              {saveState === 'saving' ? 'Saving…' : 'Save'}
            </button>
          </form>
        </>
      )}
      <Link to={`/profile/${me}`} className="link">View your public profile</Link>

      <h2>Session</h2>
      <button onClick={() => void signOut()}>Sign out</button>

      <h2>Account</h2>
      <p className="empty">
        Deleting your account removes your profile, messages, blocks, game scores, lesson
        progress, posts, comments, likes and follows. This can’t be undone.
      </p>
      {deleteState === 'error' && (
        <p role="alert" className="error">Could not delete your account. Try again in a moment.</p>
      )}
      {deleteState === 'confirming' ? (
        <div className="confirm-row">
          <span>Delete your account for good?</span>
          <button className="danger" disabled={deleteState !== 'confirming'} onClick={() => void confirmDelete()}>
            Yes, delete it
          </button>
          <button onClick={() => setDeleteState('idle')}>Cancel</button>
        </div>
      ) : (
        <button
          className="danger" disabled={deleteState === 'deleting'}
          onClick={() => setDeleteState('confirming')}
        >
          {deleteState === 'deleting' ? 'Deleting…' : 'Delete my account'}
        </button>
      )}
    </section>
  );
}
