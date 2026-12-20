import React, { useState } from 'react';
import { MapPin, CheckCircle2, X, Mail, Calendar } from 'lucide-react';
import { SectionTitle } from '../../shared/components/SectionTitle';
import { RevealOnScroll } from '../../shared/components/RevealOnScroll';
import { Button } from '../../shared/components/Button';
import { scrollToContact } from '../../shared/utils/navigation';
import { EVENTS_DATA } from './data/eventsData';

export const EventsPage = ({ theme }) => {
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [registeredIds, setRegisteredIds] = useState([]);

  const handleInterestToggle = (eventId) => {
    setRegisteredIds((prev) =>
      prev.includes(eventId) ? prev : [...prev, eventId],
    );
  };

  const modalBgClass =
    theme === 'bot'
      ? 'bg-black/95 border-green-700 text-green-400 font-mono rounded-none'
      : theme === 'light'
        ? 'bg-white border-slate-200 text-slate-900 rounded-3xl'
        : 'bg-slate-950/95 border-slate-800 text-white rounded-3xl';

  return (
    <section className="min-h-screen pt-24 pb-24 bg-transparent relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        <SectionTitle theme={theme} title="Events Protocol" subtitle="Upcoming sprints, workshops, and hackathons." />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-12">
          {EVENTS_DATA.map((evt) => {
            const isRegistered = registeredIds.includes(evt.id);
            return (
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
                    <div className="flex items-center justify-between mt-auto gap-3">
                      <span className={`text-xs font-bold font-mono ${evt.status === 'Registration Open' ? 'text-emerald-500' : 'text-amber-500'}`}>● {evt.status}</span>
                      <Button
                        type="button"
                        theme={theme}
                        variant={isRegistered ? 'secondary' : 'primary'}
                        onClick={() => setSelectedEvent(evt)}
                      >
                        {isRegistered
                          ? (theme === 'bot' ? 'REGISTERED' : 'Registered ✓')
                          : (theme === 'bot' ? 'INIT_REGISTRATION' : 'Register Now')}
                      </Button>
                    </div>
                  </div>
                </div>
              </RevealOnScroll>
            );
          })}
        </div>
      </div>

      {selectedEvent && (
        <div
          onClick={() => setSelectedEvent(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-[fade-in_0.2s_ease-out]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative max-w-lg w-full p-6 sm:p-8 border backdrop-blur-xl shadow-2xl ${modalBgClass}`}
          >
            <button
              type="button"
              onClick={() => setSelectedEvent(null)}
              aria-label="Close event registration"
              className="absolute top-5 right-5 text-slate-400 hover:text-amber-500 transition-colors p-2 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <span className={`text-[10px] font-mono uppercase tracking-widest ${theme === 'bot' ? 'text-green-600' : 'text-amber-500'}`}>
              // EVENT_PROTOCOL // {selectedEvent.tag.toUpperCase()}
            </span>
            <h3 className="text-2xl font-black mt-1 mb-3">{selectedEvent.title}</h3>

            <div className={`space-y-1.5 text-xs mb-4 ${theme === 'bot' ? 'text-green-600' : 'text-slate-400'}`}>
              <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-amber-500" /> {selectedEvent.date} ({selectedEvent.time})</div>
              <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-amber-500" /> {selectedEvent.location}</div>
            </div>

            <p className={`text-sm leading-relaxed mb-6 ${theme === 'bot' ? 'text-green-700' : (theme === 'light' ? 'text-slate-600' : 'text-slate-300')}`}>
              {selectedEvent.desc}
            </p>

            {registeredIds.includes(selectedEvent.id) ? (
              <div className={`p-3.5 rounded-xl border mb-5 flex items-center gap-2 text-xs font-semibold ${theme === 'bot' ? 'border-green-600 bg-green-950/30 text-green-400 rounded-none' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'}`}>
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>Interest recorded! For team slot confirmation, contact us below.</span>
              </div>
            ) : null}

            <div className="flex flex-col sm:flex-row gap-3">
              {!registeredIds.includes(selectedEvent.id) && (
                <Button
                  type="button"
                  theme={theme}
                  variant="primary"
                  className="flex-1"
                  onClick={() => handleInterestToggle(selectedEvent.id)}
                >
                  {theme === 'bot' ? 'CONFIRM_SLOT' : 'Confirm Interest'}
                </Button>
              )}
              <Button
                type="button"
                theme={theme}
                variant="secondary"
                icon={Mail}
                className="flex-1"
                onClick={() => {
                  setSelectedEvent(null);
                  scrollToContact();
                }}
              >
                Contact Organizers
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
