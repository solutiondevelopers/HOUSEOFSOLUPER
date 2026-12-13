import React from 'react';
import { Crown } from 'lucide-react';
import { SOLUPERS_DATA } from './data/solupersData';

export const FoundersSection = ({ theme }) => {
  // Explicitly define the order
  const orderedNames = [
    "Hariom Sandve",
    "Tasnim Chaugule",
    "Sammed Chaugule",
    "Vaibhav Gangurde",
    "Prem Gosawi",
    "Ragini Waghmare",
    "Avinash Ailwad"
  ];

  // Filter SOLUPERS_DATA to get only active founders
  const founders = SOLUPERS_DATA.filter(m => orderedNames.includes(m.name) && m.status === 'Active');

  // Sort them exactly according to the orderedNames array
  founders.sort((a, b) => {
    return orderedNames.indexOf(a.name) - orderedNames.indexOf(b.name);
  });

  // Unified Styles for all Originators
  const cardClass = theme === 'bot' ? 'bg-black/90 border-green-500 rounded-none' : (theme === 'light' ? 'bg-white/90 border-amber-200 shadow-xl' : 'bg-slate-900/90 border-amber-500/50');
  const textClass = theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white');
  const subTextClass = theme === 'bot' ? 'text-green-700' : 'text-amber-500';

  return (
    <div className="mb-16 sm:mb-24">
      {/* --- THE ORIGINATORS --- */}
      <div className="flex items-end justify-between mb-6 sm:mb-8">
        <h3 className={`text-xl sm:text-2xl font-bold flex items-center gap-2 ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>
          <Crown className={`w-5 h-5 sm:w-6 sm:h-6 ${theme === 'bot' ? 'text-green-500' : 'text-amber-500'}`} />
          The Originators
        </h3>
      </div>

      {/* Single Grid for all Founders/Co-Founders */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 mb-12 sm:mb-16">
        {founders.map(founder => (
          <div key={founder.id} className={`p-5 sm:p-8 border-2 rounded-2xl sm:rounded-3xl flex flex-col items-center text-center gap-4 sm:gap-6 relative overflow-hidden group transition-all hover:scale-[1.02] ${cardClass}`}>
            {theme !== 'bot' && <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-[shimmer_2s_infinite]"></div>}
            <div className={`w-24 h-24 sm:w-32 sm:h-32 flex-shrink-0 rounded-full border-4 overflow-hidden shadow-lg ${theme === 'bot' ? 'border-green-500' : 'border-amber-400'}`}>
              <img src={founder.image} alt={founder.name} className="w-full h-full object-cover bg-slate-800" />
            </div>
            <div className="relative z-10">
              <h4 className={`text-xl sm:text-2xl font-bold mb-1.5 sm:mb-2 ${textClass}`}>{founder.name}</h4>
              <p className={`font-bold tracking-wide uppercase text-xs sm:text-sm mb-3 sm:mb-4 ${subTextClass}`}>{founder.role}</p>
              <p className={`text-xs sm:text-sm leading-relaxed ${theme === 'bot' ? 'text-green-800' : 'text-slate-500'}`}>{founder.bio}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
