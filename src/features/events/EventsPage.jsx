import React from 'react';
import { MapPin } from 'lucide-react';
import { SectionTitle } from '../../shared/components/SectionTitle';
import { RevealOnScroll } from '../../shared/components/RevealOnScroll';
import { Button } from '../../shared/components/Button';
import { EVENTS_DATA } from './data/eventsData';

export const EventsPage = ({ theme }) => {
  return (
    <section className="min-h-screen pt-24 pb-24 bg-transparent relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        <SectionTitle theme={theme} title="Events Protocol" subtitle="Upcoming sprints, workshops, and hackathons." />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-12">
          {EVENTS_DATA.map((evt) => (
            <RevealOnScroll key={evt.id}>
              <div className={`group h-full flex flex-col overflow-hidden transition-all duration-300 backdrop-blur-md border ${theme === 'bot'
                ? 'bg-black/80 border-green-900 hover:border-green-500 rounded-none hover:shadow-[0_0_20px_rgba(34,197,94,0.1)]'
                : (theme === 'light' ? 'bg-white/80 rounded-2xl border-slate-200 hover:border-amber-300 hover:shadow-xl hover:shadow-amber-500/10' : 'bg-slate-900/80 rounded-2xl border-slate-800 hover:border-amber-500/50 hover:shadow-2xl hover:shadow-amber-900/20')
                }`}>
                <div className="h-48 relative overflow-hidden bg-slate-800">
                  <img src={evt.image} alt={evt.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <span className={`absolute top-4 right-4 text-xs font-mono px-2.5 py-1 border uppercase tracking-wider ${theme === 'bot' ? 'bg-black border-green-700 text-green-400 rounded-none' : 'bg-slate-900/90 border-slate-800 text-amber-400 rounded-full'
                    }`}>
                    {evt.tag}
                  </span>
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <span className={`text-xs font-mono uppercase tracking-wider mb-2 ${theme === 'bot' ? 'text-green-600' : 'text-amber-500'}`}>{evt.date} /// {evt.time}</span>
                  <h3 className={`text-xl font-bold mb-3 transition-colors ${theme === 'bot' ? 'text-green-400 font-mono group-hover:text-green-300' : (theme === 'light' ? 'text-slate-900 group-hover:text-amber-600' : 'text-white group-hover:text-amber-400')}`}>{evt.title}</h3>
                  <div className={`text-xs flex items-center gap-2 mb-4 ${theme === 'bot' ? 'text-green-800' : 'text-slate-500'}`}>
                    <MapPin className="w-4 h-4" /> {evt.location}
                  </div>
                  <p className={`mb-6 flex-1 text-sm ${theme === 'bot' ? 'text-green-700 font-mono' : (theme === 'light' ? 'text-slate-600' : 'text-slate-400')}`}>{evt.desc}</p>
                  <div className="flex items-center justify-between mt-auto">
                    <span className={`text-xs font-bold font-mono ${evt.status === 'Registration Open' ? 'text-emerald-500' : 'text-amber-500'}`}>● {evt.status}</span>
                    <Button theme={theme} variant="primary">{theme === 'bot' ? 'INIT_REGISTRATION' : 'Register Now'}</Button>
                  </div>
                </div>
              </div>
            </RevealOnScroll>
          ))}
        </div>
      </div>
    </section>
  );
};
