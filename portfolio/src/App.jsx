import React, { useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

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
  const [selectedSoluper, setSelectedSoluper] = useState(null);
  const [loading, setLoading] = useState(true);

  const handleNavigate = (page) => {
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

  const handleSoluperClick = (soluper) => {
    setSelectedSoluper(soluper);
    handleNavigate('profile');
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
            {currentPage === 'home' && <HomePage theme={theme} onNavigate={handleNavigate} />}
            {currentPage === 'team' && <TeamPage theme={theme} onSoluperClick={handleSoluperClick} />}
            {currentPage === 'projects' && <ProjectsPage theme={theme} />}
            {currentPage === 'gallery' && <GalleryPage theme={theme} />}
            {currentPage === 'legacy' && <LegacyMapPage theme={theme} />}
            {currentPage === 'events' && <EventsPage theme={theme} />}
            {currentPage === 'collabs' && <CollaborationsPage theme={theme} />}
            {currentPage === 'auth' && <AuthPage theme={theme} />}
            {currentPage === 'profile' && selectedSoluper && <SoluperProfile soluper={selectedSoluper} theme={theme} onBack={() => handleNavigate('team')} />}
          </main>
          <DevBot theme={theme} />
          <MentorshipChatbot theme={theme} />
          <Footer theme={theme} />
        </>
      )}
    </div>
  );
}
