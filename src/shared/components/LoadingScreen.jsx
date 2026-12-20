import React, { useState, useEffect } from 'react';
import { Bot, Sun, Moon } from 'lucide-react';
import { SolutionDevelopersLogo } from './SolutionDevelopersLogo';

export const LoadingScreen = ({ theme, onComplete, toggleTheme }) => {
  const [progress, setProgress] = useState(0);
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    // Fast loading progression with smooth fade-out
    let current = 0;
    let fadeTimer;
    let completeTimer;
    const interval = setInterval(() => {
      const increment = Math.random() * 14 + 10;
      current += increment;

      if (current >= 100) {
        current = 100;
        clearInterval(interval);
        fadeTimer = setTimeout(() => {
          setIsFading(true);
          completeTimer = setTimeout(onComplete, 350);
        }, 180);
      }
      setProgress(current);
    }, 50);

    return () => {
      clearInterval(interval);
      if (fadeTimer) clearTimeout(fadeTimer);
      if (completeTimer) clearTimeout(completeTimer);
    };
  }, [onComplete]);

  // Dynamic Glamorous Gradients based on Theme
  const getBarGradient = () => {
    if (theme === 'bot') return 'bg-gradient-to-r from-emerald-500 via-green-400 to-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.6)]';
    if (theme === 'light') return 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 shadow-[0_0_20px_rgba(99,102,241,0.5)]';
    return 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 shadow-[0_0_20px_rgba(252,211,77,0.6)]';
  };

  const getTextColor = () => {
    if (theme === 'bot') return 'text-emerald-400';
    if (theme === 'light') return 'text-slate-800';
    return 'text-white';
  };

  const bgClass = theme === 'bot' ? 'bg-black' : (theme === 'light' ? 'bg-slate-50' : 'bg-slate-950');

  return (
    <div className={`fixed inset-0 z-[100] flex flex-col items-center justify-center transition-all duration-500 ${bgClass} ${isFading ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'}`}>

      {/* Skip Intro Button */}
      <button
        type="button"
        onClick={onComplete}
        className={`absolute top-8 left-8 px-3.5 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all duration-300 z-[110] backdrop-blur-md border ${theme === 'bot' ? 'bg-black/50 border-green-500/30 text-green-400 hover:border-green-400 font-mono rounded-none' : 'bg-white/10 border-slate-500/20 text-slate-500 hover:text-amber-500 hover:border-amber-500/40'}`}
      >
        Skip Intro
      </button>

      {/* Theme Toggle in Corner */}
      <button onClick={toggleTheme} className={`absolute top-8 right-8 p-3 rounded-full transition-all duration-300 z-[110] flex items-center gap-2 group backdrop-blur-md border ${theme === 'bot' ? 'bg-black/50 border-green-500/30 text-green-500' : 'bg-white/10 border-slate-500/20 text-slate-500'}`}>
        <span className="text-[10px] font-bold tracking-widest opacity-0 group-hover:opacity-100 transition-opacity duration-300 absolute right-full mr-3 whitespace-nowrap">SWITCH MODE</span>
        {theme === 'bot' && <Bot className="w-5 h-5" />}
        {theme === 'light' && <Sun className="w-5 h-5" />}
        {theme === 'dark' && <Moon className="w-5 h-5" />}
      </button>

      <div className="w-full max-w-lg px-8 relative flex flex-col items-center">

        {/* Logo Container with Ambient Glow */}
        <div className="relative mb-16 group">
          <div className={`absolute -inset-10 opacity-20 group-hover:opacity-40 transition-opacity duration-1000 blur-3xl rounded-full ${theme === 'bot' ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
          <SolutionDevelopersLogo
            className="relative w-32 h-32 md:w-40 md:h-40 object-contain drop-shadow-2xl animate-pulse"
          />
        </div>

        {/* Typography */}
        <div className="text-center mb-10 space-y-2">
          <h2 className={`text-4xl md:text-5xl font-black tracking-tighter ${getTextColor()}`}>
            SOLUTION <span className="opacity-50">DEVELOPERS</span>
          </h2>
          <div className="flex items-center justify-center gap-3 opacity-60">
            <span className={`h-[1px] w-8 ${theme === 'bot' ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
            <p className={`text-xs font-mono tracking-[0.4em] uppercase ${getTextColor()}`}>
              {theme === 'bot' ? 'INITIALIZING...' : 'INNOVATING FUTURE'}
            </p>
            <span className={`h-[1px] w-8 ${theme === 'bot' ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
          </div>
        </div>

        {/* GLAMOROUS LOADING BAR */}
        <div className="w-full relative">
          {/* Percentage Float */}
          <div
            className={`absolute -top-8 transition-all duration-100 ease-out font-mono font-bold text-xs ${getTextColor()}`}
            style={{ left: `calc(${progress}% - 12px)` }}
          >
            {Math.round(progress)}%
          </div>

          {/* Bar Container (Glass Effect) */}
          <div className={`h-2 w-full rounded-full overflow-hidden backdrop-blur-xl border ${theme === 'bot' ? 'bg-emerald-900/20 border-emerald-500/20' : 'bg-slate-200/50 border-white/50'}`}>
            {/* The Progress Fill */}
            <div
              className={`h-full relative transition-all duration-200 ease-out rounded-full ${getBarGradient()}`}
              style={{ width: `${progress}%` }}
            >
              {/* Shimmer Effect Overlay */}
              <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/40 to-transparent animate-[shimmer_1.5s_infinite]"></div>

              {/* Leading Glow Head */}
              <div className="absolute right-0 top-0 bottom-0 w-2 bg-white box-shadow-[0_0_10px_white] blur-[2px]"></div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
