import React, { useState } from 'react';
import { ArrowLeft, BookOpen, Mail, Trophy, Cpu, Activity, User, MapPin, Briefcase, Calendar, UserCheck, UserMinus, Linkedin, Github, Twitter, ExternalLink } from 'lucide-react';
import { AchievementsGallery } from './AchievementsGallery';
import { ProfileBlogsSection } from './ProfileBlogsSection';
import { isValidExternalUrl, scrollToContact } from '../../shared/utils/navigation';

export const SoluperProfile = ({
  soluper,
  theme,
  onBack,
  canEditAchievements = false,
  canManageBlogs = false,
  isAuthenticated = false,
  onSaveAchievements,
  onRefreshProfile,
  onSessionExpired,
}) => {
  const [view, setView] = useState('overview'); // 'overview', 'achievements', or 'blogs'
  const achievementCount = Array.isArray(soluper.personalAchievements)
    ? soluper.personalAchievements.length
    : 0;
  const blogCount = Array.isArray(soluper.blogs) ? soluper.blogs.length : 0;

  const getProfileDesign = () => {
    const role = soluper.role.toLowerCase();
    const isPast = soluper.status === 'Past';
    const isLight = theme === 'light';

    if (isPast) {
      return {
        headerGradient: 'from-zinc-950 via-zinc-900 to-black',
        accentBorder: 'border-zinc-800',
        textAccent: 'text-zinc-400',
        bgAccent: 'bg-zinc-800/10',
        badgeColor: 'bg-zinc-800/30 border-zinc-700/50 text-zinc-400',
        badgeText: '🩶 Core Soluper',
        accentColor: 'border-zinc-500/40',
        innerBorder: 'border-zinc-800/30',
        glowColor: 'rgba(255, 255, 255, 0.05)',
        cardClass: 'bg-slate-900/60 border border-zinc-800/60 backdrop-blur-md shadow-2xl',
        chipClass: 'bg-zinc-800/50 text-zinc-400 border-zinc-800/50',
        competencyClass: 'bg-zinc-900/40 text-zinc-400 border-zinc-800/40',
        roleColor: isLight ? 'text-zinc-700' : 'text-zinc-400'
      };
    }

    if (role.includes('founder') || role.includes('chief') || role.includes('architect')) {
      const isArchitect = role.includes('architect');
      return {
        headerGradient: isArchitect ? 'from-orange-950 via-amber-950 to-stone-950' : 'from-red-950 via-red-900 to-rose-950',
        accentBorder: isArchitect ? 'border-yellow-500/50' : 'border-amber-500/50',
        textAccent: 'text-[#D4AF37]',
        bgAccent: isArchitect ? 'bg-yellow-500/10' : 'bg-amber-500/10',
        badgeColor: 'bg-[#D4AF37]/10 border-[#D4AF37]/45 text-[#D4AF37]',
        badgeText: isArchitect ? '🚀 Tech Architect' : '👑 Founder',
        accentColor: isArchitect ? 'border-yellow-400/70' : 'border-amber-400/70',
        innerBorder: isArchitect ? 'border-yellow-500/20' : 'border-amber-500/20',
        glowColor: isArchitect ? 'rgba(234, 179, 8, 0.25)' : 'rgba(145, 0, 0, 0.35)',
        cardClass: isArchitect
          ? 'bg-orange-950/20 border border-orange-900/25 backdrop-blur-md shadow-2xl'
          : 'bg-red-950/20 border border-red-900/25 backdrop-blur-md shadow-2xl',
        chipClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/20',
        competencyClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/25',
        roleColor: isLight
          ? (isArchitect ? 'text-amber-800' : 'text-red-800')
          : (isArchitect ? 'text-yellow-400' : 'text-[#f5ebd5]/95')
      };
    }

    if (role.includes('president')) {
      return {
        headerGradient: 'from-red-950 via-red-900 to-rose-950',
        accentBorder: 'border-amber-500/50',
        textAccent: 'text-[#D4AF37]',
        bgAccent: 'bg-amber-500/10',
        badgeColor: 'bg-[#D4AF37]/10 border-[#D4AF37]/45 text-[#D4AF37]',
        badgeText: '👑 President',
        accentColor: 'border-amber-400/70',
        innerBorder: 'border-amber-500/20',
        glowColor: 'rgba(145, 0, 0, 0.35)',
        cardClass: 'bg-red-950/20 border border-red-900/25 backdrop-blur-md shadow-2xl',
        chipClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/20',
        competencyClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/25',
        roleColor: isLight ? 'text-red-800' : 'text-[#f5ebd5]/95'
      };
    }

    if (role.includes('technical lead')) {
      return {
        headerGradient: 'from-blue-950 via-slate-900 to-indigo-950',
        accentBorder: 'border-slate-400/50',
        textAccent: 'text-[#D4AF37]',
        bgAccent: 'bg-slate-500/10',
        badgeColor: 'bg-[#D4AF37]/10 border-[#D4AF37]/45 text-[#D4AF37]',
        badgeText: '🚀 Tech Lead',
        accentColor: 'border-slate-300/70',
        innerBorder: 'border-slate-400/25',
        glowColor: 'rgba(148, 163, 184, 0.25)',
        cardClass: 'bg-blue-950/20 border border-blue-900/25 backdrop-blur-md shadow-2xl',
        chipClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/20',
        competencyClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/25',
        roleColor: isLight ? 'text-[#1e3a8a]' : 'text-slate-300'
      };
    }

    if (role.includes('operational')) {
      return {
        headerGradient: 'from-purple-950 via-fuchsia-950 to-indigo-950',
        accentBorder: 'border-pink-500/40',
        textAccent: 'text-[#D4AF37]',
        bgAccent: 'bg-pink-500/10',
        badgeColor: 'bg-[#D4AF37]/10 border-[#D4AF37]/45 text-[#D4AF37]',
        badgeText: '⚙️ Operational Lead',
        accentColor: 'border-pink-400/70',
        innerBorder: 'border-pink-500/20',
        glowColor: 'rgba(236, 72, 153, 0.25)',
        cardClass: 'bg-purple-950/20 border border-purple-900/25 backdrop-blur-md shadow-2xl',
        chipClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/20',
        competencyClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/25',
        roleColor: isLight ? 'text-[#701a75]' : 'text-pink-300'
      };
    }

    if (role.includes('event')) {
      return {
        headerGradient: 'from-amber-950 via-yellow-950 to-stone-900',
        accentBorder: 'border-yellow-600/50',
        textAccent: 'text-[#D4AF37]',
        bgAccent: 'bg-yellow-600/10',
        badgeColor: 'bg-[#D4AF37]/10 border-[#D4AF37]/45 text-[#D4AF37]',
        badgeText: '🎯 Event Lead',
        accentColor: 'border-yellow-500/70',
        innerBorder: 'border-yellow-600/20',
        glowColor: 'rgba(234, 179, 8, 0.25)',
        cardClass: 'bg-amber-950/20 border border-amber-900/25 backdrop-blur-md shadow-2xl',
        chipClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/20',
        competencyClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/25',
        roleColor: isLight ? 'text-amber-800' : 'text-yellow-400'
      };
    }

    if (role.includes('documentation') || role.includes('marketing')) {
      return {
        headerGradient: 'from-emerald-950 via-green-950 to-stone-900',
        accentBorder: 'border-emerald-500/40',
        textAccent: 'text-[#D4AF37]',
        bgAccent: 'bg-emerald-500/10',
        badgeColor: 'bg-[#D4AF37]/10 border-[#D4AF37]/45 text-[#D4AF37]',
        badgeText: '📄 Documentation Lead',
        accentColor: 'border-amber-400/60',
        innerBorder: 'border-emerald-500/20',
        glowColor: 'rgba(16, 185, 129, 0.25)',
        cardClass: 'bg-emerald-950/20 border border-emerald-900/25 backdrop-blur-md shadow-2xl',
        chipClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/20',
        competencyClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/25',
        roleColor: isLight ? 'text-[#065f46]' : 'text-emerald-300'
      };
    }

    if (role.includes('media') || role.includes('project & research')) {
      return {
        headerGradient: 'from-purple-950 via-fuchsia-950 to-indigo-950',
        accentBorder: 'border-pink-500/40',
        textAccent: 'text-[#D4AF37]',
        bgAccent: 'bg-pink-500/10',
        badgeColor: 'bg-[#D4AF37]/10 border-[#D4AF37]/45 text-[#D4AF37]',
        badgeText: role.includes('media') ? '📢 Media Lead' : '🔬 Research Lead',
        accentColor: 'border-pink-400/70',
        innerBorder: 'border-pink-500/20',
        glowColor: 'rgba(236, 72, 153, 0.25)',
        cardClass: 'bg-purple-950/20 border border-purple-900/25 backdrop-blur-md shadow-2xl',
        chipClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/20',
        competencyClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/25',
        roleColor: isLight ? 'text-[#701a75]' : 'text-pink-300'
      };
    }

    if (soluper.roleGroup === 'Jr.' || role.includes('jr')) {
      return {
        headerGradient: 'from-slate-900 via-zinc-900 to-stone-950',
        accentBorder: 'border-amber-500/40',
        textAccent: 'text-[#D4AF37]',
        bgAccent: 'bg-amber-500/10',
        badgeColor: 'bg-[#D4AF37]/10 border-[#D4AF37]/45 text-[#D4AF37]',
        badgeText: '🌱 Jr. Soluper',
        accentColor: 'border-amber-400/60',
        innerBorder: 'border-amber-500/20',
        glowColor: 'rgba(145, 0, 0, 0.3)',
        cardClass: 'bg-slate-900/60 border border-amber-900/30 backdrop-blur-md shadow-2xl',
        chipClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/20',
        competencyClass: 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/25',
        roleColor: isLight ? 'text-amber-800' : 'text-amber-300'
      };
    }

    if (soluper.roleGroup === 'Member' || (!soluper.roleGroup && soluper.status !== 'Past')) {
      return {
        headerGradient: 'from-slate-900 via-zinc-900 to-neutral-950',
        accentBorder: 'border-slate-500/40',
        textAccent: 'text-slate-200',
        bgAccent: 'bg-slate-500/10',
        badgeColor: 'bg-slate-500/15 border-slate-400/40 text-slate-200',
        badgeText: '👤 Member',
        accentColor: 'border-slate-400/60',
        innerBorder: 'border-slate-500/20',
        glowColor: 'rgba(148, 163, 184, 0.2)',
        cardClass: 'bg-slate-900/60 border border-slate-700/40 backdrop-blur-md shadow-2xl',
        chipClass: 'bg-slate-700/20 text-slate-200 border-slate-600/30',
        competencyClass: 'bg-slate-700/20 text-slate-200 border-slate-600/30',
        roleColor: isLight ? 'text-slate-700' : 'text-slate-300'
      };
    }

    // Default Charcoal Theme
    return {
      headerGradient: 'from-zinc-900 via-stone-900 to-neutral-950',
      accentBorder: 'border-zinc-700/60',
      textAccent: 'text-zinc-300',
      bgAccent: 'bg-zinc-700/10',
      badgeColor: 'bg-zinc-700/30 border-zinc-600/50 text-zinc-300',
      badgeText: '⭐ Lead',
      accentColor: 'border-zinc-500/60',
      innerBorder: 'border-zinc-700/20',
      glowColor: 'rgba(255, 255, 255, 0.05)',
      cardClass: 'bg-slate-900/60 border border-zinc-800/60 backdrop-blur-md shadow-2xl',
      chipClass: 'bg-zinc-700/15 text-zinc-300 border-zinc-700/20',
      competencyClass: 'bg-zinc-700/15 text-zinc-300 border-zinc-700/25',
      roleColor: isLight ? 'text-slate-800' : 'text-slate-300'
    };
  };

  const profDesign = getProfileDesign();
  const bgClass = theme === 'bot' ? 'bg-black/95 border-green-900' : (theme === 'light' ? 'bg-white/95 border-slate-200' : 'bg-slate-950/95 border-slate-800');
  const textClass = theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white');
  const subTextClass = theme === 'bot' ? 'text-green-700 font-mono' : (theme === 'light' ? 'text-slate-500' : 'text-slate-400');
  const backHoverClass = theme === 'bot' ? 'hover:text-green-300' : (theme === 'light' ? 'hover:text-[#8a6500]' : 'hover:text-[#D4AF37]');
  const cardClass = theme === 'bot' ? 'bg-black/80 border border-green-800 backdrop-blur-md font-mono' : profDesign.cardClass;

  return (
    <div className="min-h-screen pt-24 pb-12 px-6 relative z-10 animate-[fade-in_0.6s_ease-out]">
      <div className="max-w-5xl mx-auto">
        <button onClick={onBack} className={`mb-8 flex items-center gap-2 ${subTextClass} ${backHoverClass} transition-colors bg-transparent font-bold`}><ArrowLeft className="w-5 h-5" /> Back to Team</button>

        <div className={`rounded-3xl overflow-hidden border ${theme === 'bot' ? 'border-green-900 rounded-none' : 'border-slate-800'} ${bgClass} backdrop-blur-xl shadow-2xl`}>
          {/* Header Banner */}
          <div className={`h-56 w-full bg-gradient-to-r ${theme === 'bot' ? 'from-black to-black' : profDesign.headerGradient} relative overflow-hidden`}>
            {theme === 'bot' ? (
              <div className="absolute inset-0 bg-black/60 bg-[size:20px_20px] bg-[linear-gradient(to_right,#0f0_1px,transparent_1px),linear-gradient(to_bottom,#0f0_1px,transparent_1px)] opacity-20"></div>
            ) : (
              <>
                {/* Patterns/Ornaments matching card design */}
                <div className={`absolute top-4 left-4 w-5 h-5 border-t-2 border-l-2 ${profDesign.accentColor} pointer-events-none z-10`} />
                <div className={`absolute top-4 right-4 w-5 h-5 border-t-2 border-r-2 ${profDesign.accentColor} pointer-events-none z-10`} />
                <div className={`absolute bottom-4 left-4 w-5 h-5 border-b-2 border-l-2 ${profDesign.accentColor} pointer-events-none z-10`} />
                <div className={`absolute bottom-4 right-4 w-5 h-5 border-b-2 border-r-2 ${profDesign.accentColor} pointer-events-none z-10`} />
                <div className={`absolute inset-4 border-[1.5px] ${profDesign.innerBorder} rounded-2xl pointer-events-none`} />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.08)_0%,transparent_80%)] pointer-events-none opacity-55" />
              </>
            )}
            {(soluper.status === 'Past' || soluper.status === 'Alumni') && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <span className="text-4xl font-black uppercase tracking-widest text-white/20 -rotate-12 border-4 border-white/20 p-4">Past Soluper</span>
              </div>
            )}
          </div>

          <div className="px-8 pb-8">
            <div className="flex flex-col md:flex-row gap-8 -mt-20 md:-mt-24 relative z-10 items-center md:items-end text-center md:text-left">
              {/* Profile image with matching frame */}
              <div className={`w-36 h-36 overflow-hidden relative flex-shrink-0 flex items-center justify-center ${theme === 'bot'
                ? 'border-2 border-green-500 rounded-none grayscale'
                : `rounded-full border-[4px] ${profDesign.accentColor} shadow-[0_0_25px_rgba(255,255,255,0.15)] bg-slate-800`
                } ${soluper.status === 'Past' || soluper.status === 'Alumni' ? 'grayscale' : ''}`}>
                <img src={soluper.image} alt={soluper.name} className="w-full h-full object-cover" />
              </div>

              <div className="flex-1 pb-4 w-full">
                <div className="flex flex-col md:flex-row justify-between items-center md:items-end gap-6 w-full">
                  <div className="flex flex-col items-center md:items-start relative">
                    {/* Soft golden glow behind the profile name */}
                    {theme !== 'bot' && (
                      <div className="absolute -inset-x-8 top-10 h-16 bg-[#D4AF37]/5 blur-3xl rounded-full pointer-events-none" />
                    )}

                    {/* Badge */}
                    <div className={`inline-flex items-center gap-1 px-3 py-0.5 mb-3 rounded-full border text-[10px] font-bold uppercase tracking-wider ${theme === 'bot' ? 'border-green-800 text-green-500 font-mono rounded-none' : (theme === 'light' ? 'bg-[#8a6500]/10 border-[#8a6500]/30 text-[#8a6500]' : profDesign.badgeColor)}`}>
                      {profDesign.badgeText}
                    </div>

                    {/* Name */}
                    <h1 className={`text-3xl md:text-4xl font-black tracking-tight mt-1.5 transition-colors ${theme === 'bot'
                      ? 'text-green-400 font-mono'
                      : 'text-[#D4AF37] drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)]'
                      }`}>
                      {soluper.name}
                    </h1>

                    {/* Role */}
                    <p className={`text-md md:text-lg font-bold tracking-wider mt-2.5 transition-colors ${theme === 'bot'
                      ? 'text-green-700 font-mono'
                      : `${profDesign.roleColor} drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.35)]`
                      }`}>{soluper.role}</p>
                  </div>

                  {/* Buttons */}
                  <div className="flex flex-wrap gap-3 flex-shrink-0">
                    <button
                      type="button"
                      onClick={scrollToContact}
                      className={`px-5 py-2.5 rounded-full font-black text-xs uppercase tracking-wider transition-all duration-300 hover:scale-105 active:scale-95 flex items-center gap-2 shadow-md ${theme === 'bot'
                        ? 'bg-black border border-green-500 text-green-400 font-mono rounded-none'
                        : (theme === 'light'
                          ? 'bg-[#8a6500] hover:bg-[#705200] text-white border-[#8a6500] hover:shadow-[0_0_15px_rgba(138,101,0,0.4)]'
                          : 'bg-[#D4AF37] hover:bg-[#c59f2e] text-black border-[#D4AF37] hover:shadow-[0_0_15px_rgba(212,175,55,0.4)]')
                        }`}
                    >
                      <Mail className="w-4 h-4" />
                      Contact
                    </button>

                    <button
                      type="button"
                      onClick={() => setView(view === 'achievements' ? 'overview' : 'achievements')}
                      className={`px-5 py-2.5 rounded-full font-black text-xs uppercase tracking-wider transition-all duration-300 hover:scale-105 active:scale-95 flex items-center gap-2 border shadow-sm ${theme === 'bot'
                        ? 'bg-black border border-green-500 text-green-400 font-mono rounded-none'
                        : (view === 'achievements'
                          ? (theme === 'light' ? 'bg-[#8a6500] hover:bg-[#705200] text-white border-[#8a6500] hover:shadow-[0_0_15px_rgba(138,101,0,0.25)]' : 'bg-[#D4AF37] hover:bg-[#c59f2e] text-black border-[#D4AF37] hover:shadow-[0_0_15px_rgba(212,175,55,0.25)]')
                          : (theme === 'light' ? 'bg-transparent hover:bg-[#8a6500]/10 text-[#8a6500] border-[#8a6500]/50' : 'bg-transparent hover:bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/50'))
                        }`}
                    >
                      <Trophy className="w-4 h-4" />
                      {view === 'achievements'
                        ? 'Overview'
                        : `Achievements${achievementCount > 0 ? ` (${achievementCount})` : ''}`}
                    </button>

                    <button
                      type="button"
                      onClick={() => setView(view === 'blogs' ? 'overview' : 'blogs')}
                      className={`px-5 py-2.5 rounded-full font-black text-xs uppercase tracking-wider transition-all duration-300 hover:scale-105 active:scale-95 flex items-center gap-2 border shadow-sm ${theme === 'bot'
                        ? 'bg-black border border-green-500 text-green-400 font-mono rounded-none'
                        : (view === 'blogs'
                          ? (theme === 'light' ? 'bg-[#8a6500] hover:bg-[#705200] text-white border-[#8a6500] hover:shadow-[0_0_15px_rgba(138,101,0,0.25)]' : 'bg-[#D4AF37] hover:bg-[#c59f2e] text-black border-[#D4AF37] hover:shadow-[0_0_15px_rgba(212,175,55,0.25)]')
                          : (theme === 'light' ? 'bg-transparent hover:bg-[#8a6500]/10 text-[#8a6500] border-[#8a6500]/50' : 'bg-transparent hover:bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/50'))
                        }`}
                    >
                      <BookOpen className="w-4 h-4" />
                      {view === 'blogs'
                        ? 'Overview'
                        : `Blogs${blogCount > 0 ? ` (${blogCount})` : ''}`}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-12">
              {view === 'overview' ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 animate-[fade-in_0.5s_ease-out]">
                  {/* Left Column */}
                  <div className="space-y-6">
                    <div className={`p-6 rounded-2xl ${cardClass}`}>
                      <h3 className={`font-extrabold mb-4 flex items-center gap-2.5 ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-[#8a6500] tracking-wide text-lg' : 'text-[#D4AF37] tracking-wide text-lg')
                        }`}>
                        <Cpu className={`w-5 h-5 ${theme === 'light' ? 'text-[#8a6500]' : 'text-[#D4AF37]'}`} /> Skills
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {(soluper.skills || []).map((skill, i) => (
                          <span key={i} className={`text-xs px-2.5 py-1 rounded-md font-bold border ${theme === 'bot' ? 'border-green-800 bg-green-900/20 text-green-500 font-mono rounded-none' : (theme === 'light' ? 'bg-slate-100 text-slate-700 border-slate-200' : profDesign.chipClass)}`}>
                            {skill.name}
                            {typeof skill.level === 'number' && (
                              <span className="opacity-70 ml-1">· {skill.level}%</span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className={`p-6 rounded-2xl ${cardClass}`}>
                      <h3 className={`font-extrabold mb-4 flex items-center gap-2.5 ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-[#8a6500] tracking-wide text-lg' : 'text-[#D4AF37] tracking-wide text-lg')
                        }`}>
                        <Activity className={`w-5 h-5 ${theme === 'light' ? 'text-[#8a6500]' : 'text-[#D4AF37]'}`} /> Activity
                      </h3>
                      <div className="space-y-4 text-sm font-medium">
                        <div className="flex justify-between"><span className={theme === 'light' ? 'text-slate-500 font-bold' : subTextClass}>Commits</span><span className={textClass}>{soluper.commits}</span></div>
                        <div className="flex justify-between"><span className={theme === 'light' ? 'text-slate-500 font-bold' : subTextClass}>Projects</span><span className={textClass}>{soluper.projects}</span></div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: RICH ABOUT SECTION */}
                  <div className="md:col-span-2 space-y-6">
                    <div className={`p-6 rounded-2xl ${cardClass}`}>
                      <div className="flex justify-between items-start mb-4">
                        <h3 className={`font-extrabold flex items-center gap-2.5 ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-[#8a6500] tracking-wide text-lg' : 'text-[#D4AF37] tracking-wide text-lg')
                          }`}>
                          <User className={`w-5 h-5 ${theme === 'light' ? 'text-[#8a6500]' : 'text-[#D4AF37]'}`} /> About
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-2 ${soluper.status === 'Active'
                          ? (theme === 'bot' ? 'border-green-500 text-green-500' : (theme === 'light' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/30'))
                          : (theme === 'bot' ? 'border-gray-500 text-gray-500' : (theme === 'light' ? 'bg-gray-50 text-gray-700 border-gray-200' : 'bg-gray-100/10 text-gray-400 border-gray-500/20'))
                          }`}>
                          <div className={`w-2 h-2 rounded-full ${soluper.status === 'Active' ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                          {soluper.status}
                        </span>
                      </div>

                      <p className={`leading-relaxed text-[15.5px] md:text-[16.5px] mb-6 ${theme === 'bot' ? 'text-green-700 font-mono' : (theme === 'light' ? 'text-slate-700 font-medium' : 'text-slate-200/90 font-medium tracking-wide')
                        }`}>{soluper.bio}</p>

                      {/* Elegant divider line */}
                      {theme !== 'bot' && (
                        <div className={`w-full h-[1.5px] mb-6 ${theme === 'light' ? 'bg-slate-200' : 'bg-[#D4AF37]/10'}`} />
                      )}

                      {/* Info Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                        <div className={`p-4 rounded-xl border ${theme === 'bot' ? 'border-green-900 bg-green-900/10' : (theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/40 border-slate-700/40')}`}>
                          <div className={`text-xs uppercase tracking-wider mb-1 ${theme === 'bot' ? 'text-green-700 font-mono' : 'text-slate-400/95 font-bold'}`}>Location</div>
                          <div className={`font-semibold flex items-center gap-2 ${textClass}`}><MapPin className={`w-4 h-4 ${theme === 'light' ? 'text-[#8a6500]' : 'text-[#D4AF37]'}`} /> {soluper.location}</div>
                        </div>
                        <div className={`p-4 rounded-xl border ${theme === 'bot' ? 'border-green-900 bg-green-900/10' : (theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/40 border-slate-700/40')}`}>
                          <div className={`text-xs uppercase tracking-wider mb-1 ${theme === 'bot' ? 'text-green-700 font-mono' : 'text-slate-400/95 font-bold'}`}>Department</div>
                          <div className={`font-semibold flex items-center gap-2 ${textClass}`}><Briefcase className={`w-4 h-4 ${theme === 'light' ? 'text-[#8a6500]' : 'text-[#D4AF37]'}`} /> {soluper.category}</div>
                        </div>
                        <div className={`p-4 rounded-xl border ${theme === 'bot' ? 'border-green-900 bg-green-900/10' : (theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/40 border-slate-700/40')}`}>
                          <div className={`text-xs uppercase tracking-wider mb-1 ${theme === 'bot' ? 'text-green-700 font-mono' : 'text-slate-400/95 font-bold'}`}>Join Date</div>
                          <div className={`font-semibold flex items-center gap-2 ${textClass}`}><Calendar className={`w-4 h-4 ${theme === 'light' ? 'text-[#8a6500]' : 'text-[#D4AF37]'}`} /> {soluper.joined}</div>
                        </div>
                        <div className={`p-4 rounded-xl border ${theme === 'bot' ? 'border-green-900 bg-green-900/10' : (theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/40 border-slate-700/40')}`}>
                          <div className={`text-xs uppercase tracking-wider mb-1 ${theme === 'bot' ? 'text-green-700' : 'text-slate-400 font-bold'}`}>Status</div>
                          <div className={`font-semibold flex items-center gap-2 ${textClass}`}>
                            {soluper.status === 'Active' ? <UserCheck className="w-4 h-4 text-green-500" /> : <UserMinus className="w-4 h-4 text-gray-500" />}
                            {soluper.status === 'Active' ? 'Active Soluper' : 'Past Soluper'}
                          </div>
                        </div>
                      </div>

                      {/* Social Links / Options */}
                      <div className="mb-6">
                        <div className={`text-xs uppercase tracking-wider mb-2.5 ${theme === 'bot' ? 'text-green-700 font-mono' : 'text-slate-400/95 font-bold'}`}>Social Profiles</div>
                        <div className="flex flex-wrap gap-3">
                          {isValidExternalUrl(soluper.social?.linkedin) && (
                            <a
                              href={soluper.social.linkedin}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-2.5 transition-all duration-300 hover:scale-105 active:scale-95 ${theme === 'bot'
                                ? 'border-green-700 bg-green-900/20 text-green-400 hover:bg-green-900/40'
                                : (theme === 'light' ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800 hover:border-blue-400' : 'bg-slate-800/60 hover:bg-slate-700/80 border-slate-700 text-white hover:border-blue-400')
                                }`}
                            >
                              <Linkedin className="w-4 h-4 text-blue-500" />
                              <span>LinkedIn Profile</span>
                              <ExternalLink className="w-3.5 h-3.5 opacity-60 ml-1" />
                            </a>
                          )}

                          {isValidExternalUrl(soluper.social?.github) && (
                            <a
                              href={soluper.social.github}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-2.5 transition-all duration-300 hover:scale-105 active:scale-95 ${theme === 'bot'
                                ? 'border-green-700 bg-green-900/20 text-green-400 hover:bg-green-900/40'
                                : (theme === 'light' ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800 hover:border-amber-400' : 'bg-slate-800/60 hover:bg-slate-700/80 border-slate-700 text-white hover:border-amber-400')
                                }`}
                            >
                              <Github className={`w-4 h-4 ${theme === 'light' ? 'text-slate-900' : 'text-white'}`} />
                              <span>GitHub Profile</span>
                              <ExternalLink className="w-3.5 h-3.5 opacity-60 ml-1" />
                            </a>
                          )}

                          {isValidExternalUrl(soluper.social?.twitter) && (
                            <a
                              href={soluper.social.twitter}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-2.5 transition-all duration-300 hover:scale-105 active:scale-95 ${theme === 'bot'
                                ? 'border-green-700 bg-green-900/20 text-green-400 hover:bg-green-900/40'
                                : (theme === 'light' ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800 hover:border-sky-400' : 'bg-slate-800/60 hover:bg-slate-700/80 border-slate-700 text-white hover:border-sky-400')
                                }`}
                            >
                              <Twitter className="w-4 h-4 text-sky-400" />
                              <span>Twitter / X</span>
                              <ExternalLink className="w-3.5 h-3.5 opacity-60 ml-1" />
                            </a>
                          )}

                          {!isValidExternalUrl(soluper.social?.linkedin) &&
                            !isValidExternalUrl(soluper.social?.github) &&
                            !isValidExternalUrl(soluper.social?.twitter) && (
                              <span className={`text-xs italic ${subTextClass}`}>
                                Social profiles not linked yet.
                              </span>
                            )}
                        </div>
                      </div>

                      {/* Tags / "Superpowers" */}
                      {(() => {
                        const competencies = Array.isArray(soluper.coreCompetencies)
                          ? soluper.coreCompetencies
                          : ['System Architecture', 'Agile', 'Problem Solving', 'Team Leadership'];
                        if (competencies.length === 0) return null;
                        return (
                          <div>
                            <div className={`text-xs uppercase tracking-wider mb-3 ${theme === 'bot' ? 'text-green-700 font-mono' : 'text-slate-400/95 font-bold'}`}>Core Competencies</div>
                            <div className="flex flex-wrap gap-2">
                              {competencies.map((tag, i) => (
                                <span key={i} className={`px-3 py-1.5 rounded-lg text-sm font-bold border ${theme === 'bot' ? 'border-green-500 text-green-500 bg-transparent font-mono' : (theme === 'light' ? 'bg-amber-50 text-amber-800 border-amber-200' : profDesign.competencyClass)}`}>
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              ) : view === 'achievements' ? (
                <AchievementsGallery
                  soluper={soluper}
                  theme={theme}
                  textClass={textClass}
                  subTextClass={subTextClass}
                  profDesign={profDesign}
                  canEdit={canEditAchievements}
                  isAuthenticated={isAuthenticated}
                  onSaveAchievements={onSaveAchievements}
                  onSessionExpired={onSessionExpired}
                />
              ) : (
                <ProfileBlogsSection
                  soluper={soluper}
                  theme={theme}
                  canManage={canManageBlogs}
                  onRefreshProfile={onRefreshProfile}
                  onSessionExpired={onSessionExpired}
                  cardClass={cardClass}
                  textClass={textClass}
                  subTextClass={subTextClass}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
