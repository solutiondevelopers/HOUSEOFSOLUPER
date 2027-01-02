import React, { useRef, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Calendar,
  MapPin,
  Play,
  ExternalLink,
  ArrowLeft,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
} from 'lucide-react';

const toThumbUrl = (url) => {
  if (typeof url === 'string' && url.includes('drive.google.com/thumbnail')) {
    return url.replace(/sz=w\d+/i, 'sz=w200');
  }
  return url;
};

export const Lightbox = ({
  album,
  isOpen,
  onClose,
  canEdit = false,
  onAddPhoto,
  onSetCover,
  onDeletePhoto,
  uploading = false,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [prevAlbumId, setPrevAlbumId] = useState(album?.id);
  const addPhotoInputRef = useRef(null);

  if (album?.id !== prevAlbumId) {
    setPrevAlbumId(album?.id);
    setCurrentIndex(0);
  }

  if (!isOpen || !album) return null;

  const photoCount = (album.photos || []).length;
  const videoCount = (album.videos || []).length;

  const mediaItems = [
    ...(album.photos || []).map((url) => ({ type: 'image', url, thumbnail: toThumbUrl(url) })),
    ...(album.videos || []).map((vid) => ({
      type: 'video',
      url: vid.embedUrl,
      thumbnail: toThumbUrl(vid.thumbnail),
      title: vid.title,
    })),
  ];

  const safeIndex = mediaItems.length > 0 ? Math.min(currentIndex, mediaItems.length - 1) : 0;
  const currentItem = mediaItems[safeIndex];

  const maxVisibleThumbs = 14;
  let thumbStart = 0;
  let thumbEnd = mediaItems.length;
  if (mediaItems.length > maxVisibleThumbs) {
    thumbStart = Math.max(0, Math.min(currentIndex - Math.floor(maxVisibleThumbs / 2), mediaItems.length - maxVisibleThumbs));
    thumbEnd = thumbStart + maxVisibleThumbs;
  }
  const visibleThumbs = mediaItems.slice(thumbStart, thumbEnd);

  const handleNext = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % mediaItems.length);
  };

  const handlePrev = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md animate-[fade-in_0.2s_ease-out]">
      {/* Back button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Go back to previous page"
        className="absolute top-6 left-6 text-white/85 hover:text-white transition-all bg-white/10 hover:bg-white/20 px-4 py-2.5 rounded-full z-10 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider border border-white/15"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </button>

      {/* Close button */}
      <button onClick={onClose} className="absolute top-6 right-6 text-white/70 hover:text-white transition-all bg-white/10 hover:bg-white/20 p-3 rounded-full z-10">
        <X className="w-6 h-6" />
      </button>

      {/* Main Media Slider */}
      <div className="relative max-w-5xl w-full px-6 flex flex-col items-center">
        <div className="relative aspect-[16/10] w-full max-h-[70vh] flex items-center justify-center overflow-hidden rounded-2xl bg-black/60 shadow-2xl border border-white/10">
          {currentItem.type === 'video' ? (
            <iframe
              key={currentItem.url}
              src={currentItem.url}
              title={currentItem.title || `${album.title} - Video`}
              className="w-full h-full border-0"
              allow="autoplay; fullscreen"
              allowFullScreen
            />
          ) : (
            <img
              src={currentItem.url}
              alt={`${album.title} - ${currentIndex + 1}`}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-full object-contain animate-[scale-up_0.3s_ease-out]"
            />
          )}

          {/* Prev/Next buttons */}
          {mediaItems.length > 1 && (
            <>
              <button
                onClick={handlePrev}
                className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/75 hover:scale-105 active:scale-95 text-white p-3 rounded-full transition-all border border-white/10 hover:border-white/25 z-10"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                onClick={handleNext}
                className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/75 hover:scale-105 active:scale-95 text-white p-3 rounded-full transition-all border border-white/10 hover:border-white/25 z-10"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          {/* Badge & Title overlay at bottom for photos */}
          {currentItem.type === 'image' && (
            <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-6 pt-16 text-left pointer-events-none">
              <span className="px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30 mb-2 inline-block">
                {album.badge}
              </span>
              <h3 className="text-xl font-bold text-white">{album.title}</h3>
              {(album.date || album.location) && (
                <p className="text-xs text-slate-300 mt-1.5 flex items-center gap-2">
                  {album.date && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-amber-500" /> {album.date}
                    </span>
                  )}
                  {album.date && album.location && <span>&bull;</span>}
                  {album.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-amber-500" /> {album.location}
                    </span>
                  )}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Thumbnail strip */}
        {mediaItems.length > 1 && (
          <div className="flex gap-2.5 mt-6 overflow-x-auto max-w-full py-2 no-scrollbar justify-center">
            {visibleThumbs.map((item, offset) => {
              const i = thumbStart + offset;
              return (
                <button
                  key={i}
                  onClick={() => setCurrentIndex(i)}
                  className={`w-16 h-12 rounded-lg overflow-hidden border-2 transition-all relative flex-shrink-0 ${currentIndex === i ? 'border-amber-500 scale-105 shadow-lg shadow-amber-500/10' : 'border-white/10 hover:border-white/40 opacity-60 hover:opacity-90'
                    }`}
                >
                  <img
                    src={item.thumbnail}
                    alt=""
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {item.type === 'video' && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/40">
                      <Play className="w-4 h-4 text-white fill-white" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Info Counter & Quick Jump */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-sm font-semibold font-mono text-slate-400 mt-4">
          <span>
            {currentItem.type === 'video' ? 'Video' : 'Photo'} {currentIndex + 1} of {mediaItems.length}
          </span>
          {videoCount > 0 && photoCount > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentIndex(0)}
                className={`px-2.5 py-0.5 rounded-full text-xs border transition-colors ${currentItem.type === 'image' ? 'border-amber-500 text-amber-400 bg-amber-500/10' : 'border-white/15 text-slate-300 hover:border-white/40'}`}
              >
                Photos ({photoCount})
              </button>
              <button
                onClick={() => setCurrentIndex(photoCount)}
                className={`px-2.5 py-0.5 rounded-full text-xs border transition-colors ${currentItem.type === 'video' ? 'border-amber-500 text-amber-400 bg-amber-500/10' : 'border-white/15 text-slate-300 hover:border-white/40'}`}
              >
                Videos ({videoCount})
              </button>
            </div>
          )}
          {album.driveFolderUrl && (
            <a
              href={album.driveFolderUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 transition-colors"
            >
              Open Drive Folder <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Admin / Superadmin Photo Controls */}
        {canEdit && (
          <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
            <input
              ref={addPhotoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label={`Add photo to ${album.title}`}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file || !onAddPhoto) return;
                const newLength = await onAddPhoto(album, file);
                if (typeof newLength === 'number' && newLength > 0) {
                  setCurrentIndex(newLength - 1);
                }
              }}
              className="sr-only"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => addPhotoInputRef.current?.click()}
              className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-600 hover:bg-amber-500 text-white inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
              <span>{uploading ? 'Uploading...' : 'Add Photo'}</span>
            </button>

            {currentItem?.type === 'image' && (
              <>
                <button
                  type="button"
                  disabled={uploading || album.cover === currentItem.url}
                  onClick={() => onSetCover && onSetCover(album, currentItem.url)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border border-amber-500/50 text-amber-400 hover:bg-amber-500/15 inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Star className="w-3.5 h-3.5" />
                  <span>{album.cover === currentItem.url ? 'Current Cover' : 'Set as Cover'}</span>
                </button>
                {photoCount > 1 && (
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={async () => {
                      if (!onDeletePhoto) return;
                      await onDeletePhoto(album, safeIndex);
                      setCurrentIndex((prev) => Math.max(0, prev - 1));
                    }}
                    className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border border-red-500/50 text-red-400 hover:bg-red-500/15 inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Photo</span>
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
