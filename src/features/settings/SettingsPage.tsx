import { signOut } from '../../services/auth';

export default function SettingsPage() {
  return (
    <section>
      <h1>Settings</h1>
      <p className="empty">Profile, privacy and account deletion will live here. Deletion needs a trusted Edge Function and is not built yet.</p>
      <button onClick={() => void signOut()}>Sign out</button>
    </section>
  );
}
