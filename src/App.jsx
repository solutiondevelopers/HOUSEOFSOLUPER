import React, { Suspense, lazy, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowLeft, Loader2 } from 'lucide-react';

import { useTheme } from './shared/hooks/useTheme';
import { GlobalStyles } from './shared/styles/GlobalStyles';
import { Background3D } from './shared/components/Background3D';
import { LoadingScreen } from './shared/components/LoadingScreen';

import { Navbar } from './features/layout/Navbar';
import { Footer } from './features/layout/Footer';
import { WorkspaceShell } from './features/workspace/WorkspaceShell';

import { HomePage } from './features/home/HomePage';
import { SOLUPERS_DATA } from './features/team/data/solupersData';
import { DevBot } from './features/devbot/DevBot';
import MentorshipChatbot from './features/mentorship/MentorshipChatbot';

import { PortalGuard } from './features/auth/RouteGuards';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/authState';

const TeamPage = lazy(() => import('./features/team/TeamPage').then((m) => ({ default: m.TeamPage })));
const SoluperProfile = lazy(() => import('./features/team/SoluperProfile').then((m) => ({ default: m.SoluperProfile })));
const ProjectsPage = lazy(() => import('./features/projects/ProjectsPage').then((m) => ({ default: m.ProjectsPage })));
const GalleryPage = lazy(() => import('./features/gallery/GalleryPage').then((m) => ({ default: m.GalleryPage })));
const LegacyMapPage = lazy(() => import('./features/legacy/LegacyMapPage').then((m) => ({ default: m.LegacyMapPage })));
const EventsPage = lazy(() => import('./features/events/EventsPage').then((m) => ({ default: m.EventsPage })));
const CollaborationsPage = lazy(() => import('./features/collaborations/CollaborationsPage').then((m) => ({ default: m.CollaborationsPage })));
const LoginPage = lazy(() => import('./features/auth/LoginPage'));
const MemberDashboard = lazy(() => import('./features/auth/MemberDashboard'));
const AdminDashboard = lazy(() => import('./features/auth/AdminDashboard'));

const RouteFallback = ({ theme }) => (
  <div className="min-h-[60vh] pt-28 flex items-center justify-center">
    <div className={`flex items-center gap-2.5 text-sm font-semibold ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-600' : 'text-slate-300')}`}>
      <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
      <span>Loading view...</span>
    </div>
  </div>
);

gsap.registerPlugin(ScrollTrigger);

const PAGE_PATH_MAP = {
  home: '/about',
  about: '/about',
  workspace: '/',
  content: '/',
  blogs: '/',
  studio: '/studio',
  joining: '/joining-portal',
  community: '/community',
  signin: '/signin',
  team: '/team',
  projects: '/projects',
  gallery: '/gallery',
  legacy: '/legacy',
  events: '/events',
  collabs: '/collabs',
  auth: '/login',
  login: '/login',
  member: '/member',
  admin: '/admin',
};

const PORTAL_PATHS = new Set(['/login', '/member', '/admin']);
const WORKSPACE_PATHS = new Set(['/', '/studio', '/joining-portal', '/community', '/signin']);

const SoluperProfileRoute = ({ theme, onBack }) => {
  const { id } = useParams();
  const soluper = SOLUPERS_DATA.find((item) => String(item.id) === id);
  if (!soluper) {
    return <Navigate to="/team" replace />;
  }
  return <SoluperProfile soluper={soluper} theme={theme} onBack={onBack} />;
};

