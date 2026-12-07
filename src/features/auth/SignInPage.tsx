import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Eye, EyeOff, Gamepad2, GraduationCap, Lock, Mail, MessageCircle, Music, User } from 'lucide-react';
import { useAuth } from '../../app/AuthProvider';
import { signIn, signUp } from '../../services/auth';

const FEATURES = [
  { icon: MessageCircle, text: 'Message friends in real time' },
  { icon: Music, text: 'Listen together with one shared player' },
  { icon: Gamepad2, text: 'Unwind with a quick, lightweight game' },
  { icon: GraduationCap, text: 'Pick up a language, one lesson at a time' },
];

export default function SignInPage() {
  const { session } = useAuth();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to="/" replace />;

  function switchMode(next: boolean) {
    setCreating(next);
    setError(null);
    setNotice(null);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null); setNotice(null);
    try {
      if (creating) { await signUp({ email, password, name }); setNotice('Check your email to confirm your account, then sign in.'); }
      else await signIn({ email, password });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Try again.');
    } finally { setBusy(false); }
  }

  return (
    <main className="auth-shell">
      <div className="auth-brand">
        <span className="logo-mark" aria-hidden="true">N</span>
        <h1 className="auth-wordmark">Nexa</h1>
        <p className="auth-tagline">Chat, listen, play and learn — all in one place.</p>
        <ul className="auth-features">
          {FEATURES.map(({ icon: Icon, text }) => (
            <li key={text} className="auth-feature">
              <Icon aria-hidden="true" size={20} />
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="auth-form-pane">
        <div className="auth-card">
          <div className="segmented" role="tablist" aria-label="Sign in or create an account">
            <button type="button" role="tab" aria-selected={!creating} onClick={() => switchMode(false)}>Sign in</button>
            <button type="button" role="tab" aria-selected={creating} onClick={() => switchMode(true)}>Create account</button>
          </div>
          <form onSubmit={onSubmit}>
            {creating && (
              <label>Display name
                <span className="input-group">
                  <User aria-hidden="true" size={18} className="field-icon" />
                  <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="nickname" required />
                </span>
              </label>
            )}
            <label>Email
              <span className="input-group">
                <Mail aria-hidden="true" size={18} className="field-icon" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
              </span>
            </label>
            <label>Password (8+ characters)
              <span className="input-group has-toggle">
                <Lock aria-hidden="true" size={18} className="field-icon" />
                <input
                  type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} minLength={8}
                  autoComplete={creating ? 'new-password' : 'current-password'} required
                />
                <button
                  type="button" className="field-toggle" onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff aria-hidden="true" size={18} /> : <Eye aria-hidden="true" size={18} />}
                </button>
              </span>
            </label>
            {error && <p role="alert" className="alert alert-error">{error}</p>}
            {notice && <p role="status" className="alert alert-notice">{notice}</p>}
            <button className="primary" disabled={busy} style={{ width: '100%' }}>
              {busy && <span className="spinner" aria-hidden="true" />}
              {creating ? 'Create account' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
