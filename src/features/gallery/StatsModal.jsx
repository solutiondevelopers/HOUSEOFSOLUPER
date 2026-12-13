import React from 'react';
import { X, Trophy, Target, GraduationCap, ClipboardList, Users, Images, Milestone } from 'lucide-react';

export const StatsModal = ({ isOpen, onClose, theme }) => {
  if (!isOpen) return null;

  const bgClass = theme === 'bot'
    ? 'bg-black/95 border-green-950 text-green-400 font-mono rounded-none'
    : (theme === 'light' ? 'bg-white border-slate-200 text-slate-900 rounded-3xl' : 'bg-slate-950/95 border-slate-850 text-white rounded-3xl');

  const stats = [
    { label: "Achievements", value: "25+", desc: "Milestones & Trophies", icon: Trophy, color: "text-amber-500" },
    { label: "Hackathons", value: "15", desc: "National & Inter-College sprints", icon: Target, color: "text-red-500" },
    { label: "Workshops", value: "30+", desc: "Masterclasses & System Sessions", icon: GraduationCap, color: "text-blue-500" },
    { label: "Outreach & Surveys", value: "12+", desc: "Field visits & research audits", icon: ClipboardList, color: "text-emerald-500" },
    { label: "Active Contributors", value: "75+", desc: "Core and Lead Solupers", icon: Users, color: "text-purple-500" },
    { label: "Memories Captured", value: "60+", desc: "Living photographic logs", icon: Images, color: "text-pink-500" }
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 overflow-y-auto animate-[fade-in_0.2s_ease-out]">
      <div className={`relative max-w-3xl w-full p-8 border backdrop-blur-xl shadow-2xl overflow-y-auto max-h-[90vh] ${bgClass}`}>
        {/* Close Button */}
        <button onClick={onClose} className="absolute top-6 right-6 text-slate-500 hover:text-slate-200 transition-all bg-white/5 hover:bg-white/10 p-2 rounded-full z-10">
          <X className="w-5 h-5" />
        </button>

        {/* Heading */}
        <div className="mb-8">
          <span className={`text-xs font-mono font-bold tracking-widest uppercase ${theme === 'bot' ? 'text-green-500' : 'text-amber-500'}`}>
            // CORE REGISTRY LOGS
          </span>
          <h2 className="text-2xl md:text-3xl font-black mt-1">Syndicate Dashboard Stats</h2>
          <p className="text-xs text-slate-500 mt-1">Live database index of Solution Developers milestones & accomplishments.</p>
        </div>

        {/* Statistics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
          {stats.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div
                key={i}
                className={`p-5 rounded-2xl border ${theme === 'bot'
                  ? 'border-green-950 bg-black/40'
                  : (theme === 'light' ? 'bg-slate-50 border-slate-100' : 'bg-slate-900/40 border-slate-800/40')
                  }`}
              >
                <div className="flex justify-between items-start mb-3">
                  <span className={`text-3xl font-black ${theme === 'bot' ? 'text-green-400' : 'text-amber-500'}`}>{stat.value}</span>
                  <Icon className={`w-5 h-5 ${stat.color}`} />
                </div>
                <div className="font-extrabold text-sm mb-1">{stat.label}</div>
                <div className="text-[10.5px] text-slate-500 font-medium leading-tight">{stat.desc}</div>
              </div>
            );
          })}
        </div>

        {/* Short Timeline summary */}
        <div className={`p-6 rounded-2xl border mb-6 ${theme === 'bot'
          ? 'border-green-950 bg-black/40'
          : (theme === 'light' ? 'bg-slate-50 border-slate-100' : 'bg-slate-900/40 border-slate-800/40')
          }`}>
          <h3 className="font-extrabold mb-4 text-sm uppercase tracking-wider flex items-center gap-2">
            <Milestone className="w-4 h-4 text-amber-500" /> Historic Landmark Eras
          </h3>
          <div className="space-y-4 text-xs font-semibold">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <span className="text-slate-400">Era I Presidential (Hariom Sandve)</span>
              <span className={theme === 'bot' ? 'text-green-500' : 'text-amber-500'}>July 2025 - Dec 2025</span>
            </div>
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <span className="text-slate-400">Era II Presidential (Prem & Ragini)</span>
              <span className={theme === 'bot' ? 'text-green-500' : 'text-amber-500'}>Jan 2026 - June 2026</span>
            </div>
            <div className="flex items-center justify-between pb-1">
              <span className="text-slate-400">Era III Presidential (Sammed & Sneha)</span>
              <span className={theme === 'bot' ? 'text-green-500' : 'text-amber-500'}>July 2026 - Dec 2026</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-[10px] text-slate-650 font-mono">
          SECURE PROTOCOL // DB_VER_2.45 // SOLUTION DEVELOPERS
        </div>
      </div>
    </div>
  );
};
