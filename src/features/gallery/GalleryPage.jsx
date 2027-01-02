import React, { useRef, useState } from 'react';
import {
  Trophy,
  Images,
  Award,
  Medal,
  Sparkles,
  ClipboardList,
  Building2,
  Users,
  GraduationCap,
  Trees,
  Calendar,
  MapPin,
  Eye,
  ImagePlus,
  Loader2,
  Plus,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
} from 'lucide-react';
import { saveAdminSiteSection } from '../../api/cms';
import { uploadAchievementPhoto } from '../../api/team';
import { useAuth } from '../../context/authState';
import { useSiteContent } from '../../context/siteContentState';
import { SectionTitle } from '../../shared/components/SectionTitle';
import { prepareAchievementPhoto } from '../../shared/utils/imageUpload';
import { GALLERY_DATA } from './data/galleryData';
import { Cube3DGallery } from './Cube3DGallery';
import { Lightbox } from './Lightbox';
import { StatsModal } from './StatsModal';

const EMPTY_ALBUM_DRAFT = {
  title: '',
  desc: '',
  date: '',
  location: '',
  badge: '',
  cover: '',
};

export const GalleryPage = ({ theme }) => {
  const { user, refreshSession } = useAuth();
  const cms = useSiteContent();
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';

  const [activeTab, setActiveTab] = useState('achievements');
  const [selectedAlbumId, setSelectedAlbumId] = useState(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [busyKey, setBusyKey] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAlbumId, setEditingAlbumId] = useState(null);
  const [albumDraft, setAlbumDraft] = useState(EMPTY_ALBUM_DRAFT);

  const coverInputsRef = useRef({});
  const modalCoverInputRef = useRef(null);

  const achievements = cms?.siteContent?.clubAchievements?.items || GALLERY_DATA.achievements;
  const surveys = cms?.siteContent?.clubSurveys?.items || GALLERY_DATA.surveys;
  const data = activeTab === 'achievements' ? achievements : surveys;
  const sectionKey = activeTab === 'achievements' ? 'clubAchievements' : 'clubSurveys';
  const itemLabel = activeTab === 'achievements' ? 'Achievement' : 'Survey';
  const itemLabelLower = itemLabel.toLowerCase();
  const featuredAlbum = achievements[0] || null;
  const selectedAlbum =
    data.find((item) => item.id === selectedAlbumId) ||
    achievements.find((item) => item.id === selectedAlbumId) ||
    null;

  const formatSaveError = (err, fallback) => {
    const msg = err?.message || '';
    if (/Unknown section/i.test(msg)) {
      return 'Saving club gallery photos requires the latest backend to be deployed on Render (from main).';
    }
    return msg || fallback;
  };

  const persistSection = async (targetSectionKey, nextItems, summary) => {
    await saveAdminSiteSection(targetSectionKey, {
      data: { items: nextItems },
      summary,
    });
    if (cms?.refreshSiteContent) {
      await cms.refreshSiteContent();
    }
  };

  const uploadPhotoFile = async (file) => {
    const prepared = await prepareAchievementPhoto(file);
    try {
      const res = await uploadAchievementPhoto(prepared.blob, file.name || 'club-photo.jpg');
      const url = res?.media?.url;
      if (!url) throw new Error('Upload succeeded without returning an image URL.');
      return url;
    } finally {
      if (prepared.previewUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(prepared.previewUrl);
      }
    }
  };

  const handleReplaceCover = async (album, file, targetSectionKey = sectionKey) => {
    if (!file || !isAdmin) return;
    setBusyKey(`cover-${album.id}`);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const url = await uploadPhotoFile(file);
      const list = targetSectionKey === 'clubAchievements' ? achievements : surveys;
      const nextItems = list.map((item) => {
        if (item.id !== album.id) return item;
        const photos = Array.isArray(item.photos) ? [...item.photos] : [];
        const nextPhotos = photos.includes(url) ? photos : [url, ...photos];
        return { ...item, cover: url, photos: nextPhotos };
      });
      await persistSection(
        targetSectionKey,
        nextItems,
        `Updated cover photo for "${album.title}"`,
      );
      setStatusMsg(`Updated cover photo for "${album.title}".`);
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(formatSaveError(err, 'Failed to update album cover photo.'));
    } finally {
      setBusyKey('');
    }
  };

  const handleAddAlbumPhoto = async (album, file) => {
    if (!file || !isAdmin) return null;
    const targetSectionKey = achievements.some((a) => a.id === album.id)
      ? 'clubAchievements'
      : 'clubSurveys';
    const list = targetSectionKey === 'clubAchievements' ? achievements : surveys;
    setBusyKey(`lightbox-${album.id}`);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const url = await uploadPhotoFile(file);
      let newLength = 0;
      const nextItems = list.map((item) => {
        if (item.id !== album.id) return item;
        const nextPhotos = [...(item.photos || []), url];
        newLength = nextPhotos.length;
        return { ...item, photos: nextPhotos };
      });
      await persistSection(targetSectionKey, nextItems, `Added photo to "${album.title}"`);
      setStatusMsg(`Added photo to "${album.title}".`);
      return newLength;
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return null;
      }
      setErrorMsg(formatSaveError(err, 'Failed to add photo to album.'));
      return null;
    } finally {
      setBusyKey('');
    }
  };

  const handleSetAlbumCover = async (album, photoUrl) => {
    if (!photoUrl || !isAdmin) return;
    const targetSectionKey = achievements.some((a) => a.id === album.id)
      ? 'clubAchievements'
      : 'clubSurveys';
    const list = targetSectionKey === 'clubAchievements' ? achievements : surveys;
    setBusyKey(`lightbox-${album.id}`);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const nextItems = list.map((item) =>
        item.id === album.id ? { ...item, cover: photoUrl } : item,
      );
      await persistSection(targetSectionKey, nextItems, `Changed cover for "${album.title}"`);
      setStatusMsg(`Cover updated for "${album.title}".`);
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(formatSaveError(err, 'Failed to set cover photo.'));
    } finally {
      setBusyKey('');
    }
  };

  const handleDeleteAlbumPhoto = async (album, photoIndex) => {
    if (!isAdmin) return;
    const targetSectionKey = achievements.some((a) => a.id === album.id)
      ? 'clubAchievements'
      : 'clubSurveys';
    const list = targetSectionKey === 'clubAchievements' ? achievements : surveys;
    setBusyKey(`lightbox-${album.id}`);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const nextItems = list.map((item) => {
        if (item.id !== album.id) return item;
        const photos = (item.photos || []).filter((_, idx) => idx !== photoIndex);
        if (photos.length === 0) return item;
        const removedUrl = item.photos[photoIndex];
        return {
          ...item,
          photos,
          cover: item.cover === removedUrl ? photos[0] : item.cover,
        };
      });
      await persistSection(targetSectionKey, nextItems, `Removed photo from "${album.title}"`);
      setStatusMsg(`Removed photo from "${album.title}".`);
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(formatSaveError(err, 'Failed to delete photo.'));
    } finally {
      setBusyKey('');
    }
  };

  const handleModalCoverSelect = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusyKey('modal-cover');
    setErrorMsg('');
    try {
      const url = await uploadPhotoFile(file);
      setAlbumDraft((prev) => ({ ...prev, cover: url }));
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(formatSaveError(err, 'Failed to upload cover photo.'));
    } finally {
      setBusyKey('');
    }
  };

  const openAddModal = () => {
    setErrorMsg('');
    setStatusMsg('');
    setEditingAlbumId(null);
    setAlbumDraft(EMPTY_ALBUM_DRAFT);
    setShowAddModal(true);
  };

  const openEditModal = (item) => {
    setErrorMsg('');
    setStatusMsg('');
    setEditingAlbumId(item.id);
    setAlbumDraft({
      title: item.title || '',
      desc: item.desc || '',
      date: item.date || '',
      location: item.location || '',
      badge: item.badge || '',
      cover: item.cover || '',
    });
    setShowAddModal(true);
  };

  const closeModal = () => {
    setShowAddModal(false);
    setEditingAlbumId(null);
    setAlbumDraft(EMPTY_ALBUM_DRAFT);
  };

  const handleSaveAlbum = async (event) => {
    event.preventDefault();
    const title = albumDraft.title.trim();
    const cover = albumDraft.cover.trim();
    if (!title || !cover) {
      setErrorMsg(`Please enter a ${itemLabelLower} title and upload a cover photo.`);
      return;
    }
    setBusyKey('save-album');
    setErrorMsg('');
    setStatusMsg('');
    try {
      if (editingAlbumId !== null) {
        const nextItems = data.map((item) => {
          if (item.id !== editingAlbumId) return item;
          const existingPhotos = Array.isArray(item.photos) ? item.photos : [];
          const nextPhotos =
            existingPhotos.includes(cover)
              ? existingPhotos
              : [cover, ...existingPhotos];
          return {
            ...item,
            title,
            desc: albumDraft.desc.trim(),
            date: albumDraft.date.trim(),
            location: albumDraft.location.trim(),
            badge:
              albumDraft.badge.trim() ||
              item.badge ||
              (activeTab === 'achievements' ? 'Club Achievement' : 'Club Survey'),
            cover,
            photos: nextPhotos.length > 0 ? nextPhotos : [cover],
          };
        });
        await persistSection(
          sectionKey,
          nextItems,
          `Updated ${itemLabelLower} "${title}"`,
        );
        closeModal();
        setStatusMsg(`Updated "${title}".`);
      } else {
        const newId = `${activeTab}-${Date.now()}`;
        const newAlbum = {
          id: newId,
          title,
          desc: albumDraft.desc.trim(),
          date: albumDraft.date.trim(),
          location: albumDraft.location.trim(),
          badge:
            albumDraft.badge.trim() ||
            (activeTab === 'achievements' ? 'Club Achievement' : 'Club Survey'),
          badgeType: activeTab === 'achievements' ? 'winner' : 'survey',
          cover,
          photos: [cover],
          sizeClass: 'md:col-span-1 lg:col-span-2',
          icon: activeTab === 'achievements' ? 'trophy' : 'clipboard',
        };
        await persistSection(
          sectionKey,
          [newAlbum, ...data],
          `Added ${itemLabelLower} "${newAlbum.title}"`,
        );
        closeModal();
        setStatusMsg(`Added "${newAlbum.title}".`);
      }
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(
        formatSaveError(
          err,
          editingAlbumId !== null
            ? `Failed to update ${itemLabelLower}.`
            : `Failed to add ${itemLabelLower}.`,
        ),
      );
    } finally {
      setBusyKey('');
    }
  };

  const handleRemoveAlbum = async (item) => {
    if (!isAdmin) return;
    setBusyKey(`remove-${item.id}`);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const nextItems = data.filter((entry) => entry.id !== item.id);
      await persistSection(
        sectionKey,
        nextItems,
        `Removed ${itemLabelLower} "${item.title}"`,
      );
      if (selectedAlbumId === item.id) {
        setIsLightboxOpen(false);
        setSelectedAlbumId(null);
      }
      setStatusMsg(`Removed "${item.title}".`);
    } catch (err) {
      if (err?.status === 401 && refreshSession) {
        await refreshSession(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(formatSaveError(err, `Failed to remove ${itemLabelLower}.`));
    } finally {
      setBusyKey('');
    }
  };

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

        {/* Admin / Superadmin Toolbar */}
        {isAdmin && (
          <div className="mb-6 space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={openAddModal}
                className="px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-600 hover:bg-amber-500 text-white inline-flex items-center gap-1.5 shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {activeTab === 'achievements'
                    ? 'Add Club Achievement Photo'
                    : 'Add Survey'}
                </span>
              </button>
            </div>
            {errorMsg && (
              <div role="alert" className="max-w-2xl mx-auto p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-xs text-center">
                {errorMsg}
              </div>
            )}
            {statusMsg && (
              <div role="status" className="max-w-2xl mx-auto p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-xs flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{statusMsg}</span>
              </div>
            )}
          </div>
        )}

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
                  setSelectedAlbumId(item.id);
                  setIsLightboxOpen(true);
                }}
                className={`group relative overflow-hidden rounded-[24px] ${cardClass} ${item.sizeClass} hover:-translate-y-2 transition-all duration-300 cursor-pointer shadow-lg hover:shadow-2xl`}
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
                  {item.badgeType === 'winner' ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-black uppercase tracking-wider bg-[#910000]/95 text-white border border-[#ebc0c0]/50 shadow-md backdrop-blur-sm">
                      <Trophy className="w-3 h-3 text-white flex-shrink-0" />
                      {item.badge}
                    </span>
                  ) : item.badgeType === 'finalist' ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-black uppercase tracking-wider bg-black/80 text-white border border-[#886237]/90 shadow-md backdrop-blur-sm">
                      <Award className="w-3 h-3 text-[#d9b382] flex-shrink-0" />
                      {item.badge}
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-black/60 text-amber-400 border border-amber-500/25">
                      {item.badge}
                    </span>
                  )}
                </div>

                {/* Photo count indicator & Admin Actions */}
                <div className="absolute top-4 right-4 z-20 flex flex-wrap justify-end items-center gap-1.5 max-w-[70%]">
                  {isAdmin && (
                    <>
                      <input
                        ref={(el) => {
                          coverInputsRef.current[item.id] = el;
                        }}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        aria-label={`Change cover photo for ${item.title}`}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          handleReplaceCover(item, file, sectionKey);
                        }}
                        className="sr-only"
                      />
                      <button
                        type="button"
                        disabled={busyKey === `cover-${item.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          coverInputsRef.current[item.id]?.click();
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-600 hover:bg-amber-500 text-white shadow-md disabled:opacity-50"
                      >
                        {busyKey === `cover-${item.id}` ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <ImagePlus className="w-3 h-3" />
                        )}
                        <span>{busyKey === `cover-${item.id}` ? 'Saving...' : 'Change Photo'}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${itemLabelLower} ${item.title}`}
                        disabled={busyKey === `remove-${item.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(item);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider bg-slate-900/90 hover:bg-slate-800 text-white border border-white/20 shadow-md disabled:opacity-50"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${itemLabelLower} ${item.title}`}
                        disabled={busyKey === `remove-${item.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveAlbum(item);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider bg-red-600/90 hover:bg-red-500 text-white shadow-md disabled:opacity-50"
                      >
                        {busyKey === `remove-${item.id}` ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Trash2 className="w-3 h-3" />
                        )}
                        <span>Remove</span>
                      </button>
                    </>
                  )}
                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-black/60 text-slate-300 border border-white/10">
                    <Images className="w-3 h-3 text-amber-500" />
                    {item.photos.length} {item.photos.length === 1 ? 'Photo' : 'Photos'}{item.videos?.length ? ` • ${item.videos.length} ${item.videos.length === 1 ? 'Video' : 'Videos'}` : ''}
                  </div>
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

                  {(item.date || item.location) && (
                    <div className="flex items-center gap-3 text-[10.5px] font-bold text-slate-400">
                      {item.date && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-amber-500/80" /> {item.date}
                        </span>
                      )}
                      {item.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-amber-500/80" /> {item.location}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Featured Hero Section */}
        {featuredAlbum && (
        <div className="mb-16 animate-[fade-in_0.6s_ease-out]">
          <div className={`relative overflow-hidden rounded-[24px] border transition-all duration-300 ${theme === 'bot'
            ? 'bg-black/90 border-green-900'
            : (theme === 'light' ? 'bg-white border-slate-200 shadow-xl' : 'bg-slate-900/90 border-slate-800')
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

                <p className={`text-sm leading-relaxed mb-6 ${theme === 'bot' ? 'text-green-700 font-mono' : (theme === 'light' ? 'text-slate-600' : 'text-slate-400')
                  }`}>
                  {featuredAlbum.desc}
                </p>

                <div className={`flex flex-col sm:flex-row sm:items-center gap-4 mb-8 text-xs font-semibold ${theme === 'bot' ? 'text-green-700' : (theme === 'light' ? 'text-slate-500' : 'text-slate-400')
                  }`}>
                  {featuredAlbum.date && (
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-amber-500" /> {featuredAlbum.date}
                    </div>
                  )}
                  {featuredAlbum.location && (
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-amber-500" /> {featuredAlbum.location}
                    </div>
                  )}
                  <div className="flex items-center gap-1.5">
                    <Images className="w-4 h-4 text-amber-500" /> {featuredAlbum.photos.length} Photos
                  </div>
                </div>

                <button
                  onClick={() => {
                    setSelectedAlbumId(featuredAlbum.id);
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
        )}

      </div>

      {/* Lightbox Album Modal */}
      <Lightbox
        album={selectedAlbum}
        isOpen={isLightboxOpen}
        onClose={() => {
          setIsLightboxOpen(false);
          setSelectedAlbumId(null);
        }}
        canEdit={isAdmin}
        uploading={Boolean(selectedAlbum && busyKey === `lightbox-${selectedAlbum.id}`)}
        onAddPhoto={handleAddAlbumPhoto}
        onSetCover={handleSetAlbumCover}
        onDeletePhoto={handleDeleteAlbumPhoto}
      />

      {/* Admin / Superadmin Add or Edit Club Achievement / Survey Modal */}
      {isAdmin && showAddModal && (
        <div
          onClick={closeModal}
          className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveAlbum}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-950 text-white p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {editingAlbumId !== null
                  ? `Edit ${itemLabel}`
                  : activeTab === 'achievements'
                    ? 'Add Club Achievement Photo'
                    : 'Add Survey'}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label={`Close ${editingAlbumId !== null ? 'edit' : 'add'} ${itemLabelLower} dialog`}
                className="p-1.5 rounded-full text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div role="alert" className="p-2.5 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-xs">
                {errorMsg}
              </div>
            )}

            <input
              type="text"
              required
              maxLength={160}
              aria-label={`${itemLabel} title`}
              placeholder="Title"
              value={albumDraft.title}
              onChange={(e) => setAlbumDraft((prev) => ({ ...prev, title: e.target.value }))}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-700 bg-slate-900 text-white focus:outline-none focus:border-amber-500"
            />
            <textarea
              rows={2}
              maxLength={600}
              aria-label={`${itemLabel} description`}
              placeholder="Description"
              value={albumDraft.desc}
              onChange={(e) => setAlbumDraft((prev) => ({ ...prev, desc: e.target.value }))}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-700 bg-slate-900 text-white focus:outline-none focus:border-amber-500"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                maxLength={60}
                aria-label={`${itemLabel} date`}
                placeholder="Date (e.g. 2026)"
                value={albumDraft.date}
                onChange={(e) => setAlbumDraft((prev) => ({ ...prev, date: e.target.value }))}
                className="px-3 py-2 text-xs rounded-xl border border-slate-700 bg-slate-900 text-white focus:outline-none focus:border-amber-500"
              />
              <input
                type="text"
                maxLength={140}
                aria-label={`${itemLabel} location`}
                placeholder="Location"
                value={albumDraft.location}
                onChange={(e) => setAlbumDraft((prev) => ({ ...prev, location: e.target.value }))}
                className="px-3 py-2 text-xs rounded-xl border border-slate-700 bg-slate-900 text-white focus:outline-none focus:border-amber-500"
              />
              <input
                type="text"
                maxLength={80}
                aria-label={`${itemLabel} badge`}
                placeholder={activeTab === 'achievements' ? 'Badge (e.g. Winner)' : 'Badge (e.g. Field Survey)'}
                value={albumDraft.badge}
                onChange={(e) => setAlbumDraft((prev) => ({ ...prev, badge: e.target.value }))}
                className="px-3 py-2 text-xs rounded-xl border border-slate-700 bg-slate-900 text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-2">
              <input
                ref={modalCoverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label={`Upload ${itemLabelLower} cover photo`}
                onChange={handleModalCoverSelect}
                className="sr-only"
              />
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={busyKey === 'modal-cover'}
                  onClick={() => modalCoverInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold uppercase bg-amber-600 hover:bg-amber-500 text-white inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {busyKey === 'modal-cover' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImagePlus className="w-4 h-4" />
                  )}
                  <span>{albumDraft.cover ? 'Change Cover Photo' : 'Choose Cover Photo'}</span>
                </button>
                {albumDraft.cover && (
                  <img
                    src={albumDraft.cover}
                    alt={`${itemLabel} cover preview`}
                    className="w-16 h-10 object-cover rounded-lg border border-slate-700"
                  />
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase border border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyKey === 'save-album' || busyKey === 'modal-cover'}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase bg-amber-600 hover:bg-amber-500 text-white disabled:opacity-50"
              >
                {busyKey === 'save-album'
                  ? 'Saving...'
                  : editingAlbumId !== null
                    ? `Update ${itemLabel}`
                    : `Save ${itemLabel}`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stats Summary Modal Dashboard */}
      <StatsModal
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        theme={theme}
      />
    </section>
  );
};
