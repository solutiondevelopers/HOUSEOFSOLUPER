import React, { useState, useEffect } from 'react';
import { Quote, ArrowLeft, ArrowRight } from 'lucide-react';
import { FOUNDERS_NOTES } from './data/homeData';
import { SOLUPERS_DATA } from '../team/data/solupersData';

export const FoundersCarousel = ({ theme }) => {
  const activeNotes = FOUNDERS_NOTES.filter(note => SOLUPERS_DATA.some(m => m.name === note.name && m.status === 'Active'));
  const count = activeNotes.length;

  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMobile = windowWidth < 640;
  const isTablet = windowWidth >= 640 && windowWidth < 1024;

  const cardWidth = isTablet ? 165 : 200;
  const cardHeight = isTablet ? 135 : 150;
  const radius = isTablet ? 225 : 285;

  useEffect(() => {
    if (isMobile) {
      const timer = setInterval(() => {
        setActiveIndex(prev => (prev + 1) % count);
      }, 4000);
      return () => clearInterval(timer);
    }
  }, [isMobile, count]);

  if (isMobile) {
    return (
      <div className="w-full flex flex-col items-center justify-center relative z-20 px-2 sm:px-4">
        <h3 className={`mb-4 sm:mb-6 text-xs sm:text-sm font-bold uppercase tracking-widest flex items-center justify-center gap-2 ${theme === 'bot' ? 'text-green-500 font-mono' : (theme === 'light' ? 'text-slate-500' : 'text-slate-400')}`}>
          <Quote className="w-4 h-4" /> {theme === 'bot' ? "SOLUPERS_LOGS" : "Solupers' Notes"}
        </h3>
        <div className="w-full max-w-sm overflow-hidden relative pb-2">
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          >
            {activeNotes.map((note, index) => {
              const soluper = SOLUPERS_DATA.find(m => m.name === note.name);
              const displayRole = soluper ? soluper.role : note.role;
              return (
                <div key={index} className="w-full flex-shrink-0 px-1.5">
                  <div className={`rounded-2xl p-4 sm:p-5 border backdrop-blur-md flex flex-col justify-between min-h-[160px] text-left
                    ${theme === 'bot' ? 'bg-black/90 border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.2)]' : (theme === 'light' ? 'bg-white/95 border-slate-200 shadow-xl' : 'bg-slate-900/95 border-slate-700 shadow-2xl')}
                  `}>
                    <div className="flex items-center gap-3 mb-2.5">
                      <img src={note.image} alt={note.name} className={`w-10 h-10 rounded-full border-2 object-cover ${theme === 'bot' ? 'border-green-500' : 'border-amber-500'}`} />
                      <div>
                        <h4 className={`text-xs font-bold ${theme === 'bot' ? 'text-green-400' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>{note.name}</h4>
                        <span className={`text-[10px] ${theme === 'bot' ? 'text-green-700 font-mono' : (theme === 'light' ? 'text-slate-500' : 'text-slate-400')}`}>{displayRole}</span>
                      </div>
                    </div>
                    <p className={`text-[11px] sm:text-xs leading-relaxed italic ${theme === 'bot' ? 'text-green-600 font-mono' : (theme === 'light' ? 'text-slate-600' : 'text-slate-300')}`}>
                      "{note.quote}"
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Navigation Controls */}
          <div className="flex justify-between items-center mt-3 px-2">
            <button
              onClick={() => setActiveIndex((activeIndex - 1 + count) % count)}
              className={`p-1.5 rounded-full border transition-all ${theme === 'bot' ? 'border-green-800 text-green-500 rounded-none' : 'border-slate-800 text-slate-400 hover:text-amber-500'}`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>

            <div className="flex gap-1.5">
              {activeNotes.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-1.5 transition-all duration-300 rounded-full ${idx === activeIndex
                    ? (theme === 'bot' ? 'w-4 bg-green-500' : 'w-4 bg-amber-500')
                    : (theme === 'bot' ? 'w-1.5 bg-green-900' : 'w-1.5 bg-slate-600')
                    }`}
                />
              ))}
            </div>

            <button
              onClick={() => setActiveIndex((activeIndex + 1) % count)}
              className={`p-1.5 rounded-full border transition-all ${theme === 'bot' ? 'border-green-800 text-green-500 rounded-none' : 'border-slate-800 text-slate-400 hover:text-amber-500'}`}
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3D Carousel view for Desktop / Tablet
  return (
    <div className="w-full h-[320px] perspective-1000 overflow-visible flex flex-col items-center justify-center relative z-20">
      <h3 className={`mb-8 text-sm font-bold uppercase tracking-widest flex items-center gap-2 ${theme === 'bot' ? 'text-green-500 font-mono' : (theme === 'light' ? 'text-slate-500' : 'text-slate-400')}`}>
        <Quote className="w-4 h-4" /> {theme === 'bot' ? "SOLUPERS_LOGS" : "Solupers' Notes"}
      </h3>
      {/* 3D Container */}
      <div
        className="relative preserve-3d animate-spin-3d pause-on-hover cursor-pointer"
        style={{ width: `${cardWidth}px`, height: `${cardHeight}px` }}
      >
        {activeNotes.map((note, index) => {
          const soluper = SOLUPERS_DATA.find(m => m.name === note.name);
          const displayRole = soluper ? soluper.role : note.role;
          const angle = (360 / count) * index;
          return (
            <div
              key={index}
              className={`absolute inset-0 rounded-2xl p-4 border backdrop-blur-md backface-hidden flex flex-col justify-center transition-all duration-300
                    ${theme === 'bot' ? 'bg-black/90 border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.2)]' : (theme === 'light' ? 'bg-white/95 border-slate-200 shadow-xl' : 'bg-slate-900/95 border-slate-700 shadow-2xl')}
                 `}
              style={{
                transform: `rotateY(${angle}deg) translateZ(${radius}px)`,
                width: `${cardWidth}px`,
                height: `${cardHeight}px`
              }}
            >
              <div className="flex items-center gap-3 mb-2 text-left">
                <img src={note.image} alt={note.name} className={`w-9 h-9 rounded-full border border-2 object-cover ${theme === 'bot' ? 'border-green-500' : 'border-amber-500'}`} />
                <div className="min-w-0">
                  <h4 className={`text-xs font-bold truncate ${theme === 'bot' ? 'text-green-400' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>{note.name}</h4>
                  <span className={`text-[9px] block truncate ${theme === 'bot' ? 'text-green-700' : (theme === 'light' ? 'text-slate-500' : 'text-slate-400')}`}>{displayRole}</span>
                </div>
              </div>
              <p className={`text-[11px] leading-relaxed italic text-left ${theme === 'bot' ? 'text-green-600 font-mono' : (theme === 'light' ? 'text-slate-600' : 'text-slate-300')}`}>
                "{note.quote}"
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
