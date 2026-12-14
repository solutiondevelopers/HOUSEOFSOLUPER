import React, { useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowLeft } from 'lucide-react';

import { useTheme } from './shared/hooks/useTheme';
import { GlobalStyles } from './shared/styles/GlobalStyles';
import { Background3D } from './shared/components/Background3D';
import { LoadingScreen } from './shared/components/LoadingScreen';

import { Navbar } from './features/layout/Navbar';
import { Footer } from './features/layout/Footer';

import { HomePage } from './features/home/HomePage';
import { TeamPage } from './features/team/TeamPage';
import { SoluperProfile } from './features/team/SoluperProfile';
import { ProjectsPage } from './features/projects/ProjectsPage';
import { GalleryPage } from './features/gallery/GalleryPage';
import { LegacyMapPage } from './features/legacy/LegacyMapPage';
import { EventsPage } from './features/events/EventsPage';
import { CollaborationsPage } from './features/collaborations/CollaborationsPage';
import { AuthPage } from './features/auth/AuthPage';
import { DevBot } from './features/devbot/DevBot';
import MentorshipChatbot from './features/mentorship/MentorshipChatbot';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [currentPage, setCurrentPage] = useState('home');
  const [pageHistory, setPageHistory] = useState([]);
  const [selectedSoluper, setSelectedSoluper] = useState(null);
  const [loading, setLoading] = useState(true);

  const transitionToPage = (page, nextSoluper) => {
    // 1. Clean up and revert GSAP ScrollTriggers BEFORE unmounting to restore DOM hierarchy
    try {
      if (typeof window !== 'undefined' && typeof ScrollTrigger !== 'undefined' && typeof ScrollTrigger.getAll === 'function') {
        const allTriggers = ScrollTrigger.getAll();
        allTriggers.forEach(t => {
          // Passing true to kill() forces ScrollTrigger to revert its DOM changes (like pin-spacers)
          t.kill(true);
        });
      }
    } catch (e) {
      console.error("GSAP ScrollTrigger pre-navigate cleanup failed:", e);
    }

    // 2. Change the route state
    if (nextSoluper !== undefined) {
      setSelectedSoluper(nextSoluper);
    }
    setCurrentPage(page);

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
      console.error("Body style reset failed:", e);
    }

    setTimeout(() => {
      try {
        window.scrollTo(0, 0);
        if (typeof ScrollTrigger !== 'undefined' && typeof ScrollTrigger.refresh === 'function') {
          ScrollTrigger.refresh();
        }
      } catch (err) {
        console.error("Navigation scroll cleanup error:", err);
      }
    }, 50);
  };

  const handleNavigate = (page) => {
    if (page !== currentPage) {
      setPageHistory((prev) => [...prev, { page: currentPage, soluper: selectedSoluper }]);
    }
    transitionToPage(page);
  };

  const handleBack = () => {
    if (pageHistory.length === 0) {
      if (currentPage !== 'home') {
        transitionToPage('home');
      }
      return;
    }
    const prevEntry = pageHistory[pageHistory.length - 1];
    setPageHistory((prev) => prev.slice(0, -1));
    transitionToPage(prevEntry.page, prevEntry.soluper);
  };

  const handleSoluperClick = (soluper) => {
    setPageHistory((prev) => [...prev, { page: currentPage, soluper: selectedSoluper }]);
    transitionToPage('profile', soluper);
  };

  return (
    <div className={`min-h-screen transition-colors duration-500 overflow-x-hidden ${theme === 'bot' ? 'bg-black selection:bg-green-500/30' : (theme === 'light' ? 'bg-slate-50 selection:bg-amber-500/30' : 'bg-slate-950 selection:bg-amber-500/30')}`}>
      <GlobalStyles theme={theme} />
      <Background3D theme={theme} />
      {loading && <LoadingScreen theme={theme} onComplete={() => setLoading(false)} toggleTheme={toggleTheme} />}
      {!loading && (
        <>
          <Navbar theme={theme} toggleTheme={toggleTheme} activePage={currentPage} onNavigate={handleNavigate} />
          <main className="relative z-10 animate-fade-in">
            {currentPage !== 'profile' && pageHistory.length > 0 && (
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
            {currentPage === 'home' && <HomePage theme={theme} onNavigate={handleNavigate} />}
            {currentPage === 'team' && <TeamPage theme={theme} onSoluperClick={handleSoluperClick} />}
            {currentPage === 'projects' && <ProjectsPage theme={theme} />}
            {currentPage === 'gallery' && <GalleryPage theme={theme} />}
            {currentPage === 'legacy' && <LegacyMapPage theme={theme} />}
            {currentPage === 'events' && <EventsPage theme={theme} />}
            {currentPage === 'collabs' && <CollaborationsPage theme={theme} />}
            {currentPage === 'auth' && <AuthPage theme={theme} />}
            {currentPage === 'profile' && selectedSoluper && <SoluperProfile soluper={selectedSoluper} theme={theme} onBack={handleBack} />}
          </main>
          <DevBot theme={theme} />
          <MentorshipChatbot theme={theme} />
          <Footer theme={theme} />
        </>
      )}
    </div>
  );
}
