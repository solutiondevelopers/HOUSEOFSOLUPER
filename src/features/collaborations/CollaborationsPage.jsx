import React from 'react';
import { Network, Activity, ArrowRight, Handshake, Mail } from 'lucide-react';
import { SectionTitle } from '../../shared/components/SectionTitle';
import { Button } from '../../shared/components/Button';
import { scrollToContact } from '../../shared/utils/navigation';
import { COLLABORATIONS } from './data/collaborationsData';

export const CollaborationsPage = ({ theme }) => {
  // Helper to get color classes based on the 'color' prop in mock data
  const getColorClasses = (color) => {
    if (theme === 'bot') return {
      bg: 'bg-green-900/20',
      text: 'text-green-500',
      border: 'border-green-800'
    };
    const colors = {
      blue: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
      green: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
      purple: 'text-purple-500 bg-purple-500/10 border-purple-500/20',
      cyan: 'text-cyan-500 bg-cyan-500/10 border-cyan-500/20'
    };
    return {
      bg: colors[color].split(' ')[1],
      text: colors[color].split(' ')[0],
      border: colors[color].split(' ')[2]
    };
  };

  return (
    <section className="px-6 pb-24 min-h-screen pt-24 bg-transparent relative z-10 overflow-hidden">
      {/* Abstract Background Network Graphic */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-20">
        <div className={`absolute top-1/4 -right-20 w-96 h-96 rounded-full blur-[100px] ${theme === 'bot' ? 'bg-green-900' : 'bg-amber-500'}`} />
        <div className={`absolute bottom-0 -left-20 w-80 h-80 rounded-full blur-[80px] ${theme === 'bot' ? 'bg-green-900' : 'bg-purple-500'}`} />

        {/* Simple Mesh Grid SVG */}
        <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke={theme === 'bot' ? '#22c55e' : (theme === 'light' ? '#cbd5e1' : '#334155')} strokeWidth="0.5" opacity="0.3" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="flex flex-col items-center mb-16">
          <div className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-6 flex items-center gap-2 border ${theme === 'bot' ? 'bg-green-900/20 text-green-500 border-green-800' : (theme === 'light' ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-amber-900/20 text-amber-400 border-amber-800')}`}>
            <Network className="w-4 h-4" /> Global Network Status: Online
          </div>
          <SectionTitle theme={theme} title="Strategic Alliances" subtitle="Expanding our capabilities through global partnerships." />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {COLLABORATIONS.map((collab, idx) => {
            const colors = getColorClasses(collab.color);
            const Icon = collab.icon;

            return (
              <div
                key={idx}
                onClick={scrollToContact}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    scrollToContact();
                  }
                }}
                className={`group relative p-1 rounded-3xl cursor-pointer transition-all duration-500 hover:-translate-y-2 ${theme === 'bot' ? 'bg-gradient-to-br from-green-900 via-black to-black' : 'bg-gradient-to-br from-slate-800 via-transparent to-transparent'}`}
              >

                {/* Card Content */}
                <div className={`h-full p-8 rounded-[22px] border relative overflow-hidden backdrop-blur-md flex flex-col justify-between transition-all duration-300
                            ${theme === 'bot' ? 'bg-black border-green-900 hover:border-green-500' : (theme === 'light' ? 'bg-white/80 border-slate-200 hover:shadow-xl hover:border-amber-200' : 'bg-slate-900/80 border-slate-800 hover:bg-slate-800 hover:border-slate-600')}
                         `}>
                  {/* Hover Glow Effect */}
                  <div className={`absolute -right-20 -top-20 w-40 h-40 rounded-full blur-[50px] transition-opacity duration-500 opacity-0 group-hover:opacity-30 ${theme === 'bot' ? 'bg-green-500' : 'bg-amber-500'}`} />

                  <div className="flex justify-between items-start mb-6 relative z-10">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center border ${colors.bg} ${colors.text} ${colors.border}`}>
                      <Icon className="w-8 h-8" />
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border flex items-center gap-1.5
                                     ${theme === 'bot' ? 'bg-green-900/20 text-green-500 border-green-800' : (theme === 'light' ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-slate-800 text-slate-300 border-slate-700')}
                                 `}>
                      <div className={`w-1.5 h-1.5 rounded-full ${theme === 'bot' ? 'bg-green-500 animate-pulse' : 'bg-green-500'}`} />
                      {collab.status}
                    </div>
                  </div>

                  <div className="relative z-10 mb-8">
                    <h3 className={`text-2xl font-bold mb-2 ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>
                      {collab.name}
                    </h3>
                    <p className={`text-sm leading-relaxed ${theme === 'bot' ? 'text-green-800 font-mono' : (theme === 'light' ? 'text-slate-600' : 'text-slate-400')}`}>
                      {collab.desc}
                    </p>
                  </div>

                  {/* Bottom Stats / Footer */}
                  <div className={`pt-6 mt-auto border-t flex items-center justify-between ${theme === 'bot' ? 'border-green-900' : 'border-slate-200/10'}`}>
                    <div className="flex items-center gap-2">
                      <Activity className={`w-4 h-4 ${theme === 'bot' ? 'text-green-600' : 'text-slate-400'}`} />
                      <span className={`text-sm font-semibold ${theme === 'bot' ? 'text-green-500 font-mono' : (theme === 'light' ? 'text-slate-700' : 'text-slate-200')}`}>
                        {collab.stats}
                      </span>
                    </div>
                    <div className={`transform translate-x-4 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all duration-300 ${theme === 'bot' ? 'text-green-500' : 'text-amber-500'}`}>
                      <ArrowRight className="w-5 h-5" />
                    </div>
                  </div>

                </div>
              </div>
            )
          })}
        </div>

        {/* Bottom Call to Action */}
        <div className={`mt-20 p-8 rounded-3xl text-center border relative overflow-hidden ${theme === 'bot' ? 'bg-green-900/10 border-green-800' : (theme === 'light' ? 'bg-gradient-to-r from-amber-50 to-orange-50 border-amber-100' : 'bg-slate-900 border-slate-800')}`}>
          <div className={`inline-block p-4 rounded-full mb-4 ${theme === 'bot' ? 'bg-green-900/20 text-green-500' : 'bg-amber-100 text-amber-600'}`}>
            <Handshake className="w-8 h-8" />
          </div>
          <h3 className={`text-2xl font-bold mb-3 ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>Become a Partner</h3>
          <p className={`max-w-xl mx-auto mb-8 ${theme === 'bot' ? 'text-green-700 font-mono' : 'text-slate-500'}`}>
            We are always looking for organizations that share our vision for the future of technology.
          </p>
          <Button type="button" onClick={scrollToContact} theme={theme} variant="primary" icon={Mail}>Initiate Protocol</Button>
        </div>
      </div>
    </section>
  )
};
