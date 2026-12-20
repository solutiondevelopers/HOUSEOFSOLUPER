import React, { useState } from 'react';
import { Radio, ArrowLeft, ArrowRight } from 'lucide-react';
import { NOTICES } from './data/homeData';

export const NoticeSection = ({ theme }) => {
  const [activeIndex, setActiveIndex] = useState(0);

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
    <div className="w-full max-w-xl mx-auto px-2 sm:px-4 relative z-20 flex flex-col">
      <div className="mb-4 sm:mb-6 min-h-[28px] flex items-center justify-between gap-2">
        <h3 className={`text-xs sm:text-sm font-bold uppercase tracking-widest flex items-center gap-2 ${theme === 'bot' ? 'text-green-500 font-mono' : (theme === 'light' ? 'text-slate-500' : 'text-slate-400')}`}>
          <Radio className={`w-4 h-4 ${theme === 'bot' ? 'animate-pulse' : ''}`} /> {theme === 'bot' ? "SYSTEM_BROADCAST" : "Broadcast Feed"}
        </h3>
        <span className={`text-[10px] sm:text-xs font-mono font-semibold ${theme === 'bot' ? 'text-green-700' : 'text-slate-500'}`}>
          {String(activeIndex + 1).padStart(2, '0')} / {String(NOTICES.length).padStart(2, '0')}
        </span>
      </div>
      <div className={`rounded-2xl sm:rounded-3xl overflow-hidden border flex flex-col transition-all duration-500 min-h-[300px] sm:h-[280px] relative ${theme === 'bot'
        ? 'bg-black border-green-900 rounded-none shadow-[0_0_15px_rgba(34,197,94,0.1)]'
        : (theme === 'light' ? 'bg-white border-slate-200 shadow-xl' : 'bg-slate-900/60 border-slate-800 shadow-2xl')
        }`}>
        <div className="relative flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Card Image */}
          <div className="w-full md:w-2/5 h-32 sm:h-36 md:h-full relative overflow-hidden bg-slate-800 flex-shrink-0">
            <img
              src={activeNotice.image}
              alt={activeNotice.title}
              className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-black/60 via-black/20 to-transparent"></div>
          </div>

          {/* Card Details */}
          <div className="flex-1 p-3.5 sm:p-5 flex flex-col justify-between text-left">
            <div>
              <div className="flex items-center justify-between gap-2 sm:gap-4 mb-1.5 sm:mb-2">
                <span className={`text-[8px] sm:text-[9px] px-2 py-0.5 rounded border font-bold uppercase tracking-wider ${getTagColor(activeNotice.type)}`}>
                  {activeNotice.type}
                </span>
                <span className={`text-[9px] sm:text-[10px] ${theme === 'bot' ? 'text-green-700 font-mono' : 'text-slate-500'}`}>
                  {activeNotice.date}
                </span>
              </div>

              <h4 className={`text-xs sm:text-sm font-bold mb-1.5 sm:mb-2 line-clamp-2 ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>
                {activeNotice.title}
              </h4>

              <p className={`text-[11px] sm:text-xs leading-relaxed line-clamp-3 sm:line-clamp-4 ${theme === 'bot' ? 'text-green-800 font-mono' : (theme === 'light' ? 'text-slate-600' : 'text-slate-400')}`}>
                {activeNotice.desc}
              </p>
            </div>

            {/* Navigation and Indicators */}
            <div className="flex items-center justify-between pt-2.5 sm:pt-3 mt-2 sm:mt-auto border-t border-slate-200/10">
              {/* Dot Indicators */}
              <div className="flex gap-1.5">
                {NOTICES.map((_, idx) => (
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

              {/* Arrow Buttons */}
              <div className="flex gap-1.5">
                <button
                  onClick={handlePrev}
                  className={`p-1.5 rounded-full border transition-all ${theme === 'bot'
                    ? 'border-green-800 text-green-500 hover:border-green-500 hover:bg-green-950/30 rounded-none'
                    : 'border-slate-700 text-slate-400 hover:text-amber-500 hover:border-amber-500 hover:bg-slate-800/40'
                    }`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={handleNext}
                  className={`p-1.5 rounded-full border transition-all ${theme === 'bot'
                    ? 'border-green-800 text-green-500 hover:border-green-500 hover:bg-green-950/30 rounded-none'
                    : 'border-slate-700 text-slate-400 hover:text-amber-500 hover:border-amber-500 hover:bg-slate-800/40'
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
