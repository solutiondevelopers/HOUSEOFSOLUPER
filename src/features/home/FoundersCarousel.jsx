import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Quote } from 'lucide-react';
import { FOUNDERS_NOTES } from './data/homeData';
import { SOLUPERS_DATA } from '../team/data/solupersData';

export const FoundersCarousel = ({ theme }) => {
  const navigate = useNavigate();
  const activeNotes = useMemo(
    () =>
      FOUNDERS_NOTES.filter((note) =>
        SOLUPERS_DATA.some((m) => m.name === note.name && m.status === 'Active'),
      ),
    [],
  );
  const count = activeNotes.length;
  const stepAngle = count > 0 ? 360 / count : 360;

  const [windowWidth, setWindowWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1200,
  );
  const [rotationY, setRotationY] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isSnapping, setIsSnapping] = useState(false);

  const dragStartX = useRef(0);
  const rotStart = useRef(0);
  const didDrag = useRef(false);
  const animRef = useRef(null);
  const snapTimerRef = useRef(null);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    return () => {
      if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
    };
  }, []);

  const isMobile = windowWidth < 640;
  const isDesktop = windowWidth >= 1024;

  // Keep identical 3D ring proportions across all viewports; uniformly scale the stage on mobile
  const cardWidth = isDesktop ? 200 : 190;
  const cardHeight = isDesktop ? 168 : 160;
  const radius = isDesktop ? 225 : 210;
  const mobileScale = isMobile
    ? Math.min(1, Math.max(0.52, (windowWidth - 48) / 510))
    : 1;
  const stageHeight = isMobile ? Math.max(300, Math.round(560 * mobileScale)) : 560;

  const activeIndex = useMemo(() => {
    if (count === 0) return 0;
    const raw = Math.round(-rotationY / stepAngle);
    return ((raw % count) + count) % count;
  }, [rotationY, count, stepAngle]);

  // Continuous 3D ring rotation across Desktop, Tablet, and Mobile
  useEffect(() => {
    if (count <= 1 || isHovered || isDragging || isSnapping) return;

    let lastTime = performance.now();
    const tick = (now) => {
      const delta = (now - lastTime) / 1000;
      lastTime = now;
      setRotationY((prev) => prev - delta * 14);
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [count, isHovered, isDragging, isSnapping]);

  const snapToIndex = (targetIndex) => {
    if (count === 0) return;
    if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
    setIsSnapping(true);

    const targetBase = -targetIndex * stepAngle;
    const diff = ((((targetBase - rotationY) % 360) + 540) % 360) - 180;
    setRotationY((prev) => prev + diff);

    snapTimerRef.current = setTimeout(() => {
      setIsSnapping(false);
    }, 520);
  };

  const startDrag = (clientX) => {
    if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
    setIsSnapping(false);
    setIsDragging(true);
    didDrag.current = false;
    dragStartX.current = clientX;
    rotStart.current = rotationY;
  };

  const moveDrag = (clientX) => {
    if (!isDragging) return;
    const deltaX = clientX - dragStartX.current;
    if (Math.abs(deltaX) > 5) didDrag.current = true;
    setRotationY(rotStart.current + deltaX * 0.45);
  };

  const endDrag = () => {
    if (!isDragging) return;
    setIsDragging(false);
  };

  if (count === 0) return null;

  // Unified 3D rotating ring across Desktop, Tablet, and Mobile
  return (
    <div
      className="w-full min-w-0 max-w-xl mx-auto px-2 sm:px-4 relative z-20 flex flex-col"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setIsHovered(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') {
          setIsHovered(false);
          endDrag();
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') snapToIndex((activeIndex - 1 + count) % count);
        if (e.key === 'ArrowRight') snapToIndex((activeIndex + 1) % count);
      }}
      tabIndex={0}
      aria-label="Solupers Notes 3D Carousel"
    >
      {/* Clean Aligned Header */}
      <div className="mb-4 sm:mb-6 min-h-[28px] flex items-center justify-center lg:justify-start">
        <h3
          className={`text-xs sm:text-sm font-bold uppercase tracking-widest flex items-center gap-2 ${
            theme === 'bot'
              ? 'text-green-500 font-mono'
              : theme === 'light'
                ? 'text-slate-500'
                : 'text-slate-400'
          }`}
        >
          <Quote className="w-4 h-4" />
          <span>{theme === 'bot' ? 'SOLUPERS_LOGS' : "Solupers' Notes"}</span>
        </h3>
      </div>

      {/* Floating 3D Perspective Stage (uniformly scaled on mobile so the exact ring fits cleanly) */}
      <div
        className="w-full flex items-center justify-center overflow-visible cursor-grab active:cursor-grabbing select-none touch-pan-y relative"
        style={{ height: `${stageHeight}px` }}
        onMouseDown={(e) => startDrag(e.clientX)}
        onMouseMove={(e) => moveDrag(e.clientX)}
        onMouseUp={endDrag}
        onTouchStart={(e) => startDrag(e.touches[0].clientX)}
        onTouchMove={(e) => moveDrag(e.touches[0].clientX)}
        onTouchEnd={endDrag}
      >
        <div
          className="w-full flex items-center justify-center overflow-visible"
          style={
            isMobile
              ? { transform: `scale(${mobileScale})`, transformOrigin: 'center center' }
              : undefined
          }
        >
          <div className="w-full h-[560px] flex items-center justify-center perspective-1000 overflow-visible">
            <div
              className={`relative preserve-3d ${isSnapping ? 'transition-transform duration-500 ease-out' : ''}`}
              style={{
                width: `${cardWidth}px`,
                height: `${cardHeight}px`,
                transform: `rotateY(${rotationY}deg)`,
              }}
            >
              {/* Centered Sticker Emblem standing inside the 3D Ring */}
              <div
                className={`pointer-events-none select-none absolute top-1/2 left-1/2 flex items-center justify-center ${
                  isSnapping ? 'transition-transform duration-500 ease-out' : ''
                }`}
                style={{
                  width: `${isDesktop ? 503 : 456}px`,
                  height: `${isDesktop ? 586 : 538}px`,
                  transform: `translate(-50%, -50%) rotateY(${-rotationY}deg)`,
                }}
              >
                <img
                  src="/images/solupers-ring-sticker.png"
                  alt="Solupers Emblem"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.55)]"
                />
              </div>
          {activeNotes.map((note, index) => {
            const soluper = SOLUPERS_DATA.find((m) => m.name === note.name);
            const displayRole = soluper ? soluper.role : note.role;
            const angle = stepAngle * index;
            const isFront = index === activeIndex;

            return (
              <div
                key={note.name}
                onClick={() => {
                  if (didDrag.current) return;
                  if (!isFront) {
                    snapToIndex(index);
                  } else if (soluper) {
                    navigate(`/team/${soluper.id}`);
                  }
                }}
                className={`absolute inset-0 rounded-2xl p-4 border backdrop-blur-md backface-hidden flex flex-col justify-center text-left transition-colors duration-300 cursor-pointer ${
                  theme === 'bot'
                    ? 'bg-black/90 border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.2)] rounded-none'
                    : theme === 'light'
                      ? 'bg-white/95 border-slate-200 shadow-xl'
                      : 'bg-slate-900/95 border-slate-700 shadow-2xl'
                }`}
                style={{
                  transform: `rotateY(${angle}deg) translateZ(${radius}px)`,
                  width: `${cardWidth}px`,
                  height: `${cardHeight}px`,
                }}
              >
                <div className="flex items-center gap-3 mb-2 text-left">
                  <img
                    src={note.image}
                    alt={note.name}
                    draggable={false}
                    className={`w-9 h-9 rounded-full border-2 object-cover flex-shrink-0 ${
                      theme === 'bot' ? 'border-green-500 rounded-none' : 'border-amber-500'
                    }`}
                  />
                  <div className="min-w-0">
                    <h4
                      className={`text-xs font-bold truncate ${
                        theme === 'bot'
                          ? 'text-green-400 font-mono'
                          : theme === 'light'
                            ? 'text-slate-900'
                            : 'text-white'
                      }`}
                    >
                      {note.name}
                    </h4>
                    <span
                      className={`text-[9px] block truncate ${
                        theme === 'bot'
                          ? 'text-green-700 font-mono'
                          : theme === 'light'
                            ? 'text-slate-500'
                            : 'text-slate-400'
                      }`}
                    >
                      {displayRole}
                    </span>
                  </div>
                </div>
                <p
                  className={`text-[11px] leading-relaxed italic text-left line-clamp-4 ${
                    theme === 'bot'
                      ? 'text-green-600 font-mono'
                      : theme === 'light'
                        ? 'text-slate-600'
                        : 'text-slate-300'
                  }`}
                >
                  &ldquo;{note.quote}&rdquo;
                </p>
              </div>
            );
          })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
