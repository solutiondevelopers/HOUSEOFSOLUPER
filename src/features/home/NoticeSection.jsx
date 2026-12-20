import React, { useState, useRef } from 'react';
import { Radio, ArrowLeft, ArrowRight } from 'lucide-react';
import { NOTICES } from './data/homeData';

export const NoticeSection = ({ theme }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef(null);

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % NOTICES.length);
  };

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + NOTICES.length) % NOTICES.length);
  };

  const activeNotice = NOTICES[activeIndex];

  const getTagColor = (type) => {
    if (type === 'Urgent') return theme === 'bot' ? 'border-red-900 bg-red-950/40 text-red-400' : 'bg-red-100 text-red-600 border-red-200';
    if (type === 'System') return theme === 'bot' ? 'border-amber-900 bg-amber-950/40 text-amber-400' : 'bg-amber-100 text-amber-600 border-amber-200';
    return theme === 'bot' ? 'border-green-900 bg-green-950/40 text-green-400' : 'bg-green-100 text-green-600 border-green-200';
  };

  return (
    <div className="w-full min-w-0 max-w-xl mx-auto px-0 sm:px-4 relative z-20 flex flex-col">
      <div className="mb-4 sm:mb-6 min-h-[28px] flex items-center justify-between gap-2">
        <h3 className={`text-xs sm:text-sm font-bold uppercase tracking-widest flex items-center gap-2 ${theme === 'bot' ? 'text-green-500 font-mono' : (theme === 'light' ? 'text-slate-500' : 'text-slate-400')}`}>
          <Radio className={`w-4 h-4 flex-shrink-0 ${theme === 'bot' ? 'animate-pulse' : ''}`} />
          <span>{theme === 'bot' ? "SYSTEM_BROADCAST" : "Broadcast Feed"}</span>
        </h3>
        <span className={`text-[10px] sm:text-xs font-mono font-semibold flex-shrink-0 ${theme === 'bot' ? 'text-green-700' : 'text-slate-500'}`}>
          {String(activeIndex + 1).padStart(2, '0')} / {String(NOTICES.length).padStart(2, '0')}
        </span>
      </div>

      <div
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const deltaX = e.changedTouches[0].clientX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(deltaX) < 35) return;
          if (deltaX < 0) handleNext();
          else handlePrev();
        }}
        className={`rounded-2xl sm:rounded-3xl overflow-hidden border flex flex-col transition-all duration-500 h-auto md:h-[280px] relative touch-pan-y ${theme === 'bot'
          ? 'bg-black border-green-900 rounded-none shadow-[0_0_15px_rgba(34,197,94,0.1)]'
          : (theme === 'light' ? 'bg-white border-slate-200 shadow-xl' : 'bg-slate-900/60 border-slate-800 shadow-2xl')
          }`}
      >
        <div className="relative flex-1 flex flex-col md:flex-row w-full min-w-0 md:overflow-hidden">
          {/* Card Image */}
          <div className="w-full md:w-2/5 h-44 sm:h-52 md:h-full relative overflow-hidden bg-slate-800 flex-shrink-0">
            <img
              src={activeNotice.image}
              alt={activeNotice.title}
              className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-black/60 via-black/20 to-transparent"></div>
          </div>

          {/* Card Details */}
          <div className="flex-1 min-w-0 p-4 sm:p-5 flex flex-col justify-between text-left gap-3">
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2 sm:gap-4 mb-2">
                <span className={`text-[9px] px-2 py-0.5 rounded border font-bold uppercase tracking-wider ${getTagColor(activeNotice.type)}`}>
                  {activeNotice.type}
                </span>
                <span className={`text-[10px] flex-shrink-0 ${theme === 'bot' ? 'text-green-700 font-mono' : 'text-slate-500'}`}>
                  {activeNotice.date}
                </span>
              </div>

              <h4 className={`text-sm sm:text-base md:text-sm font-bold mb-1.5 sm:mb-2 md:line-clamp-2 ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>
                {activeNotice.title}
              </h4>

              <p className={`text-xs leading-relaxed md:line-clamp-4 ${theme === 'bot' ? 'text-green-800 font-mono' : (theme === 'light' ? 'text-slate-600' : 'text-slate-400')}`}>
                {activeNotice.desc}
              </p>
            </div>

            {/* Navigation and Indicators */}
            <div className={`flex items-center justify-between pt-3 mt-auto border-t ${theme === 'bot' ? 'border-green-900/60' : (theme === 'light' ? 'border-slate-200' : 'border-slate-800')}`}>
              {/* Dot Indicators */}
              <div className="flex items-center gap-1.5">
                {NOTICES.map((notice, idx) => (
                  <button
                    key={notice.id}
                    type="button"
                    aria-label={`View notice ${idx + 1}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-1.5 transition-all duration-300 rounded-full ${idx === activeIndex
                      ? (theme === 'bot' ? 'w-5 bg-green-500' : 'w-5 bg-amber-500')
                      : (theme === 'bot' ? 'w-1.5 bg-green-900' : 'w-1.5 bg-slate-600')
                      }`}
                  />
                ))}
              </div>

              {/* Arrow Buttons */}
              <div className="flex items-center gap-2 sm:gap-1.5">
                <button
                  type="button"
                  aria-label="Previous notice"
                  onClick={handlePrev}
                  className={`p-2 sm:p-1.5 rounded-full border transition-all ${theme === 'bot'
                    ? 'border-green-800 text-green-500 hover:border-green-500 hover:bg-green-950/30 rounded-none'
                    : (theme === 'light'
                      ? 'border-slate-200 text-slate-500 hover:text-amber-500 hover:border-amber-500 hover:bg-slate-100'
                      : 'border-slate-700 text-slate-400 hover:text-amber-500 hover:border-amber-500 hover:bg-slate-800/40')
                    }`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Next notice"
                  onClick={handleNext}
                  className={`p-2 sm:p-1.5 rounded-full border transition-all ${theme === 'bot'
                    ? 'border-green-800 text-green-500 hover:border-green-500 hover:bg-green-950/30 rounded-none'
                    : (theme === 'light'
                      ? 'border-slate-200 text-slate-500 hover:text-amber-500 hover:border-amber-500 hover:bg-slate-100'
                      : 'border-slate-700 text-slate-400 hover:text-amber-500 hover:border-amber-500 hover:bg-slate-800/40')
                    }`}
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
