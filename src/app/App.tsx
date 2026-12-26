import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { GraduationCap, Home as HomeIcon, Gamepad2, MessageCircle, Music as MusicIcon, Settings as SettingsIcon } from 'lucide-react';
import { AuthProvider, useAuth } from './AuthProvider';
import { PlayerProvider } from './PlayerProvider';
import { PresenceProvider } from './PresenceProvider';
import NowPlayingBar from '../components/NowPlayingBar';
import NotificationsBell from '../components/NotificationsBell';
import SignInPage from '../features/auth/SignInPage';
import HomePage from '../features/home/HomePage';
import SettingsPage from '../features/settings/SettingsPage';

const ChatsPage = lazy(() => import('../features/chat/ChatsPage'));
const ConversationPage = lazy(() => import('../features/chat/ConversationPage'));
const GamesPage = lazy(() => import('../features/games/GamesPage'));
const GoalRush = lazy(() => import('../features/games/GoalRush'));
const ChallengesPage = lazy(() => import('../features/games/ChallengesPage'));
const GameMatchPage = lazy(() => import('../features/games/GameMatchPage'));
const SudokuPage = lazy(() => import('../features/games/SudokuPage'));
const LearnPage = lazy(() => import('../features/learn/LearnPage'));
const CoursePage = lazy(() => import('../features/learn/CoursePage'));
const LessonPage = lazy(() => import('../features/learn/LessonPage'));
const QuizPage = lazy(() => import('../features/learn/QuizPage'));
const CertificatePage = lazy(() => import('../features/learn/CertificatePage'));
const MusicPage = lazy(() => import('../features/music/MusicPage'));
const PlaylistPage = lazy(() => import('../features/music/PlaylistPage'));
const MyPlaylistPage = lazy(() => import('../features/music/MyPlaylistPage'));
const SharedPlaylistPage = lazy(() => import('../features/music/SharedPlaylistPage'));
const PodcastsPage = lazy(() => import('../features/music/PodcastsPage'));
const ShowPage = lazy(() => import('../features/music/ShowPage'));
const AudiobooksPage = lazy(() => import('../features/music/AudiobooksPage'));
const AudiobookPage = lazy(() => import('../features/music/AudiobookPage'));
const NotificationsPage = lazy(() => import('../features/notifications/NotificationsPage'));
const ProfilePage = lazy(() => import('../features/profile/ProfilePage'));
const FollowListPage = lazy(() => import('../features/profile/FollowListPage'));

const TABS = [
  ['/', 'Home', HomeIcon], ['/chats', 'Chats', MessageCircle], ['/music', 'Music', MusicIcon],
  ['/games', 'Games', Gamepad2], ['/learn', 'Learn', GraduationCap], ['/settings', 'Settings', SettingsIcon],
] as const;

/** Keying by pathname forces this wrapper to remount on every navigation, which
 *  replays its CSS entrance animation -- a lightweight page-transition with no
 *  extra dependency (route-in, defined in global.css, is inert under
 *  prefers-reduced-motion like every other animation in this app). */
function RouteTransition() {
  const location = useLocation();
  return (
    <div key={location.pathname} className="route-transition">
      <Suspense fallback={<p className="status" role="status">Loading…</p>}><Outlet /></Suspense>
    </div>
  );
}

function Shell() {
  const { session, loading } = useAuth();
  if (loading) return <p className="status" role="status">Loading…</p>;
  if (!session) return <Navigate to="/sign-in" replace />;
  return (
    <PresenceProvider>
      <PlayerProvider>
        <NotificationsBell />
        <main id="main">
          <RouteTransition />
        </main>
        <NowPlayingBar />
        <nav aria-label="Main" className="tabs">
          {TABS.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/'}>
              <Icon aria-hidden="true" size={22} strokeWidth={2} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </PlayerProvider>
    </PresenceProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/sign-in" element={<SignInPage />} />
          <Route element={<Shell />}>
            <Route index element={<HomePage />} />
            <Route path="chats" element={<ChatsPage />} />
            <Route path="chats/:id" element={<ConversationPage />} />
            <Route path="music" element={<MusicPage />} />
            <Route path="music/playlists/:id" element={<PlaylistPage />} />
            <Route path="music/my/:id" element={<MyPlaylistPage />} />
            <Route path="music/shared/:id" element={<SharedPlaylistPage />} />
            <Route path="music/podcasts" element={<PodcastsPage />} />
            <Route path="music/podcasts/:showSlug" element={<ShowPage />} />
            <Route path="music/audiobooks" element={<AudiobooksPage />} />
            <Route path="music/audiobooks/:bookSlug" element={<AudiobookPage />} />
            <Route path="games" element={<GamesPage />} />
            <Route path="games/goal-rush" element={<GoalRush />} />
            <Route path="games/challenges" element={<ChallengesPage />} />
            <Route path="games/sudoku" element={<SudokuPage />} />
            <Route path="games/match/:id" element={<GameMatchPage />} />
            <Route path="learn" element={<LearnPage />} />
            <Route path="learn/:courseSlug" element={<CoursePage />} />
            <Route path="learn/:courseSlug/lesson/:lessonSlug" element={<LessonPage />} />
            <Route path="learn/:courseSlug/quiz" element={<QuizPage />} />
            <Route path="certificates/:code" element={<CertificatePage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profile/:id" element={<ProfilePage />} />
            <Route path="profile/:id/followers" element={<FollowListPage />} />
            <Route path="profile/:id/following" element={<FollowListPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