function AppShell({ skipLoadingScreen = false }) {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [pageHistory, setPageHistory] = useState([]);
  const [loading, setLoading] = useState(() => !skipLoadingScreen && location.pathname === '/');

  const handleLoadingComplete = () => {
    setLoading(false);
  };

  const transitionToPath = (nextPath) => {
    // 1. Clean up and revert GSAP ScrollTriggers BEFORE unmounting to restore DOM hierarchy
    try {
      if (typeof window !== 'undefined' && typeof ScrollTrigger !== 'undefined' && typeof ScrollTrigger.getAll === 'function') {
        const allTriggers = ScrollTrigger.getAll();
        allTriggers.forEach((t) => {
          // Passing true to kill() forces ScrollTrigger to revert its DOM changes (like pin-spacers)
          t.kill(true);
        });
      }
    } catch (e) {
      console.error('GSAP ScrollTrigger pre-navigate cleanup failed:', e);
    }

    // 2. Navigate via React Router URL
    navigate(nextPath);

    // 3. Reset body lock styles immediately to restore scrollability
    try {
      if (typeof document !== 'undefined') {
        document.body.style.overflow = '';
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        document.body.style.height = '';
        document.documentElement.style.overflow = '';
      }
    } catch (e) {
      console.error('Body style reset failed:', e);
    }

    setTimeout(() => {
      try {
        window.scrollTo(0, 0);
        if (typeof ScrollTrigger !== 'undefined' && typeof ScrollTrigger.refresh === 'function') {
          ScrollTrigger.refresh();
        }
      } catch (err) {
        console.error('Navigation scroll cleanup error:', err);
      }
    }, 50);
  };

  const handleNavigate = (target) => {
    const nextPath =
      PAGE_PATH_MAP[target] ||
      (typeof target === 'string' && target.startsWith('/') ? target : '/');

    if (nextPath !== location.pathname) {
      if (!PORTAL_PATHS.has(nextPath) && !PORTAL_PATHS.has(location.pathname)) {
        setPageHistory((prev) => [...prev, location.pathname]);
      } else if (PORTAL_PATHS.has(nextPath)) {
        setPageHistory([]);
      }
    }
    transitionToPath(nextPath);
  };

  const handleBack = () => {
    if (pageHistory.length === 0) {
      if (location.pathname !== '/') {
        transitionToPath('/');
      }
      return;
    }
    const prevPath = pageHistory[pageHistory.length - 1];
    setPageHistory((prev) => prev.slice(0, -1));
    transitionToPath(prevPath);
  };

  const handleSoluperClick = (soluper) => {
    handleNavigate(`/team/${soluper.id}`);
  };

  const isProfileRoute = location.pathname.startsWith('/team/');
  const isWorkspaceRoute = WORKSPACE_PATHS.has(location.pathname);
  const showBackButton =
    !isProfileRoute &&
    !isWorkspaceRoute &&
    !PORTAL_PATHS.has(location.pathname) &&
    location.pathname !== '/about' &&
    pageHistory.length > 0;

  return (
    <div className={`min-h-screen transition-colors duration-500 overflow-x-hidden ${theme === 'bot' ? 'bg-black selection:bg-green-500/30' : (theme === 'light' ? 'bg-slate-50 selection:bg-amber-500/30' : 'bg-slate-950 selection:bg-amber-500/30')}`}>
      <GlobalStyles theme={theme} />
      {!isWorkspaceRoute && <Background3D theme={theme} />}
      {loading && <LoadingScreen theme={theme} onComplete={handleLoadingComplete} toggleTheme={toggleTheme} />}
      {!loading && isWorkspaceRoute && (
        <WorkspaceShell
          theme={theme}
          toggleTheme={toggleTheme}
          onNavigate={handleNavigate}
          activeSection={
            location.pathname === '/studio'
              ? 'studio'
              : location.pathname === '/joining-portal'
                ? 'joining'
                : location.pathname === '/community'
                  ? 'community'
                  : location.pathname === '/signin'
                    ? 'signin'
                    : 'blogs'
          }
        />
      )}
      {!loading && !isWorkspaceRoute && (
        <>
          <Navbar theme={theme} toggleTheme={toggleTheme} onNavigate={handleNavigate} />
          <main className="relative z-10 animate-fade-in">
            {showBackButton && (
              <div className="max-w-7xl mx-auto px-6 pt-24 -mb-12 lg:-mb-20 relative z-30">
                <button
                  type="button"
                  onClick={handleBack}
                  aria-label="Go back to previous page"
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-bold uppercase tracking-wider transition-all duration-300 hover:scale-105 active:scale-95 backdrop-blur-md ${
                    theme === 'bot'
                      ? 'rounded-none border-green-700 bg-black/80 text-green-400 hover:border-green-400 hover:bg-green-950/60 font-mono'
                      : theme === 'light'
                        ? 'border-slate-200 bg-white/90 text-slate-700 hover:border-amber-400 hover:text-amber-700 shadow-sm'
                        : 'border-slate-800 bg-slate-900/85 text-slate-300 hover:border-amber-500/60 hover:text-amber-400 shadow-lg'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              </div>
            )}
            <Suspense fallback={<RouteFallback theme={theme} />}>
            <Routes>
              <Route path="/about" element={<HomePage theme={theme} onNavigate={handleNavigate} />} />
              <Route path="/team" element={<TeamPage theme={theme} onSoluperClick={handleSoluperClick} />} />
              <Route
                path="/team/:id"
                element={
                  <SoluperProfileRoute
                    theme={theme}
                    onBack={() =>
                      pageHistory.length > 0 ? handleBack() : transitionToPath('/team')
                    }
                  />
                }
              />
              <Route path="/projects" element={<ProjectsPage theme={theme} />} />
              <Route path="/gallery" element={<GalleryPage theme={theme} />} />
              <Route path="/legacy" element={<LegacyMapPage theme={theme} />} />
              <Route path="/events" element={<EventsPage theme={theme} />} />
              <Route path="/collabs" element={<CollaborationsPage theme={theme} />} />
              <Route path="/login" element={<LoginPage theme={theme} />} />
              <Route
                path="/member"
                element={
                  <PortalGuard requiredRole="MEMBER" theme={theme}>
                    <MemberDashboard theme={theme} />
                  </PortalGuard>
                }
              />
              <Route
                path="/admin"
                element={
                  <PortalGuard requiredRole="ADMIN" theme={theme}>
                    <AdminDashboard theme={theme} />
                  </PortalGuard>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
          </main>
          <DevBot theme={theme} />
          <MentorshipChatbot theme={theme} authUser={user} />
          <Footer theme={theme} />
        </>
      )}
    </div>
  );
}

export default function App({ skipLoadingScreen = false }) {
  return (
    <AuthProvider>
      <AppShell skipLoadingScreen={skipLoadingScreen} />
    </AuthProvider>
  );
}
