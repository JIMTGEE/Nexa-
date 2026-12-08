import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Settings as SettingsIcon } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { signOut } from '../../services/auth';
import { deleteAccount, getMyProfile, updateDisplayName } from '../../services/account';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';
type DeleteState = 'idle' | 'confirming' | 'deleting' | 'error';

export default function SettingsPage() {
  const me = useAuth().session!.user.id;
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [deleteState, setDeleteState] = useState<DeleteState>('idle');

  useEffect(() => {
    let active = true;
    getMyProfile(me)
      .then((p) => { if (active) { setName(p.display_name); setLoaded(true); } })
      .catch(() => active && setLoadError('Could not load your profile.'));
    return () => { active = false; };
  }, [me]);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setSaveState('saving');
    try { await updateDisplayName(me, name); setSaveState('saved'); }
    catch { setSaveState('error'); }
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
        <form onSubmit={(e) => void saveProfile(e)}>
          <label>Display name
            <input
              value={name} maxLength={40} required
              onChange={(e) => { setName(e.target.value); setSaveState('idle'); }}
            />
          </label>
          {saveState === 'saved' && <p role="status" className="notice">Saved.</p>}
          {saveState === 'error' && <p role="alert" className="error">Could not save — try again.</p>}
          <button className="primary" disabled={saveState === 'saving'}>
            {saveState === 'saving' ? 'Saving…' : 'Save'}
          </button>
        </form>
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
