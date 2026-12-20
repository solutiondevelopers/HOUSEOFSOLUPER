import React from 'react';
import { Terminal, ChevronRight, Code2 } from 'lucide-react';
import { Button } from '../../shared/components/Button';
import { FoundersCarousel } from './FoundersCarousel';
import { NoticeSection } from './NoticeSection';
import { TechTicker } from './TechTicker';
import { InitiativesSection } from './InitiativesSection';
import { MissionSection } from './MissionSection';

export const HomePage = ({ theme, onNavigate }) => (
  <>
    <section className="min-h-[90vh] flex items-center justify-center relative overflow-hidden bg-transparent">
      <div className="max-w-7xl mx-auto px-6 relative z-10 text-center pt-20">
        <div className={`inline-flex items-center gap-2 px-4 py-2 mb-8 transition-colors cursor-pointer backdrop-blur-md ${theme === 'bot' ? 'bg-black/50 border border-green-700 rounded-none' : (theme === 'light' ? 'rounded-full bg-white/50 border border-slate-200 shadow-sm' : 'rounded-full bg-slate-900/50 border border-slate-700')}`}>
          <span className="flex h-2 w-2 relative">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${theme === 'bot' ? 'bg-green-400' : 'bg-green-400'}`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${theme === 'bot' ? 'bg-green-500' : 'bg-green-500'}`}></span>
          </span>
          <span className={`text-sm font-medium ${theme === 'bot' ? 'text-green-500 font-mono tracking-widest uppercase' : (theme === 'light' ? 'text-slate-600' : 'text-slate-300')}`}>{theme === 'bot' ? 'SYSTEM ONLINE v2.0' : 'v2.0 System Online'}</span>
        </div>
        <h1 className={`text-4xl sm:text-6xl md:text-8xl font-black mb-6 leading-tight ${theme === 'bot' ? 'text-green-500 font-mono tracking-tighter' : (theme === 'light' ? 'text-slate-900 tracking-tighter' : 'text-white font-black tracking-tighter')}`}>
          {theme === 'bot' ? 'INITIATE_' : 'SOLVE'} <span className={`text-transparent bg-clip-text ${theme === 'bot' ? 'bg-green-400 animate-pulse' : 'bg-gradient-to-r from-amber-400 to-yellow-300'}`}>{theme === 'bot' ? 'FUTURE' : 'FUTURE'}</span><br />
          <span className={theme === 'bot' ? 'text-green-800 text-3xl sm:text-5xl md:text-7xl' : (theme === 'light' ? 'text-slate-400 text-3xl sm:text-5xl md:text-7xl' : 'text-slate-600 text-3xl sm:text-5xl md:text-7xl')}>{theme === 'bot' ? '>> DEVELOP_TODAY();' : 'DEVELOP TODAY.'}</span>
        </h1>
        <p className={`text-base sm:text-xl max-w-2xl mx-auto mb-8 sm:mb-10 leading-relaxed ${theme === 'bot' ? 'text-green-700 font-mono text-xs sm:text-sm' : (theme === 'light' ? 'text-slate-600' : 'text-slate-400')}`}>Once A Soluper , Always a Solution Developer.</p>

        {/* Side-by-side Founders Carousel and Interactive Notice Board */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 max-w-6xl mx-auto mb-12 sm:mb-16 items-stretch">
          <FoundersCarousel theme={theme} />
          <NoticeSection theme={theme} />
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-20">
          <Button theme={theme} variant="primary" icon={theme === 'bot' ? Terminal : ChevronRight} onClick={() => onNavigate('team')}>{theme === 'bot' ? 'EXECUTE: MEET_SQUAD' : 'Meet the Squad'}</Button>
          <Button theme={theme} variant="secondary" icon={theme === 'bot' ? Code2 : Terminal} onClick={() => onNavigate('projects')}>{theme === 'bot' ? 'SCAN ARSENAL' : 'View Arsenal'}</Button>
        </div>

        <TechTicker theme={theme} />
      </div>
    </section>
    <InitiativesSection theme={theme} />
    <MissionSection theme={theme} />
  </>
);
