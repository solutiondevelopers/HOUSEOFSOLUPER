import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Expand,
  ImagePlus,
  Loader2,
  LogIn,
  Pencil,
  Save,
  Trophy,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { uploadAchievementPhoto } from '../../api/team';
import { prepareAchievementPhoto } from '../../shared/utils/imageUpload';
import { isRenderableImageUrl, resolveAchievementImageUrl } from '../../shared/utils/navigation';
import AchievementListEditor from './AchievementListEditor';

function normalizeAchievements(list) {
  return Array.isArray(list)
    ? list.map((item) => ({
        title: typeof item?.title === 'string' ? item.title : '',
        desc: typeof item?.desc === 'string' ? item.desc : '',
        image: typeof item?.image === 'string' ? item.image : '',
      }))
    : [];
}

export const AchievementsGallery = ({
  soluper,
  theme,
  textClass,
  subTextClass,
  profDesign,
  canEdit = false,
  isAuthenticated = false,
  onSaveAchievements,
  onSessionExpired,
}) => {
  const achievements = normalizeAchievements(soluper.personalAchievements);

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(() => achievements);
  const [saving, setSaving] = useState(false);
  const [uploadingAchievementPhoto, setUploadingAchievementPhoto] = useState(false);
  const [quickUploadingIndex, setQuickUploadingIndex] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [lightboxItem, setLightboxItem] = useState(null);

  const quickFileRefs = useRef({});

  useEffect(() => {
    if (!lightboxItem) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setLightboxItem(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxItem]);

  const openEditor = ({ addBlankRow = false } = {}) => {
    setErrorMsg('');
    setStatusMsg('');
    const current = normalizeAchievements(soluper.personalAchievements);
    setDraft(addBlankRow ? [...current, { title: '', desc: '', image: '' }] : current);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setErrorMsg('');
    setDraft(normalizeAchievements(soluper.personalAchievements));
  };

  const handleSaveEditor = async (event) => {
    event.preventDefault();
    if (!onSaveAchievements) return;

    const cleaned = draft.map((item) => ({
      title: item.title.trim(),
      desc: item.desc.trim(),
      image: resolveAchievementImageUrl(item.image),
    }));

    const incompleteIdx = cleaned.findIndex((item) => !item.title || !item.desc);
    if (incompleteIdx !== -1) {
      setErrorMsg(`Please fill in both title and description for Achievement #${incompleteIdx + 1}.`);
      return;
    }

    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      await onSaveAchievements(cleaned);
      setIsEditing(false);
      setStatusMsg('Achievement photos and details saved to this profile.');
    } catch (err) {
      if (err?.status === 401 && onSessionExpired) {
        await onSessionExpired(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(err?.message || 'Failed to save achievements.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPhotoUpload = async (index, event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !onSaveAchievements) return;

    setQuickUploadingIndex(index);
    setErrorMsg('');
    setStatusMsg('');
    let previewToRevoke = '';

    try {
      const prepared = await prepareAchievementPhoto(file);
      previewToRevoke = prepared.previewUrl;
      const uploaded = await uploadAchievementPhoto(prepared.blob, file.name || 'achievement.jpg');
      const uploadedUrl = uploaded?.media?.url;
      if (!uploadedUrl) {
        throw new Error('Upload succeeded without returning an image URL.');
      }

      const nextList = normalizeAchievements(soluper.personalAchievements).map((item, idx) =>
        idx === index ? { ...item, image: uploadedUrl } : item,
      );
      await onSaveAchievements(nextList);
      setStatusMsg(`Photo added to "${nextList[index]?.title || `Achievement #${index + 1}`}".`);
    } catch (err) {
      if (err?.status === 401 && onSessionExpired) {
        await onSessionExpired(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setErrorMsg(err?.message || 'Failed to upload achievement photo.');
    } finally {
      if (previewToRevoke && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(previewToRevoke);
      }
      setQuickUploadingIndex(null);
    }
  };

  const primaryBtnClass =
    theme === 'bot'
      ? 'bg-green-500 hover:bg-green-400 text-black border border-green-500 rounded-none font-mono'
      : theme === 'light'
        ? 'bg-[#8a6500] hover:bg-[#705200] text-white border border-[#8a6500] rounded-xl'
        : 'bg-[#D4AF37] hover:bg-[#c59f2e] text-black border border-[#D4AF37] rounded-xl';

  const secondaryBtnClass =
    theme === 'bot'
      ? 'border border-green-700 text-green-400 hover:bg-green-950/30 rounded-none font-mono'
      : theme === 'light'
        ? 'border border-slate-300 text-slate-700 hover:border-[#8a6500] hover:text-[#8a6500] rounded-xl'
        : 'border border-[#D4AF37]/40 text-[#D4AF37] hover:bg-[#D4AF37]/10 rounded-xl';

  const panelClass =
    theme === 'bot'
      ? 'border-green-900 bg-black/90 rounded-none'
      : theme === 'light'
        ? 'border-slate-200 bg-slate-50 rounded-2xl'
        : 'border-slate-800 bg-slate-900/80 rounded-2xl';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Editor Toolbar for Linked Member / Admin / Superadmin, or Sign-In prompt when logged out */}
      {canEdit ? (
        <div className={`p-4 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${panelClass}`}>
          <div>
            <h3 className={`text-sm font-bold flex items-center gap-2 ${textClass}`}>
              <Trophy className={`w-4 h-4 ${theme === 'bot' ? 'text-green-400' : 'text-[#D4AF37]'}`} />
              <span>Achievements &amp; Photos</span>
            </h3>
            <p className={`text-xs mt-0.5 ${subTextClass}`}>
              Upload photos, certificates, or event highlights for {soluper.name}.
            </p>
          </div>

          {!isEditing && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openEditor({ addBlankRow: true })}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-all ${primaryBtnClass}`}
              >
                <ImagePlus className="w-4 h-4" />
                <span>Add Achievement Photo</span>
              </button>
              {achievements.length > 0 && (
                <button
                  type="button"
                  onClick={() => openEditor({ addBlankRow: false })}
                  className={`px-3.5 py-2 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-all ${secondaryBtnClass}`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Manage</span>
                </button>
              )}
            </div>
          )}
        </div>
      ) : !isAuthenticated ? (
        <div className={`p-4 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${panelClass}`}>
          <p className={`text-xs ${subTextClass}`}>
            Sign in as this member or an Admin to upload achievement photos and certificates.
          </p>
          <Link
            to="/login"
            className={`px-3.5 py-2 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-all whitespace-nowrap ${secondaryBtnClass}`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In to Add Photos</span>
          </Link>
        </div>
      ) : null}

      {errorMsg && (
        <div
          role="alert"
          className={`p-3 border text-xs ${
            theme === 'bot'
              ? 'border-red-700 bg-red-950/40 text-red-400 font-mono'
              : 'border-red-500/30 bg-red-500/10 text-red-400 rounded-xl'
          }`}
        >
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          className={`p-3 border text-xs flex items-center gap-2 ${
            theme === 'bot'
              ? 'border-green-700 bg-green-950/30 text-green-400 font-mono'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 rounded-xl'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Inline Editor Mode */}
      {canEdit && isEditing ? (
        <form onSubmit={handleSaveEditor} className={`p-5 border space-y-5 ${panelClass}`}>
          <AchievementListEditor
            achievements={draft}
            onChange={setDraft}
            onUploadingChange={setUploadingAchievementPhoto}
            theme={theme}
            onSessionExpired={onSessionExpired}
            idPrefix="profile-ach"
            heading={`Edit Achievements for ${soluper.name}`}
            disabled={saving}
          />

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-700/30">
            <button
              type="button"
              disabled={saving || uploadingAchievementPhoto}
              onClick={handleCancelEdit}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 ${secondaryBtnClass}`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingAchievementPhoto}
              className={`px-5 py-2 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-all disabled:opacity-50 ${primaryBtnClass}`}
            >
              {saving || uploadingAchievementPhoto ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>
                {uploadingAchievementPhoto
                  ? 'Uploading Photo...'
                  : saving
                    ? 'Saving...'
                    : 'Save Achievements'}
              </span>
            </button>
          </div>
        </form>
      ) : achievements.length === 0 ? (
        <div
          className={`p-12 text-center rounded-2xl border border-dashed space-y-4 ${
            theme === 'bot' ? 'border-green-800 text-green-700 rounded-none' : 'border-slate-700 text-slate-500'
          }`}
        >
          <Trophy className="w-12 h-12 mx-auto opacity-50" />
          <p>No specific achievements listed yet for this Soluper.</p>
          {canEdit && (
            <button
              type="button"
              onClick={() => openEditor({ addBlankRow: true })}
              className={`px-5 py-2.5 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-all ${primaryBtnClass}`}
            >
              <ImagePlus className="w-4 h-4" />
              <span>Add First Achievement Photo</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {achievements.map((ach, idx) => {
            const hasImage = isRenderableImageUrl(ach.image);
            const isUploadingThis = quickUploadingIndex === idx;

            return (
              <div
                key={idx}
                className={`group relative overflow-hidden rounded-2xl border transition-all hover:-translate-y-1 ${
                  theme === 'bot'
                    ? 'border-green-900 rounded-none'
                    : theme === 'light'
                      ? 'border-slate-200 shadow-sm'
                      : profDesign.accentBorder
                }`}
              >
                <div
                  className={`aspect-video w-full overflow-hidden flex items-center justify-center relative ${
                    theme === 'bot'
                      ? 'bg-green-950/20'
                      : theme === 'light'
                        ? 'bg-slate-100'
                        : 'bg-slate-800'
                  }`}
                >
                  {hasImage ? (
                    <button
                      type="button"
                      onClick={() => setLightboxItem(ach)}
                      aria-label={`View full photo for ${ach.title}`}
                      className="w-full h-full block relative cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      <img
                        src={ach.image}
                        alt={ach.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm">
                        <Expand className="w-4 h-4" />
                      </span>
                    </button>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 p-6 text-center">
                      <Trophy
                        className={`w-10 h-10 ${
                          theme === 'bot'
                            ? 'text-green-500/70'
                            : theme === 'light'
                              ? 'text-amber-600/70'
                              : 'text-[#D4AF37]/70'
                        }`}
                      />
                      <span className={`text-xs uppercase tracking-widest font-bold ${subTextClass}`}>
                        Achievement Highlight
                      </span>
                    </div>
                  )}

                  {isUploadingThis && (
                    <div className="absolute inset-0 bg-black/65 flex items-center justify-center gap-2 text-white text-xs font-bold">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Uploading photo...</span>
                    </div>
                  )}
                </div>

                <div
                  className={`p-6 flex flex-col gap-3 ${
                    theme === 'bot' ? 'bg-black' : theme === 'light' ? 'bg-white' : 'bg-slate-900'
                  }`}
                >
                  <div>
                    <h4 className={`text-lg font-bold mb-1.5 ${textClass}`}>{ach.title}</h4>
                    <p className={`text-sm ${subTextClass}`}>{ach.desc}</p>
                  </div>

                  {canEdit && (
                    <div className="pt-2 border-t border-slate-700/20 flex items-center gap-2">
                      <input
                        ref={(el) => {
                          quickFileRefs.current[idx] = el;
                        }}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        aria-label={`Upload image for ${ach.title}`}
                        onChange={(e) => handleQuickPhotoUpload(idx, e)}
                        className="sr-only"
                      />
                      <button
                        type="button"
                        disabled={isUploadingThis}
                        onClick={() => quickFileRefs.current[idx]?.click()}
                        className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-all disabled:opacity-50 ${secondaryBtnClass}`}
                      >
                        {isUploadingThis ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ImagePlus className="w-3.5 h-3.5" />
                        )}
                        <span>{hasImage ? 'Change Photo' : 'Add Photo'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full-size Photo Lightbox Modal */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="Close photo preview"
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/70 text-white hover:bg-black transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="bg-black flex items-center justify-center max-h-[75vh] overflow-hidden">
              <img
                src={lightboxItem.image}
                alt={lightboxItem.title}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
            <div className="p-5 space-y-1">
              <h4 className="text-lg font-bold text-white">{lightboxItem.title}</h4>
              <p className="text-sm text-slate-300">{lightboxItem.desc}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
