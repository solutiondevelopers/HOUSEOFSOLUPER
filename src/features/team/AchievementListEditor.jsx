import React, { useId, useRef, useState } from 'react';
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { uploadAchievementPhoto } from '../../api/team';
import { prepareAchievementPhoto } from '../../shared/utils/imageUpload';
import { isRenderableImageUrl } from '../../shared/utils/navigation';

export const MAX_ACHIEVEMENTS = 20;

export default function AchievementListEditor({
  achievements = [],
  onChange,
  onUploadingChange,
  theme = 'dark',
  onSessionExpired,
  idPrefix = 'ach',
  heading = 'Personal Achievements & Photos',
  emptyText = 'No personal achievements added yet. Click "Add Achievement" to add one with a photo.',
  disabled = false,
}) {
  const autoId = useId();
  const baseId = `${idPrefix}-${autoId}`;
  const [uploadingIndex, setUploadingIndex] = useState(null);
  const [uploadedIndexes, setUploadedIndexes] = useState({});
  const [uploadErrors, setUploadErrors] = useState({});
  const fileInputRefs = useRef({});

  const inputClass =
    theme === 'bot'
      ? 'border-green-800 bg-black text-green-400 rounded-none focus:border-green-500 font-mono'
      : theme === 'light'
        ? 'border-slate-200 bg-white text-slate-900 rounded-xl focus:border-amber-500'
        : 'border-slate-700 bg-slate-950 text-white rounded-xl focus:border-amber-500';

  const innerBoxClass =
    theme === 'bot'
      ? 'border-green-900 bg-green-950/15 rounded-none'
      : theme === 'light'
        ? 'border-slate-200 bg-slate-50 rounded-xl'
        : 'border-slate-800 bg-slate-950/50 rounded-xl';

  const mutedText =
    theme === 'bot' ? 'text-green-700 font-mono' : theme === 'light' ? 'text-slate-500' : 'text-slate-400';

  const addBtnClass =
    theme === 'bot'
      ? 'border-green-600 text-green-400 hover:bg-green-950/40 rounded-none font-mono'
      : 'border-amber-500/40 text-amber-500 hover:bg-amber-500/10 rounded-lg';

  const uploadBtnClass =
    theme === 'bot'
      ? 'bg-green-600 hover:bg-green-500 text-black rounded-none font-mono'
      : 'bg-amber-600 hover:bg-amber-500 text-white rounded-lg';

  const clearIndexError = (index) => {
    setUploadErrors((prev) => {
      if (!prev[index]) return prev;
      const next = { ...prev };
      delete next[index];
      return next;
    });
  };

  const addAchievementRow = () => {
    if (achievements.length >= MAX_ACHIEVEMENTS) return;
    onChange([...achievements, { title: '', desc: '', image: '' }]);
  };

  const updateAchievementRow = (index, field, value) => {
    onChange(
      achievements.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item,
      ),
    );
    if (field === 'image') {
      clearIndexError(index);
    }
  };

  const removeAchievementRow = (index) => {
    onChange(achievements.filter((_, idx) => idx !== index));
    setUploadErrors((prev) => {
      const next = {};
      Object.entries(prev).forEach(([key, msg]) => {
        const k = Number(key);
        if (k < index) next[k] = msg;
        if (k > index) next[k - 1] = msg;
      });
      return next;
    });
  };

  const handlePhotoFileChange = async (index, event) => {
    const file = event.target.files?.[0];
    // Reset input so re-selecting the same file triggers onChange cleanly
    event.target.value = '';
    if (!file) return;

    clearIndexError(index);
    setUploadingIndex(index);
    if (onUploadingChange) onUploadingChange(true);
    let previewToRevoke = '';

    try {
      const prepared = await prepareAchievementPhoto(file);
      previewToRevoke = prepared.previewUrl;
      const uploaded = await uploadAchievementPhoto(prepared.blob, file.name || 'achievement.jpg');
      const uploadedUrl = uploaded?.media?.url;
      if (!uploadedUrl) {
        throw new Error('Upload succeeded without returning an image URL.');
      }
      updateAchievementRow(index, 'image', uploadedUrl);
      setUploadedIndexes((prev) => ({ ...prev, [index]: true }));
    } catch (err) {
      if (err?.status === 401 && onSessionExpired) {
        await onSessionExpired(err.code === 'ADMIN_IDLE_TIMEOUT' ? err.message : undefined);
        return;
      }
      setUploadErrors((prev) => ({
        ...prev,
        [index]: err?.message || 'Unable to upload achievement photo.',
      }));
    } finally {
      if (previewToRevoke && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(previewToRevoke);
      }
      setUploadingIndex(null);
      if (onUploadingChange) onUploadingChange(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className={`text-xs uppercase tracking-wider font-bold ${mutedText}`}>
            {heading}
          </span>
          <span className={`ml-2 text-[11px] ${mutedText}`}>
            ({achievements.length}/{MAX_ACHIEVEMENTS})
          </span>
        </div>

        <button
          type="button"
          onClick={addAchievementRow}
          disabled={disabled || achievements.length >= MAX_ACHIEVEMENTS}
          className={`px-3 py-1.5 text-[11px] font-bold uppercase border inline-flex items-center gap-1.5 transition-all disabled:opacity-50 ${addBtnClass}`}
        >
          <Plus className="w-3.5 h-3.5" />
          Add Achievement
        </button>
      </div>

      {achievements.length === 0 ? (
        <p className={`text-xs ${mutedText}`}>{emptyText}</p>
      ) : (
        <div className="space-y-3">
          {achievements.map((ach, idx) => {
            const hasImage = isRenderableImageUrl(ach.image);
            const isUploading = uploadingIndex === idx;
            const fileInputId = `${baseId}-file-${idx}`;

            return (
              <div key={idx} className={`p-4 border space-y-3 ${innerBoxClass}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <Trophy className={`w-3.5 h-3.5 ${theme === 'bot' ? 'text-green-400' : 'text-amber-500'}`} />
                    <span>Achievement #{idx + 1}</span>
                  </div>
                  <button
                    type="button"
                    disabled={disabled || isUploading}
                    onClick={() => removeAchievementRow(idx)}
                    aria-label={`Remove achievement ${idx + 1}`}
                    className="px-2 py-1 text-[11px] font-bold uppercase border border-red-500/30 text-red-400 rounded-lg hover:bg-red-500/10 inline-flex items-center gap-1 disabled:opacity-50"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-[180px_1fr] gap-4 items-start">
                  {/* Photo Upload & Preview */}
                  <div className="space-y-2">
                    <div
                      className={`aspect-video w-full overflow-hidden border flex items-center justify-center relative ${
                        theme === 'bot'
                          ? 'border-green-900 bg-green-950/20 rounded-none'
                          : theme === 'light'
                            ? 'border-slate-200 bg-slate-100 rounded-lg'
                            : 'border-slate-700 bg-slate-900 rounded-lg'
                      }`}
                    >
                      {hasImage ? (
                        <img
                          src={ach.image}
                          alt={ach.title || `Achievement ${idx + 1} thumbnail`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-1 p-2 text-center">
                          <Trophy className={`w-6 h-6 opacity-50 ${theme === 'bot' ? 'text-green-500' : 'text-amber-500'}`} />
                          <span className={`text-[10px] uppercase tracking-wider font-bold ${mutedText}`}>
                            No photo yet
                          </span>
                        </div>
                      )}

                      {isUploading && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center gap-1.5 text-white text-[11px] font-bold">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Uploading...</span>
                        </div>
                      )}
                    </div>

                    <input
                      ref={(el) => {
                        fileInputRefs.current[idx] = el;
                      }}
                      id={fileInputId}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      aria-label={`Upload photo for achievement ${idx + 1}`}
                      onChange={(e) => handlePhotoFileChange(idx, e)}
                      className="sr-only"
                    />

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={disabled || isUploading}
                        onClick={() => fileInputRefs.current[idx]?.click()}
                        className={`flex-1 px-2.5 py-1.5 text-[11px] font-bold uppercase inline-flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 ${uploadBtnClass}`}
                      >
                        {isUploading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ImagePlus className="w-3.5 h-3.5" />
                        )}
                        <span>{hasImage ? 'Change Photo' : 'Choose Photo'}</span>
                      </button>

                      {hasImage && (
                        <button
                          type="button"
                          disabled={disabled || isUploading}
                          aria-label={`Remove photo for achievement ${idx + 1}`}
                          title="Remove photo"
                          onClick={() => {
                            updateAchievementRow(idx, 'image', '');
                            setUploadedIndexes((prev) => {
                              const next = { ...prev };
                              delete next[idx];
                              return next;
                            });
                          }}
                          className="p-1.5 border border-red-500/30 text-red-400 rounded-lg hover:bg-red-500/10 disabled:opacity-50"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {uploadedIndexes[idx] && hasImage && !uploadErrors[idx] && (
                      <p className="text-[11px] text-emerald-500 flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>Photo uploaded</span>
                      </p>
                    )}

                    {uploadErrors[idx] && (
                      <p role="alert" className="text-[11px] text-red-400">
                        {uploadErrors[idx]}
                      </p>
                    )}
                  </div>

                  {/* Achievement Metadata */}
                  <div className="space-y-2">
                    <input
                      type="text"
                      required
                      disabled={disabled}
                      maxLength={120}
                      aria-label={`Achievement title ${idx + 1}`}
                      placeholder="Achievement title (e.g. SIH 2026 Winner)"
                      value={ach.title}
                      onChange={(e) => updateAchievementRow(idx, 'title', e.target.value)}
                      className={`w-full px-3 py-1.5 text-xs border focus:outline-none ${inputClass}`}
                    />
                    <textarea
                      required
                      disabled={disabled}
                      rows={2}
                      maxLength={500}
                      aria-label={`Achievement description ${idx + 1}`}
                      placeholder="Brief description of this achievement or milestone..."
                      value={ach.desc}
                      onChange={(e) => updateAchievementRow(idx, 'desc', e.target.value)}
                      className={`w-full px-3 py-1.5 text-xs border focus:outline-none ${inputClass}`}
                    />
                    <input
                      type="text"
                      disabled={disabled}
                      maxLength={500}
                      aria-label={`Achievement image ${idx + 1}`}
                      placeholder="Or paste image URL (http/https, /images/..., or uploaded path)"
                      value={ach.image}
                      onChange={(e) => updateAchievementRow(idx, 'image', e.target.value)}
                      className={`w-full px-3 py-1.5 text-[11px] border focus:outline-none ${inputClass}`}
                    />
                    <p className={`text-[10px] ${mutedText}`}>
                      Upload JPEG, PNG, or WebP (auto-resized up to 1200px · max 1 MB).
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
