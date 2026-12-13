import React from 'react';
import { SectionTitle } from '../../shared/components/SectionTitle';
import { LeadershipTimeline } from './LeadershipTimeline';
import { JourneyTimeline } from './JourneyTimeline';

export const LegacyMapPage = ({ theme }) => {
  return (
    <section className="min-h-screen pt-24 pb-24 bg-transparent relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        <SectionTitle theme={theme} title="Presidential Map" subtitle="The leadership eras of Solution Developers." />
        <LeadershipTimeline theme={theme} />

        {/* Journey Timeline under Presidential Map */}
        <div className="mt-16 animate-[fade-in_0.5s_ease-out]">
          <div className="text-center mb-12">
            <span className={`text-xs font-mono font-bold tracking-widest uppercase ${theme === 'bot' ? 'text-green-500' : 'text-amber-500'}`}>
                      // OUR CHRONOLOGY
            </span>
            <h3 className={`text-3xl font-extrabold mt-2 ${theme === 'bot' ? 'text-white' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>
              Journey Timeline
            </h3>
          </div>
          <JourneyTimeline theme={theme} />
        </div>
      </div>
    </section>
  );
};
