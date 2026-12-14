import React, { useState } from 'react';
import { Trophy, Images, Award, Medal, Sparkles, ClipboardList, Building2, Users, GraduationCap, Trees, Calendar, MapPin, Eye } from 'lucide-react';
import { SectionTitle } from '../../shared/components/SectionTitle';
import { GALLERY_DATA } from './data/galleryData';
import { Cube3DGallery } from './Cube3DGallery';
import { Lightbox } from './Lightbox';
import { StatsModal } from './StatsModal';

export const GalleryPage = ({ theme }) => {
  const [activeTab, setActiveTab] = useState('achievements');
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);

  const data = GALLERY_DATA[activeTab];
  const featuredAlbum = GALLERY_DATA.achievements[0]; // SIH Winners

  const cardClass = theme === 'bot' ? 'bg-black/80 border border-green-900 hover:border-green-500' : (theme === 'light' ? 'bg-white border border-slate-200 hover:border-amber-300' : 'bg-slate-900/80 border border-slate-800 hover:border-amber-500');

  return (
    <section className="px-6 pb-24 min-h-screen pt-24 bg-transparent relative z-10">
      <div className="max-w-7xl mx-auto">
        <SectionTitle theme={theme} title="Digital Museum" subtitle="Documenting our memories, collaborations, and celebrations." />

        {/* 3D Interactive Achievement Cube */}
        <div className="animate-[fade-in_0.7s_ease-out]">
          <Cube3DGallery theme={theme} onClick={() => setIsStatsOpen(true)} />
        </div>

        {/* Segmented Control / Tabs */}
        <div className="flex justify-center mb-12">
          <div className={`p-1.5 rounded-full flex gap-1 border backdrop-blur-md ${theme === 'bot'
            ? 'bg-black border-green-900'
            : (theme === 'light' ? 'bg-slate-100/80 border-slate-200' : 'bg-slate-900/80 border-slate-800')
            }`}>
            <button
              onClick={() => setActiveTab('achievements')}
              className={`px-6 py-2.5 rounded-full font-bold text-xs uppercase tracking-wider transition-all duration-300 flex items-center gap-2 ${activeTab === 'achievements'
                ? (theme === 'bot' ? 'bg-green-950/40 text-green-500 border border-green-500' : 'bg-amber-600 text-white shadow-md')
                : (theme === 'bot' ? 'text-green-700' : 'text-slate-500 hover:text-slate-400')
                }`}
            >
              <Trophy className="w-4 h-4" /> Achievements & Celebrations
            </button>
            <button
              onClick={() => setActiveTab('surveys')}
              className={`px-6 py-2.5 rounded-full font-bold text-xs uppercase tracking-wider transition-all duration-300 flex items-center gap-2 ${activeTab === 'surveys'
                ? (theme === 'bot' ? 'bg-green-950/40 text-green-500 border border-green-500' : 'bg-amber-600 text-white shadow-md')
                : (theme === 'bot' ? 'text-green-700' : 'text-slate-500 hover:text-slate-400')
                }`}
            >
              <Images className="w-4 h-4" /> Surveys
            </button>
          </div>
        </div>

        {/* Masonry Mosaic Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 auto-rows-[250px] md:auto-rows-[280px] mb-16 animate-[fade-in_0.5s_ease-out]">
          {data.map((item) => {
            let IconElement = Award;
            if (item.icon === 'trophy') IconElement = Trophy;
            else if (item.icon === 'medal') IconElement = Medal;
            else if (item.icon === 'award') IconElement = Award;
            else if (item.icon === 'cheers') IconElement = Sparkles;
            else if (item.icon === 'clipboard') IconElement = ClipboardList;
            else if (item.icon === 'building') IconElement = Building2;
            else if (item.icon === 'users') IconElement = Users;
            else if (item.icon === 'book') IconElement = GraduationCap;
            else if (item.icon === 'tree') IconElement = Trees;

            return (
              <div
                key={item.id}
                onClick={() => {
                  setSelectedAlbum(item);
                  setIsLightboxOpen(true);
                }}
                className={`group relative overflow-hidden rounded-[24px] ${cardClass} ${item.sizeClass} hover:-translate-y-2 transition-all duration-350 cursor-pointer shadow-lg hover:shadow-2xl`}
              >
                {/* Image cover with zoom */}
                <div className="absolute inset-0 bg-slate-900 z-0">
                  <img
                    src={item.cover}
                    alt={item.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-500"
                  />
                  {/* Gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent z-10" />
                </div>

                {/* Top badge */}
                <div className="absolute top-4 left-4 z-20">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-black/60 text-amber-400 border border-amber-500/25`}>
                    {item.badge}
                  </span>
                </div>

                {/* Photo count indicator */}
                <div className="absolute top-4 right-4 z-20 flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-black/60 text-slate-300 border border-white/10">
                  <Images className="w-3 h-3 text-amber-500" />
                  {item.photos.length} Photos{item.videos?.length ? ` • ${item.videos.length} Videos` : ''}
                </div>

                {/* Content overlay */}
                <div className="absolute inset-x-0 bottom-0 p-6 z-20 flex flex-col justify-end">
                  <h3 className="text-lg sm:text-xl font-black text-white flex items-center gap-2 mb-1.5 tracking-tight group-hover:text-amber-300 transition-colors">
                    <IconElement className="w-5 h-5 text-amber-500 flex-shrink-0" />
                    {item.title}
                  </h3>

                  <p className="text-xs text-slate-300 line-clamp-2 mb-2 font-medium leading-relaxed">
                    {item.desc}
                  </p>

                  <div className="flex items-center gap-3 text-[10.5px] font-bold text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-amber-500/80" /> {item.date}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-amber-500/80" /> {item.location}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Featured Hero Section */}
        <div className="mb-16 animate-[fade-in_0.6s_ease-out]">
          <div className={`relative overflow-hidden rounded-[24px] border transition-all duration-350 ${theme === 'bot'
            ? 'bg-black/90 border-green-900'
            : (theme === 'light' ? 'bg-white border-slate-200 shadow-xl' : 'bg-slate-900/90 border-slate-850')
            }`}>
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Image banner */}
              <div className="lg:col-span-7 h-64 sm:h-96 relative overflow-hidden bg-slate-950">
                <img
                  src={featuredAlbum.cover}
                  alt={featuredAlbum.title}
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent lg:hidden" />
              </div>

              {/* Content text */}
              <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-center">
                <div className="mb-4">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${theme === 'bot'
                    ? 'bg-green-950/40 text-green-400 border border-green-800 font-mono'
                    : (theme === 'light' ? 'bg-amber-100 text-amber-800 border-amber-200' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20')
                    }`}>
                    <Trophy className="w-3.5 h-3.5 text-amber-500" /> Featured Memory
                  </span>
                </div>

                <h2 className={`text-2xl sm:text-3xl font-black tracking-tight mb-3 transition-colors ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')
                  }`}>
                  {featuredAlbum.title}
                </h2>

                <p className={`text-sm leading-relaxed mb-6 ${theme === 'bot' ? 'text-green-700 font-mono' : (theme === 'light' ? 'text-slate-650' : 'text-slate-400')
                  }`}>
                  {featuredAlbum.desc}
                </p>

                <div className={`flex flex-col sm:flex-row sm:items-center gap-4 mb-8 text-xs font-semibold ${theme === 'bot' ? 'text-green-700' : (theme === 'light' ? 'text-slate-500' : 'text-slate-400')
                  }`}>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-amber-500" /> {featuredAlbum.date}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-amber-500" /> {featuredAlbum.location}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Images className="w-4 h-4 text-amber-500" /> {featuredAlbum.photos.length} Photos
                  </div>
                </div>

                <button
                  onClick={() => {
                    setSelectedAlbum(featuredAlbum);
                    setIsLightboxOpen(true);
                  }}
                  className={`inline-flex items-center justify-center gap-2 self-start px-6 py-3 rounded-full font-black text-xs uppercase tracking-wider transition-all duration-300 hover:scale-105 active:scale-95 ${theme === 'bot'
                    ? 'bg-black border border-green-500 text-green-400 font-mono rounded-none'
                    : (theme === 'light'
                      ? 'bg-[#8a6500] hover:bg-[#705200] text-white hover:shadow-[0_0_15px_rgba(138,101,0,0.3)]'
                      : 'bg-[#D4AF37] hover:bg-[#c59f2e] text-black hover:shadow-[0_0_15px_rgba(212,175,55,0.35)]')
                    }`}
                >
                  <Eye className="w-4 h-4" /> View Full Album
                </button>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Lightbox Album Modal */}
      <Lightbox
        album={selectedAlbum}
        isOpen={isLightboxOpen}
        onClose={() => {
          setIsLightboxOpen(false);
          setSelectedAlbum(null);
        }}
      />

      {/* Stats Summary Modal Dashboard */}
      <StatsModal
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        theme={theme}
      />
    </section>
  );
};
