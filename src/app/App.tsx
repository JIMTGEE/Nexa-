import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthProvider';
import ComingSoon from '../components/ComingSoon';
import SignInPage from '../features/auth/SignInPage';
import SettingsPage from '../features/settings/SettingsPage';

const ChatsPage = lazy(() => import('../features/chat/ChatsPage'));
const ConversationPage = lazy(() => import('../features/chat/ConversationPage'));

const TABS = [
  ['/', 'Home'], ['/chats', 'Chats'], ['/music', 'Music'],
  ['/games', 'Games'], ['/learn', 'Learn'], ['/settings', 'Settings'],
] as const;

function Shell() {
  const { session, loading } = useAuth();
  if (loading) return <p className="status" role="status">Loading…</p>;
  if (!session) return <Navigate to="/sign-in" replace />;
  return (
    <>
      <main id="main">
        <Suspense fallback={<p className="status" role="status">Loading…</p>}><Outlet /></Suspense>
      </main>
      <nav aria-label="Main" className="tabs">
        {TABS.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>
        ))}
      </nav>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/sign-in" element={<SignInPage />} />
          <Route element={<Shell />}>
            <Route index element={<ComingSoon title="Home">Your chats, music, games and lessons will show up here.</ComingSoon>} />
            <Route path="chats" element={<ChatsPage />} />
            <Route path="chats/:id" element={<ConversationPage />} />
            <Route path="music" element={<ComingSoon title="Music">Curated, licensed tracks arrive in the next slice. Nothing plays until rights are documented for each track.</ComingSoon>} />
            <Route path="games" element={<ComingSoon title="Games">One lightweight game with saved scores is planned for the MVP.</ComingSoon>} />
            <Route path="learn" element={<ComingSoon title="Learn">A small set of lessons with resume state is planned for the MVP.</ComingSoon>} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
