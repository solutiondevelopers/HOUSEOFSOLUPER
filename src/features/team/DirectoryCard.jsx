import React from 'react';
import { Github, Linkedin } from 'lucide-react';
import { isValidExternalUrl } from '../../shared/utils/navigation';

export const DirectoryCard = ({ soluper, theme, onClick }) => {
  const getDesign = () => {
    const role = soluper.role.toLowerCase();
    const isPast = soluper.status === 'Past';

    if (isPast) {
      return {
        bg: theme === 'bot'
          ? 'bg-black border-zinc-800 text-zinc-500 font-mono'
          : 'bg-gradient-to-b from-zinc-900 via-neutral-900 to-black text-slate-300 shadow-[0_15px_30px_rgba(0,0,0,0.5)]',
        border: 'border-zinc-800/80',
        glow: 'shadow-[inset_0_0_20px_rgba(255,255,255,0.02)]',
        badge: '🩶 Core Soluper',
        badgeColor: 'bg-zinc-800/30 border-zinc-700/50 text-zinc-400',
        accentColor: 'border-zinc-500/40',
        innerBorder: 'border-zinc-800/30'
      };
    }

    if (role.includes('founder') || role.includes('chief executive')) {
      return {
        bg: theme === 'bot'
          ? 'bg-black border-red-600 text-red-500 font-mono shadow-[0_0_20px_rgba(220,38,38,0.25)]'
          : 'bg-gradient-to-b from-red-950 via-red-900 to-rose-950 text-white shadow-[0_15px_35px_rgba(220,38,38,0.18)]',
        border: 'border-amber-500/50',
        glow: 'shadow-[inset_0_0_30px_rgba(245,158,11,0.18)]',
        badge: '👑 Founder',
        badgeColor: 'bg-amber-500/20 border-amber-500/40 text-amber-400',
        accentColor: 'border-amber-400/70',
        innerBorder: 'border-amber-500/20'
      };
    }

    if (role.includes('architect')) {
      return {
        bg: theme === 'bot'
          ? 'bg-black border-orange-500 text-orange-500 font-mono shadow-[0_0_20px_rgba(249,115,22,0.25)]'
          : 'bg-gradient-to-b from-orange-950 via-amber-950 to-stone-900 text-white shadow-[0_15px_35px_rgba(249,115,22,0.15)]',
        border: 'border-yellow-500/50',
        glow: 'shadow-[inset_0_0_30px_rgba(234,179,8,0.18)]',
        badge: '🚀 Tech Architect',
        badgeColor: 'bg-yellow-500/20 border-yellow-500/40 text-yellow-400',
        accentColor: 'border-yellow-400/70',
        innerBorder: 'border-yellow-500/20'
      };
    }

    if (role.includes('president')) {
      return {
        bg: theme === 'bot'
          ? 'bg-black border-red-500 text-red-500 font-mono shadow-[0_0_25px_rgba(239,68,68,0.25)]'
          : 'bg-gradient-to-b from-red-950 via-red-900 to-rose-950 text-white shadow-[0_15px_35px_rgba(220,38,38,0.18)]',
        border: 'border-amber-500/50',
        glow: 'shadow-[inset_0_0_30px_rgba(245,158,11,0.18)]',
        badge: '👑 President',
        badgeColor: 'bg-amber-500/20 border-amber-500/40 text-amber-400',
        accentColor: 'border-amber-400/70',
        innerBorder: 'border-amber-500/20'
      };
    }

    if (role.includes('technical lead')) {
      return {
        bg: theme === 'bot'
          ? 'bg-black border-cyan-500 text-cyan-400 font-mono shadow-[0_0_20px_rgba(6,182,212,0.25)]'
          : 'bg-gradient-to-b from-blue-950 via-slate-900 to-indigo-950 text-white shadow-[0_15px_35px_rgba(59,130,246,0.15)]',
        border: 'border-slate-400/50',
        glow: 'shadow-[inset_0_0_30px_rgba(148,163,184,0.18)]',
        badge: '🚀 Tech Lead',
        badgeColor: 'bg-slate-500/20 border-slate-400/40 text-slate-300',
        accentColor: 'border-slate-300/70',
        innerBorder: 'border-slate-400/25'
      };
    }

    if (role.includes('operational')) {
      return {
        bg: theme === 'bot'
          ? 'bg-black border-purple-500 text-purple-400 font-mono shadow-[0_0_20px_rgba(168,85,247,0.25)]'
          : 'bg-gradient-to-b from-purple-950 via-fuchsia-950 to-indigo-950 text-white shadow-[0_15px_35px_rgba(168,85,247,0.15)]',
        border: 'border-pink-500/40',
        glow: 'shadow-[inset_0_0_30px_rgba(236,72,153,0.18)]',
        badge: '⚙️ Operational Lead',
        badgeColor: 'bg-pink-500/20 border-pink-500/40 text-pink-300',
        accentColor: 'border-pink-400/70',
        innerBorder: 'border-pink-500/20'
      };
    }

    if (role.includes('event')) {
      return {
        bg: theme === 'bot'
          ? 'bg-black border-yellow-500 text-yellow-500 font-mono shadow-[0_0_20px_rgba(234,179,8,0.25)]'
          : 'bg-gradient-to-b from-amber-950 via-yellow-950 to-stone-900 text-white shadow-[0_15px_35px_rgba(234,179,8,0.15)]',
        border: 'border-yellow-600/50',
        glow: 'shadow-[inset_0_0_30px_rgba(202,138,4,0.18)]',
        badge: '🎯 Event Lead',
        badgeColor: 'bg-yellow-600/20 border-yellow-500/40 text-yellow-400',
        accentColor: 'border-yellow-500/70',
        innerBorder: 'border-yellow-600/20'
      };
    }

    if (role.includes('documentation') || role.includes('marketing')) {
      return {
        bg: theme === 'bot'
          ? 'bg-black border-green-500 text-green-400 font-mono shadow-[0_0_20px_rgba(34,197,94,0.25)]'
          : 'bg-gradient-to-b from-emerald-950 via-green-950 to-stone-900 text-white shadow-[0_15px_35px_rgba(16,185,129,0.15)]',
        border: 'border-emerald-500/40',
        glow: 'shadow-[inset_0_0_30px_rgba(16,185,129,0.18)]',
        badge: '📄 Documentation Lead',
        badgeColor: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400',
        accentColor: 'border-amber-400/60',
        innerBorder: 'border-emerald-500/20'
      };
    }

    if (role.includes('media') || role.includes('project & research')) {
      return {
        bg: theme === 'bot'
          ? 'bg-black border-purple-500 text-purple-400 font-mono shadow-[0_0_20px_rgba(168,85,247,0.25)]'
          : 'bg-gradient-to-b from-purple-950 via-fuchsia-950 to-indigo-950 text-white shadow-[0_15px_35px_rgba(168,85,247,0.15)]',
        border: 'border-pink-500/40',
        glow: 'shadow-[inset_0_0_30px_rgba(236,72,153,0.18)]',
        badge: role.includes('media') ? '📢 Media Lead' : '🔬 Research Lead',
        badgeColor: 'bg-pink-500/20 border-pink-500/40 text-pink-300',
        accentColor: 'border-pink-400/70',
        innerBorder: 'border-pink-500/20'
      };
    }

    if (soluper.roleGroup === 'Jr.' || role.includes('jr')) {
      return {
        bg: theme === 'bot'
          ? 'bg-black border-emerald-500 text-emerald-400 font-mono shadow-[0_0_20px_rgba(16,185,129,0.2)]'
          : 'bg-gradient-to-b from-slate-900 via-zinc-900 to-stone-950 text-white shadow-[0_15px_30px_rgba(0,0,0,0.5)]',
        border: 'border-amber-500/40',
        glow: 'shadow-[inset_0_0_25px_rgba(245,158,11,0.12)]',
        badge: '🌱 Jr. Soluper',
        badgeColor: 'bg-amber-500/20 border-amber-500/40 text-amber-300',
        accentColor: 'border-amber-400/60',
        innerBorder: 'border-amber-500/20'
      };
    }

    return {
      bg: theme === 'bot'
        ? 'bg-black border-green-900 text-green-700 font-mono'
        : 'bg-gradient-to-b from-zinc-900 via-stone-900 to-neutral-950 text-white shadow-[0_15px_30px_rgba(0,0,0,0.5)]',
      border: 'border-zinc-700/60',
      glow: 'shadow-[inset_0_0_25px_rgba(255,255,255,0.03)]',
      badge: `⭐ Lead`,
      badgeColor: 'bg-zinc-700/30 border-zinc-600/50 text-zinc-300',
      accentColor: 'border-zinc-500/60',
      innerBorder: 'border-zinc-700/20'
    };
  };

  const design = getDesign();
  const hasLinkedIn = isValidExternalUrl(soluper.social?.linkedin);
  const hasGitHub = isValidExternalUrl(soluper.social?.github);

  return (
    <div
      onClick={() => onClick(soluper)}
      className={`relative p-6 pt-7 pb-6 cursor-pointer flex flex-col items-center justify-between overflow-hidden group transition-all duration-500 hover:scale-[1.03] hover:-translate-y-1.5 active:scale-95 ${design.bg} ${design.border} ${design.glow} ${theme === 'bot' ? 'rounded-none border-[1.5px]' : 'rounded-3xl border-[1.5px] hover:shadow-[0_20px_45px_rgba(0,0,0,0.5)]'
        }`}
      style={{ minHeight: '390px' }}
    >
      {/* Decorative Frame Layout (Apple / Luxury Style) */}
      {theme !== 'bot' && (
        <>
          {/* Golden/Silver Ornamental Corners */}
          <div className={`absolute top-3.5 left-3.5 w-4 h-4 border-t-[1.5px] border-l-[1.5px] ${design.accentColor} pointer-events-none z-10 transition-transform duration-500 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5`} />
          <div className={`absolute top-3.5 right-3.5 w-4 h-4 border-t-[1.5px] border-r-[1.5px] ${design.accentColor} pointer-events-none z-10 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5`} />
          <div className={`absolute bottom-3.5 left-3.5 w-4 h-4 border-b-[1.5px] border-l-[1.5px] ${design.accentColor} pointer-events-none z-10 transition-transform duration-500 group-hover:-translate-x-0.5 group-hover:translate-y-0.5`} />
          <div className={`absolute bottom-3.5 right-3.5 w-4 h-4 border-b-[1.5px] border-r-[1.5px] ${design.accentColor} pointer-events-none z-10 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:translate-y-0.5`} />

          {/* Double border inner box */}
          <div className={`absolute inset-3.5 border-[1.5px] ${design.innerBorder} rounded-[22px] pointer-events-none transition-all duration-500 group-hover:scale-[0.98]`} />

          {/* Radial Light glow / Radial background pattern */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.06)_0%,transparent_70%)] pointer-events-none opacity-40" />

          {/* High-end Metallic sheen hover effect */}
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_ease-out] pointer-events-none" />
        </>
      )}

      {/* Profile cut-out with circular background glow */}
      <div className="relative flex justify-center mt-1">
        {/* Glow behind portrait */}
        <div className="absolute w-44 h-44 rounded-full blur-xl opacity-40 bg-white/20 transition-all duration-500 group-hover:scale-110 pointer-events-none" />

        <div className="relative w-44 h-44 transition-transform duration-500 group-hover:scale-105">
          {/* Profile Image with Gold/Silver border frame */}
          <div className={`w-full h-full overflow-hidden relative flex-shrink-0 flex items-center justify-center transition-all duration-500 ${theme === 'bot'
            ? 'rounded-none border-2 border-green-500 grayscale group-hover:grayscale-0'
            : `rounded-full p-[5px] bg-gradient-to-b from-white/15 via-transparent to-black/40 border-[2px] ${design.accentColor} shadow-[0_8px_25px_rgba(0,0,0,0.5),0_0_25px_rgba(255,255,255,0.03)] group-hover:shadow-[0_10px_35px_rgba(255,255,255,0.12)]`
            }`}>
            {/* Inner secondary border frame */}
            <div className="w-full h-full rounded-full overflow-hidden border-[2px] border-black/40 flex items-center justify-center bg-slate-800">
              <img
                src={soluper.image}
                alt={soluper.name}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.08]"
              />
            </div>
          </div>

          {/* Active Status Dot */}
          {soluper.status === 'Active' && (
            <div className={`absolute bottom-2 right-2 w-5 h-5 rounded-full border-2 z-10 transition-transform duration-500 group-hover:scale-110 ${theme === 'bot' ? 'border-black bg-green-500 rounded-none' : 'border-slate-900 bg-green-400'
              }`} />
          )}
        </div>
      </div>

      {/* Information Section / Glassmorphism Panel */}
      <div className="relative z-10 w-full text-center mt-3 pb-1 flex flex-col items-center flex-1 justify-end">
        {/* Social Icons (LinkedIn & GitHub circular buttons) */}
        {(hasLinkedIn || hasGitHub) && (
          <div className="flex items-center justify-center gap-3 my-3 relative z-20">
            {hasLinkedIn && (
              <a
                href={soluper.social.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-300 hover:scale-110 active:scale-95 ${theme === 'bot'
                  ? 'bg-black border-green-700 text-green-400 hover:bg-green-950 hover:border-green-400'
                  : 'bg-white/10 border-white/25 text-white/90 hover:bg-white/20 hover:text-white hover:border-amber-400 hover:shadow-[0_0_14px_rgba(245,158,11,0.4)]'
                  }`}
                aria-label={`${soluper.name}'s LinkedIn`}
                title="LinkedIn Profile"
              >
                <Linkedin className="w-5 h-5" />
              </a>
            )}
            {hasGitHub && (
              <a
                href={soluper.social.github}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-300 hover:scale-110 active:scale-95 ${theme === 'bot'
                  ? 'bg-black border-green-700 text-green-400 hover:bg-green-950 hover:border-green-400'
                  : 'bg-white/10 border-white/25 text-white/90 hover:bg-white/20 hover:text-white hover:border-amber-400 hover:shadow-[0_0_14px_rgba(245,158,11,0.4)]'
                  }`}
                aria-label={`${soluper.name}'s GitHub`}
                title="GitHub Profile"
              >
                <Github className="w-5 h-5" />
              </a>
            )}
          </div>
        )}

        {/* Member Name */}
        <h4 className={`text-xl sm:text-[21px] font-black tracking-tight transition-colors ${theme === 'bot' ? 'text-green-400 font-mono group-hover:text-green-300' : 'text-white'
          }`}>
          {soluper.name}
        </h4>

        {/* Designation Title */}
        <p className={`text-xs sm:text-[12.5px] font-extrabold tracking-widest uppercase mt-1.5 ${theme === 'bot' ? 'text-green-600 font-mono' : 'text-amber-400/90'
          }`}>
          {soluper.role}
        </p>
      </div>
    </div>
  );
};
