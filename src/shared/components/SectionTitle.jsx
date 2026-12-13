import React from 'react';

export const SectionTitle = ({ title, subtitle, align = "center", theme }) => (
  <div className={`mb-12 sm:mb-16 ${align === "left" ? "text-left" : "text-center"} relative z-10 px-2`}>
    <h2 className={`text-3xl sm:text-4xl md:text-5xl font-black mb-3 sm:mb-4 tracking-tight 
      ${theme === 'bot' ? 'text-green-400 font-mono uppercase' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>
      {theme === 'bot' && <span className="mr-2 text-green-600 blink">&gt;</span>}
      {title}
      <span className={theme === 'bot' ? 'text-green-600' : 'text-amber-500'}>{theme === 'bot' ? '_' : '.'}</span>
    </h2>
    <div className={`h-1.5 w-20 sm:w-24 rounded-full ${align === "center" ? "mx-auto" : ""} ${theme === 'bot' ? 'bg-green-700 h-0.5' : 'bg-gradient-to-r from-amber-600 to-yellow-400'}`}></div>
    {subtitle && <p className={`mt-4 sm:mt-6 max-w-2xl mx-auto text-sm sm:text-base md:text-lg 
      ${theme === 'bot' ? 'text-green-600/80 font-mono text-xs sm:text-sm' : (theme === 'light' ? 'text-slate-600' : 'text-slate-400')}`}>
      {subtitle}</p>}
  </div>
);
