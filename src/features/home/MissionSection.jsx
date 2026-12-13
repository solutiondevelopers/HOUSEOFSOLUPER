import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Atom } from 'lucide-react';
import { MISSION_CARDS } from './data/homeData';

gsap.registerPlugin(ScrollTrigger);

export const MissionSection = ({ theme }) => {
  const sectionRef = useRef(null);
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth < 1024 : false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isMobile) return;

    let ctx = gsap.context(() => {
      const cards = gsap.utils.toArray('.mission-goal-card');

      // Setup GSAP scroll-lock timeline with pinning
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: `+=${cards.length * 120}%`, // scroll space per card
          pin: true,
          scrub: 1, // smooth scroll-scrub
          anticipatePin: 1,
        }
      });

      // Animate card sequence sequentially
      cards.forEach((card, idx) => {
        if (idx === 0) {
          gsap.set(card, { opacity: 1, y: 0, scale: 1, pointerEvents: "auto" });
        } else {
          tl.fromTo(card,
            { opacity: 0, y: 100, scale: 0.95 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              pointerEvents: "auto",
              duration: 1
            },
            idx * 1.5 - 0.3
          );
        }

        if (idx < cards.length - 1) {
          tl.to(card, {
            opacity: 0,
            y: -100,
            scale: 0.95,
            pointerEvents: "none",
            duration: 1
          }, (idx + 1) * 1.5 - 0.5);
        }
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [theme, isMobile]);

  const cardBgClass = theme === 'bot'
    ? 'bg-black/90 border-green-950 text-green-500 rounded-none shadow-[0_0_25px_rgba(34,197,94,0.1)]'
    : (theme === 'light' ? 'bg-white/95 border-amber-300 shadow-2xl shadow-amber-500/5 rounded-2xl lg:rounded-[32px]' : 'bg-slate-900/90 border-amber-500/25 shadow-2xl shadow-amber-500/5 rounded-2xl lg:rounded-[32px]');

  if (isMobile) {
    return (
      <section className="py-12 sm:py-16 px-4 bg-transparent z-20 relative">
        <div className="max-w-3xl mx-auto text-center mb-8 sm:mb-10">
          <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2 ${theme === 'bot' ? 'bg-green-950/40 text-green-500 border border-green-800' : 'bg-amber-100 text-amber-600 border border-amber-200'
            }`}>
            <Atom className="w-3.5 h-3.5 animate-spin" /> Our Core Philosophy
          </div>
          <h2 className={`text-2xl sm:text-3xl font-black tracking-tight ${theme === 'bot' ? 'text-green-500 font-mono' : 'text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-yellow-400'
            }`}>
            Our Mission, Together
          </h2>
        </div>

        <div className="max-w-3xl mx-auto flex flex-col gap-6">
          {MISSION_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <div
                key={idx}
                className={`p-5 sm:p-7 border backdrop-blur-md transition-all duration-300 ${cardBgClass}`}
              >
                <div className="flex items-center gap-3 mb-3.5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${theme === 'bot' ? 'border-green-800 bg-green-950/40 text-green-400' : 'border-amber-200 bg-amber-50 text-amber-600'
                    }`}>
                    <Icon className="w-4 h-4 animate-pulse" />
                  </div>
                  <span className={`text-xs font-mono font-bold tracking-wider ${theme === 'bot' ? 'text-green-600' : 'text-amber-500'
                    }`}>
                    GOAL 0{idx + 1}
                  </span>
                </div>

                <div className="w-full h-44 sm:h-52 rounded-xl overflow-hidden mb-4 border border-slate-500/10">
                  <img src={card.image} alt={card.title} className="w-full h-full object-cover" />
                </div>

                <h3 className={`text-lg sm:text-xl font-extrabold tracking-tight mb-2 ${theme === 'bot' ? 'text-white font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')
                  }`}>
                  {card.title}
                </h3>

                <p className={`text-xs sm:text-sm leading-relaxed ${theme === 'bot' ? 'text-green-700 font-mono' : (theme === 'light' ? 'text-slate-600' : 'text-slate-400')
                  }`}>
                  {card.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} className="relative min-h-screen bg-transparent flex items-center justify-center overflow-hidden z-20">

      {/* Persistent Sticky Section Title */}
      <div className="absolute top-12 left-1/2 -translate-x-1/2 text-center max-w-3xl px-6 pointer-events-none w-full z-30">
        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2 ${theme === 'bot' ? 'bg-green-950/40 text-green-500 border border-green-800' : 'bg-amber-100 text-amber-600 border border-amber-200'
          }`}>
          <Atom className="w-3.5 h-3.5 animate-spin" /> Our Core Philosophy
        </div>
        <h2 className={`text-3xl lg:text-4xl font-black tracking-tight ${theme === 'bot' ? 'text-green-500 font-mono' : 'text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-yellow-400'
          }`}>
          Our Mission, Together
        </h2>
      </div>

      {/* Card Reveal Showcase Box */}
      <div className="max-w-6xl mx-auto px-6 w-full h-[60vh] min-h-[480px] lg:h-[45vh] relative flex items-center justify-center mt-20 overflow-visible">
        {MISSION_CARDS.map((card, idx) => {
          const isEven = idx % 2 === 0;
          const Icon = card.icon;

          return (
            <div
              key={idx}
              className={`mission-goal-card absolute inset-x-0 p-6 lg:p-10 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center h-full w-full opacity-0 pointer-events-none border backdrop-blur-md transition-all duration-300 ${cardBgClass}`}
              style={{ willChange: "transform, opacity" }}
            >
              {/* Image Block: Left-Right Alternation */}
              <div className={`w-full h-[24vh] lg:h-full rounded-2xl overflow-hidden border shadow-md relative order-1 ${isEven ? 'lg:order-1' : 'lg:order-2'} ${theme === 'bot' ? 'border-green-900' : 'border-slate-200/10'
                }`}>
                <img
                  src={card.image}
                  alt={card.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
              </div>

              {/* Text Block: Right-Left Alternation */}
              <div className={`space-y-4 lg:space-y-6 text-left flex flex-col justify-center order-2 ${isEven ? 'lg:order-2' : 'lg:order-1'}`}>
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${theme === 'bot' ? 'border-green-800 bg-green-950/40 text-green-400' : 'border-amber-200 bg-amber-50 text-amber-600'
                    }`}>
                    <Icon className="w-5 h-5 animate-pulse" />
                  </div>
                  <span className={`text-xs font-mono font-bold tracking-wider ${theme === 'bot' ? 'text-green-600 font-mono' : 'text-amber-500'
                    }`}>
                    GOAL 0{idx + 1}
                  </span>
                </div>

                <h3 className={`text-2xl lg:text-3xl font-extrabold tracking-tight ${theme === 'bot' ? 'text-white font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')
                  }`}>
                  {card.title}
                </h3>

                <p className={`text-sm lg:text-base leading-relaxed ${theme === 'bot' ? 'text-green-700 font-mono' : (theme === 'light' ? 'text-slate-600' : 'text-slate-400')
                  }`}>
                  {card.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>

    </section>
  );
};
