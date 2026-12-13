import React from 'react';
import { Activity } from 'lucide-react';
import { LEADERSHIP_TIMELINE } from './data/leadershipTimelineData';

export const LeadershipTimeline = ({ theme }) => {
  return (
    <div className={`mb-16 sm:mb-24 p-4 sm:p-8 rounded-2xl sm:rounded-3xl border relative overflow-hidden ${theme === 'bot' ? 'bg-black/50 border-green-900 rounded-none' : (theme === 'light' ? 'bg-white/50 border-slate-200' : 'bg-slate-900/50 border-slate-800')}`}>
      <h3 className={`text-xl sm:text-2xl font-bold mb-8 sm:mb-12 flex items-center gap-2 ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}><Activity className="w-5 h-5 sm:w-6 sm:h-6" /> Presidential Map</h3>
      <div className="relative">
        <div className={`absolute left-3 sm:left-4 top-0 bottom-0 w-0.5 ${theme === 'bot' ? 'bg-green-900' : 'bg-slate-700'}`}></div>
        <div className="space-y-8 sm:space-y-12">
          {LEADERSHIP_TIMELINE.map((item, idx) => (
            <div key={idx} className="relative pl-8 sm:pl-12">
              <div className={`absolute left-[7px] sm:left-[11px] top-1.5 w-3 h-3 rounded-full border-2 ${theme === 'bot' ? 'bg-black border-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-slate-900 border-amber-500'}`}></div>
              <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2 mb-2">
                <span className={`text-xs sm:text-sm font-bold px-2 py-0.5 rounded w-fit ${theme === 'bot' ? 'bg-green-900/30 text-green-400 font-mono' : 'bg-amber-600/10 text-amber-500'}`}>{item.year}</span>
                <h4 className={`text-base sm:text-lg font-bold ${theme === 'bot' ? 'text-white' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>{item.leader}</h4>
                <span className={`text-xs sm:text-sm ${theme === 'bot' ? 'text-green-700' : 'text-slate-500'}`}>// {item.role}</span>
              </div>
              <p className={`${theme === 'bot' ? 'text-green-800 font-mono text-xs sm:text-sm' : 'text-slate-400 text-xs sm:text-sm'}`}>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
