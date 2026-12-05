import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../app/AuthProvider';
import { signIn, signUp } from '../../services/auth';

export default function SignInPage() {
  const { session } = useAuth();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to="/" replace />;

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
    <main className="auth">
      <h1>Nexaura</h1>
      <p>Chat, listen, play and learn in one place.</p>
      <form onSubmit={onSubmit}>
        {creating && (
          <label>Display name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="nickname" required />
          </label>
        )}
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label>Password (8+ characters)
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8}
            autoComplete={creating ? 'new-password' : 'current-password'} required />
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        {notice && <p role="status" className="notice">{notice}</p>}
        <button className="primary" disabled={busy}>{creating ? 'Create account' : 'Sign in'}</button>
      </form>
      <button className="link" onClick={() => { setCreating(!creating); setError(null); }}>
        {creating ? 'I already have an account' : 'Create an account'}
      </button>
    </main>
  );
}
