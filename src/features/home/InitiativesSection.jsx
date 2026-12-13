import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Trophy } from 'lucide-react';
import { INITIATIVES_DATA } from './data/homeData';

export const InitiativesSection = ({ theme }) => {
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 5);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 5);
    }
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.addEventListener('scroll', checkScroll);
      window.addEventListener('resize', checkScroll);
      setTimeout(checkScroll, 100);
    }
    return () => {
      if (el) {
        el.removeEventListener('scroll', checkScroll);
      }
      window.removeEventListener('resize', checkScroll);
    };
  }, []);

  const handleScroll = (direction) => {
    if (scrollRef.current) {
      const { clientWidth } = scrollRef.current;
      const amount = direction === 'left' ? -clientWidth * 0.6 : clientWidth * 0.6;
      scrollRef.current.scrollBy({ left: amount, behavior: 'smooth' });
    }
  };

  return (
    <section className="py-24 bg-transparent relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
          <div>
            <span className={`text-xs font-mono font-bold tracking-widest uppercase ${theme === 'bot' ? 'text-green-500' : 'text-amber-500'}`}>
              // OUR ACTIONS IN MOTION
            </span>
            <h2 className={`text-4xl font-extrabold mt-2 ${theme === 'bot' ? 'text-white font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>
              Active Initiatives
            </h2>
          </div>

          {/* Custom Side-Scroll Controls */}
          <div className="flex gap-3 mt-6 md:mt-0">
            <button
              onClick={() => handleScroll('left')}
              disabled={!canScrollLeft}
              className={`p-2.5 rounded-full border transition-all ${!canScrollLeft
                ? 'opacity-40 cursor-not-allowed border-slate-800 text-slate-500'
                : (theme === 'bot' ? 'border-green-800 text-green-500 hover:border-green-500 hover:bg-green-950/30' : (theme === 'light' ? 'border-slate-200 text-slate-700 hover:bg-slate-100' : 'border-slate-700 text-slate-300 hover:bg-slate-800'))
                }`}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => handleScroll('right')}
              disabled={!canScrollRight}
              className={`p-2.5 rounded-full border transition-all ${!canScrollRight
                ? 'opacity-40 cursor-not-allowed border-slate-800 text-slate-500'
                : (theme === 'bot' ? 'border-green-800 text-green-500 hover:border-green-500 hover:bg-green-950/30' : (theme === 'light' ? 'border-slate-200 text-slate-700 hover:bg-slate-100' : 'border-slate-700 text-slate-300 hover:bg-slate-800'))
                }`}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Container */}
        <div
          ref={scrollRef}
          className="flex gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-6"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {INITIATIVES_DATA.map((item) => (
            <div
              key={item.id}
              className={`w-[290px] sm:w-[350px] flex-shrink-0 snap-start border backdrop-blur-md rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 hover:scale-[1.01] ${theme === 'bot'
                ? 'bg-black/90 border-green-900 rounded-none shadow-[0_0_15px_rgba(34,197,94,0.1)]'
                : (theme === 'light' ? 'bg-white/90 border-slate-200 shadow-xl' : 'bg-slate-900/90 border-slate-850 shadow-2xl')
                }`}
            >
              <div>
                {/* Image Container with Hover Zoom */}
                <div className="relative h-44 w-full overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                  <div className="absolute top-3 left-3">
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${theme === 'bot' ? 'bg-green-950/95 border border-green-500 text-green-400 font-mono rounded-none' : 'bg-amber-600/90 text-white'
                      }`}>
                      {item.category}
                    </span>
                  </div>
                </div>

                {/* Text Details */}
                <div className="p-6 text-left">
                  <h3 className={`text-lg font-bold mb-2 ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>
                    {item.title}
                  </h3>
                  <p className={`text-xs leading-relaxed ${theme === 'bot' ? 'text-green-700 font-mono' : (theme === 'light' ? 'text-slate-650' : 'text-slate-400')}`}>
                    {item.desc}
                  </p>
                </div>
              </div>

              {/* Bottom Badge Detail */}
              <div className={`px-6 py-4 border-t flex items-center gap-2 ${theme === 'bot' ? 'border-green-950 font-mono text-green-500' : (theme === 'light' ? 'border-slate-100 text-amber-600' : 'border-slate-850 text-amber-500')
                }`}>
                <Trophy className="w-4 h-4 flex-shrink-0" />
                <span className="text-xs font-bold uppercase tracking-wider">{item.achievement}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
