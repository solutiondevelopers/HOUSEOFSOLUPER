import React, { useState } from 'react';
import { X, ChevronLeft, ChevronRight, Calendar, MapPin } from 'lucide-react';

export const Lightbox = ({ album, isOpen, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [prevAlbum, setPrevAlbum] = useState(album);

  if (album !== prevAlbum) {
    setPrevAlbum(album);
    setCurrentIndex(0);
  }

  if (!isOpen || !album) return null;

  const handleNext = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % album.photos.length);
  };

  const handlePrev = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + album.photos.length) % album.photos.length);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md animate-[fade-in_0.2s_ease-out]">
      {/* Close button */}
      <button onClick={onClose} className="absolute top-6 right-6 text-white/70 hover:text-white transition-all bg-white/10 hover:bg-white/20 p-3 rounded-full z-10">
        <X className="w-6 h-6" />
      </button>

      {/* Main Image Slider */}
      <div className="relative max-w-5xl w-full px-6 flex flex-col items-center">
        <div className="relative aspect-[16/10] w-full max-h-[70vh] flex items-center justify-center overflow-hidden rounded-2xl bg-black/60 shadow-2xl border border-white/10">
          <img
            src={album.photos[currentIndex]}
            alt={`${album.title} - ${currentIndex + 1}`}
            className="max-w-full max-h-full object-contain animate-[scale-up_0.3s_ease-out]"
          />

          {/* Prev/Next buttons */}
          {album.photos.length > 1 && (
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

          {/* Badge & Title overlay at bottom */}
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-6 pt-16 text-left">
            <span className="px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30 mb-2 inline-block">
              {album.badge}
            </span>
            <h3 className="text-xl font-bold text-white">{album.title}</h3>
            <p className="text-xs text-slate-300 mt-1.5 flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-amber-500" /> {album.date} &bull; <MapPin className="w-3.5 h-3.5 text-amber-500" /> {album.location}
            </p>
          </div>
        </div>

        {/* Thumbnail strip */}
        {album.photos.length > 1 && (
          <div className="flex gap-2.5 mt-6 overflow-x-auto max-w-full py-2 no-scrollbar justify-center">
            {album.photos.map((photo, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                className={`w-16 h-12 rounded-lg overflow-hidden border-2 transition-all relative flex-shrink-0 ${currentIndex === i ? 'border-amber-500 scale-105 shadow-lg shadow-amber-500/10' : 'border-white/10 hover:border-white/40 opacity-60 hover:opacity-90'
                  }`}
              >
                <img src={photo} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {/* Info Counter */}
        <p className="text-sm font-semibold font-mono text-slate-400 mt-4">
          Photo {currentIndex + 1} of {album.photos.length}
        </p>
      </div>
    </div>
  );
};
