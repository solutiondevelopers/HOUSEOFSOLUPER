import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Trophy, Target, GraduationCap, Users, Sparkles, Medal, RotateCw, ChevronRight, MapPin, Calendar } from 'lucide-react';

export const Cube3DGallery = ({ theme, onClick }) => {
  const [rotation, setRotation] = useState({ x: -15, y: 25 });
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isSmallScreen = windowWidth < 640;
  const tzValue = isSmallScreen ? '105px' : '135px';

  const dragStart = useRef({ x: 0, y: 0 });
  const rotStart = useRef({ x: -15, y: 25 });
  const animationId = useRef(null);

  // 6 Cube faces representing achievements & photo highlights with rich HUD details
  const cubeFaces = [
    {
      id: "front",
      label: "Front",
      badge: "National Triumph",
      title: "Smart India Hackathon Winners",
      desc: "Team 'ByteBusters' secured 1st Prize in the Smart Education track out of 10,000+ national teams. Built an AI-driven educational platform with real-time student analytics, voice summarization, and interactive learning loops.",
      date: "Dec 2025",
      icon: Trophy,
      stat: "1st Place (National)",
      location: "New Delhi, India",
      team: "Team 'ByteBusters' (4 Solupers)",
      tags: ["React", "Python", "Gemini AI", "IoT Sensors", "Tailwind"],
      metrics: [
        { label: "Competitors", value: "10,000+ Teams" },
        { label: "Grand Prize", value: "₹1,000,000" },
        { label: "Sprint Duration", value: "36 Hours" }
      ],
      img: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=800&auto=format&fit=crop",
      faceTransform: "rotateY(0deg) translateZ(150px)"
    },
    {
      id: "right",
      label: "Right",
      badge: "Innovation",
      title: "Project Alpha Ecosystem",
      desc: "Designed and launched DevForge CLI & Cloud Orchestration suite, empowering student developers with instant environment provisioning, containerized sandboxes, and automated deployment pipelines.",
      date: "Oct 2025",
      icon: Target,
      stat: "10k+ Installs",
      location: "Cloud Infrastructure",
      team: "DevForge Core Ops",
      tags: ["Docker", "Cloud Run", "Go", "TypeScript", "CLI Tooling"],
      metrics: [
        { label: "Active Installs", value: "10,000+" },
        { label: "System Uptime", value: "99.9%" },
        { label: "GitHub Stars", value: "150+" }
      ],
      img: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=800&auto=format&fit=crop",
      faceTransform: "rotateY(90deg) translateZ(150px)"
    },
    {
      id: "back",
      label: "Back",
      badge: "Workshops",
      title: "System Design & Cloud Masterclass",
      desc: "Conducted a hands-on intensive 3-day workshop training 300+ Solupers on distributed system architecture, database sharding, high-throughput microservices caching, and fault tolerant infrastructure.",
      date: "Nov 2025",
      icon: GraduationCap,
      stat: "300+ Students",
      location: "Auditorium Hall B",
      team: "Solution Developers Mentors",
      tags: ["System Design", "Redis", "PostgreSQL", "Kafka", "Microservices"],
      metrics: [
        { label: "Attendees", value: "300+ Solupers" },
        { label: "Satisfaction", value: "4.9 / 5.0" },
        { label: "Projects Built", value: "12 Live Apps" }
      ],
      img: "https://images.unsplash.com/photo-1531482615713-2afd69097998?q=80&w=800&auto=format&fit=crop",
      faceTransform: "rotateY(180deg) translateZ(150px)"
    },
    {
      id: "left",
      label: "Left",
      badge: "Outreach",
      title: "Campus Technical Infrastructure Audits",
      desc: "Inspected and audited institutional IT infrastructure across 15+ engineering campuses, providing detailed security vulnerability assessments, hardware reports, and cloud upgrade blueprints.",
      date: "Jan 2026",
      icon: Users,
      stat: "15+ Campuses",
      location: "Statewide Campuses",
      team: "Soluper Audit Squad",
      tags: ["Network Audit", "Security", "Linux Admin", "Hardware Analysis"],
      metrics: [
        { label: "Campuses Audited", value: "15+ Colleges" },
        { label: "Systems Inspected", value: "1,200+" },
        { label: "Audit Reports", value: "100% Delivered" }
      ],
      img: "https://images.unsplash.com/photo-1528605248644-14dd04022da1?q=80&w=800&auto=format&fit=crop",
      faceTransform: "rotateY(-90deg) translateZ(150px)"
    },
    {
      id: "top",
      label: "Top",
      badge: "Community",
      title: "House of Soluper Core Members",
      desc: "A vibrant ecosystem of 75+ elite student developers, UI/UX designers, and open-source contributors actively driving technology projects, hackathon victories, and peer mentorship.",
      date: "2025-2026",
      icon: Sparkles,
      stat: "75+ Solupers",
      location: "House of Soluper HQ",
      team: "Executive Council & Members",
      tags: ["Leadership", "Open Source", "Mentorship", "Community"],
      metrics: [
        { label: "Active Members", value: "75+ Solupers" },
        { label: "Live Projects", value: "40+ Repos" },
        { label: "Awards Won", value: "12 National" }
      ],
      img: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=800&auto=format&fit=crop",
      faceTransform: "rotateX(90deg) translateZ(150px)"
    },
    {
      id: "bottom",
      label: "Bottom",
      badge: "Legacy",
      title: "Founders & Presidential Eras",
      desc: "Honoring the founding leaders and presidential administrations that established House of Soluper's culture of engineering excellence, student leadership, and continuous innovation.",
      date: "Established 2024",
      icon: Medal,
      stat: "3 Leadership Eras",
      location: "Legacy Hall",
      team: "Founders & Presidents Board",
      tags: ["Vision", "Culture", "Sponsorships", "Alumni Network"],
      metrics: [
        { label: "Leadership Eras", value: "3 Generations" },
        { label: "Alumni Network", value: "500+ Engineers" },
        { label: "Founded", value: "2024" }
      ],
      img: "https://images.unsplash.com/photo-1511632765486-a01980e01a18?q=80&w=800&auto=format&fit=crop",
      faceTransform: "rotateX(-90deg) translateZ(150px)"
    }
  ];

  // Presets to snap to a specific face
  const faceRotations = [
    { x: -10, y: 0 },    // Front
    { x: -10, y: -90 },  // Right
    { x: -10, y: -180 }, // Back
    { x: -10, y: 90 },   // Left
    { x: -90, y: 0 },    // Top
    { x: 90, y: 0 }      // Bottom
  ];

  // Dynamically compute front-facing face index in real-time as the cube rotates
  const activeFaceIndex = useMemo(() => {
    const radX = (rotation.x * Math.PI) / 180;
    const radY = (rotation.y * Math.PI) / 180;
    const sinX = Math.sin(radX);
    const cosX = Math.cos(radX);
    const sinY = Math.sin(radY);
    const cosY = Math.cos(radY);

    // Z component facing towards camera for each face normal vector
    const zValues = [
      cosY * cosX,      // 0: Front
      -sinY * cosX,     // 1: Right
      -cosY * cosX,     // 2: Back
      sinY * cosX,      // 3: Left
      sinX,             // 4: Top
      -sinX             // 5: Bottom
    ];

    let maxZ = -Infinity;
    let maxIndex = 0;
    for (let i = 0; i < zValues.length; i++) {
      if (zValues[i] > maxZ) {
        maxZ = zValues[i];
        maxIndex = i;
      }
    }
    return maxIndex;
  }, [rotation.x, rotation.y]);

  const handleSnapToFace = (index) => {
    setAutoRotate(false);
    setRotation(faceRotations[index]);
  };

  // Auto rotation loop
  useEffect(() => {
    if (!autoRotate || isDragging || isHovered) return;

    let lastTime = performance.now();
    const animate = (time) => {
      const delta = (time - lastTime) / 1000;
      lastTime = time;
      setRotation((prev) => ({
        x: prev.x + delta * 3,
        y: prev.y + delta * 20
      }));
      animationId.current = requestAnimationFrame(animate);
    };

    animationId.current = requestAnimationFrame(animate);
    return () => {
      if (animationId.current) cancelAnimationFrame(animationId.current);
    };
  }, [autoRotate, isDragging, isHovered]);

  // Drag handlers
  const handleMouseDown = (e) => {
    setIsDragging(true);
    setAutoRotate(false);
    dragStart.current = { x: e.clientX, y: e.clientY };
    rotStart.current = { ...rotation };
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const deltaX = e.clientX - dragStart.current.x;
    const deltaY = e.clientY - dragStart.current.y;
    setRotation({
      x: rotStart.current.x - deltaY * 0.4,
      y: rotStart.current.y + deltaX * 0.4
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e) => {
    setIsDragging(true);
    setAutoRotate(false);
    dragStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    rotStart.current = { ...rotation };
  };

  const handleTouchMove = (e) => {
    if (!isDragging) return;
    const deltaX = e.touches[0].clientX - dragStart.current.x;
    const deltaY = e.touches[0].clientY - dragStart.current.y;
    setRotation({
      x: rotStart.current.x - deltaY * 0.4,
      y: rotStart.current.y + deltaX * 0.4
    });
  };

  const activeFace = cubeFaces[activeFaceIndex] || cubeFaces[0];
  const ActiveIcon = activeFace.icon;

  return (
    <div className="relative w-full py-6 my-2 select-none overflow-hidden">
      {/* Background ambient radial glow */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.08)_0%,transparent_70%)] z-0" />

      {/* Header Badge */}
      <div className="relative z-10 flex justify-center items-center gap-2 mb-8">
        <span className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border backdrop-blur-md flex items-center gap-2 shadow-lg ${theme === 'bot'
          ? 'bg-black/80 border-green-500/40 text-green-400 font-mono'
          : (theme === 'light' ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-slate-900/80 border-amber-500/30 text-amber-400')
          }`}>
          <RotateCw className={`w-3.5 h-3.5 ${autoRotate ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
          3D Interactive Achievement Cube Gallery
        </span>
      </div>

      {/* Main Split Grid Layout: Left Cube, Right Cyber HUD Side Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center max-w-6xl mx-auto px-4 relative z-10">

        {/* LEFT COLUMN: 3D Cube & Rotator Controls (lg:col-span-5) */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center space-y-4">
          {/* 3D Scene Viewport */}
          <div
            className="relative w-[270px] sm:w-[330px] h-[270px] sm:h-[330px] flex items-center justify-center cursor-grab active:cursor-grabbing"
            style={{ perspective: '1100px' }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => {
              setIsHovered(false);
              setIsDragging(false);
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleMouseUp}
          >
            {/* 3D Rotating Cube */}
            <div
              className="w-[210px] h-[210px] sm:w-[270px] sm:h-[270px] relative transition-transform duration-100 ease-out"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`
              }}
            >
              {cubeFaces.map((face, index) => {
                const Icon = face.icon;
                const isSelected = activeFaceIndex === index;
                const computedTransform = face.faceTransform.replace('150px', tzValue);

                return (
                  <div
                    key={face.id}
                    onClick={() => handleSnapToFace(index)}
                    className={`absolute inset-0 w-full h-full rounded-2xl border-2 backdrop-blur-md overflow-hidden flex flex-col justify-between p-3 sm:p-4 shadow-2xl transition-all cursor-pointer group ${isSelected
                      ? (theme === 'bot' ? 'border-green-400 ring-2 ring-green-400/50' : 'border-amber-400 ring-2 ring-amber-400/50')
                      : ''
                      } ${theme === 'bot'
                        ? 'bg-black/90 border-green-500/50 text-green-400 font-mono shadow-[0_0_20px_rgba(34,197,94,0.2)]'
                        : (theme === 'light'
                          ? 'bg-white/95 border-amber-300 text-slate-900 shadow-[0_10px_30px_rgba(212,175,55,0.25)]'
                          : 'bg-slate-900/95 border-amber-500/40 text-white shadow-[0_10px_35px_rgba(0,0,0,0.6)]')
                      }`}
                    style={{
                      transform: computedTransform,
                      backfaceVisibility: 'visible',
                      WebkitBackfaceVisibility: 'visible'
                    }}
                  >
                    {/* Background Image with Gradient Overlay */}
                    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                      <img
                        src={face.img}
                        alt={face.title}
                        className="w-full h-full object-cover opacity-30 group-hover:scale-110 transition-transform duration-700"
                      />
                      <div className={`absolute inset-0 bg-gradient-to-t ${theme === 'bot'
                        ? 'from-black via-black/80 to-transparent'
                        : (theme === 'light' ? 'from-white via-white/80 to-transparent' : 'from-slate-950 via-slate-950/80 to-transparent')
                        }`} />
                    </div>

                    {/* Corner Status LED Indicator */}
                    <div className={`absolute top-3 right-3 w-2 h-2 rounded-full ${isSelected ? 'bg-amber-400 scale-125' : (theme === 'bot' ? 'bg-green-400' : 'bg-slate-400')} animate-pulse z-20 pointer-events-none`} />

                    {/* Header Badge & Date */}
                    <div className="relative z-10 flex justify-between items-center pointer-events-none">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider ${theme === 'bot'
                        ? 'bg-green-950/90 text-green-400 border border-green-500/40'
                        : 'bg-amber-500/20 text-amber-500 border border-amber-500/30'
                        }`}>
                        {face.badge}
                      </span>
                      <span className="text-[9px] font-bold text-slate-400">{face.date}</span>
                    </div>

                    {/* Body Details */}
                    <div className="relative z-10 my-auto text-left space-y-1 pointer-events-none">
                      <div className="flex items-center gap-1.5">
                        <div className={`p-1.5 rounded-lg ${theme === 'bot'
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-amber-500/20 text-amber-500'
                          }`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[11px] font-black uppercase tracking-wider text-amber-400">{face.stat}</span>
                      </div>

                      <h3 className={`text-sm font-black leading-tight tracking-tight line-clamp-1 ${theme === 'bot' ? 'text-green-400' : (theme === 'light' ? 'text-slate-900' : 'text-white')
                        }`}>
                        {face.title}
                      </h3>
                    </div>

                    {/* Bottom Bar */}
                    <div className="relative z-10 pt-1.5 border-t border-white/10 flex justify-between items-center text-[9px] font-bold pointer-events-none">
                      <span className="text-slate-400">FACE #{index + 1}</span>
                      <span className={`${theme === 'bot' ? 'text-green-500' : 'text-amber-400'} flex items-center gap-0.5`}>
                        Click Face <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Floating Base Shadow */}
          <div className={`w-[220px] h-[12px] rounded-full blur-xl pointer-events-none ${theme === 'bot' ? 'bg-green-500/20' : 'bg-amber-500/20'
            }`} />

          {/* Auto Rotation & View Controls */}
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => setAutoRotate(!autoRotate)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border shadow-sm ${autoRotate
                ? (theme === 'bot' ? 'bg-green-950 border-green-500 text-green-400' : 'bg-amber-600 text-white border-amber-400')
                : (theme === 'bot' ? 'bg-black border-green-900 text-green-700' : 'bg-slate-800/80 border-slate-700 text-slate-300')
                }`}
            >
              <RotateCw className={`w-3.5 h-3.5 ${autoRotate ? 'animate-spin' : ''}`} />
              {autoRotate ? 'Pause Rotation' : 'Resume Auto Spin'}
            </button>

            <button
              onClick={() => {
                setAutoRotate(false);
                setRotation({ x: -15, y: 25 });
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${theme === 'bot'
                ? 'bg-black/60 border-green-900 text-green-600 hover:text-green-400'
                : (theme === 'light' ? 'bg-white border-slate-200 text-slate-600 hover:bg-amber-50' : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white')
                }`}
            >
              Reset View
            </button>
          </div>

          <p className={`text-[11px] font-semibold text-slate-500 text-center ${theme === 'bot' ? 'font-mono text-green-700' : ''}`}>
            💡 Drag cube directly to spin & view live details on right panel
          </p>
        </div>

        {/* RIGHT COLUMN: HIGH-TECH HUD SIDE DETAILS PANEL (lg:col-span-7) */}
        <div className="lg:col-span-7 w-full">
          <div className={`relative rounded-3xl border p-4 sm:p-6 md:p-8 backdrop-blur-xl transition-all duration-500 overflow-hidden shadow-2xl ${theme === 'bot'
            ? 'bg-black/90 border-green-500/40 font-mono text-green-400 shadow-[0_0_30px_rgba(34,197,94,0.15)]'
            : (theme === 'light'
              ? 'bg-white/95 border-amber-200/80 text-slate-900 shadow-[0_20px_50px_rgba(212,175,55,0.15)]'
              : 'bg-slate-900/90 border-amber-500/30 text-white shadow-[0_20px_50px_rgba(0,0,0,0.5)]')
            }`}>
            {/* Cyber HUD Corner Elements */}
            <div className="absolute top-0 left-0 w-8 h-8 sm:w-12 sm:h-12 border-t-2 border-l-2 border-amber-500/50 rounded-tl-3xl pointer-events-none" />
            <div className="absolute top-0 right-0 w-8 h-8 sm:w-12 sm:h-12 border-t-2 border-r-2 border-amber-500/50 rounded-tr-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-8 h-8 sm:w-12 sm:h-12 border-b-2 border-l-2 border-amber-500/50 rounded-bl-3xl pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-8 h-8 sm:w-12 sm:h-12 border-b-2 border-r-2 border-amber-500/50 rounded-br-3xl pointer-events-none" />

            {/* HUD Telemetry Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 sm:pb-4 border-b border-slate-500/20 mb-4 sm:mb-6">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${theme === 'bot' ? 'bg-green-400' : 'bg-amber-400'} animate-ping`} />
                <span className={`text-[10px] sm:text-xs font-black uppercase tracking-widest ${theme === 'bot' ? 'text-green-400' : 'text-amber-500'
                  }`}>
                  SYS.CUBE.TELEMETRY // LIVE: {activeFace.label.toUpperCase()}
                </span>
              </div>

              {/* Real-time Status Badge */}
              <div className="flex items-center gap-2 text-[9px] sm:text-[10px] font-mono px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-black/30 border border-white/10 text-slate-300">
                <span className="text-amber-400 font-bold">FACE #{activeFaceIndex + 1}</span>
                <span className="text-slate-500">|</span>
                <span>ORIENT: {activeFace.badge}</span>
              </div>
            </div>

            {/* Main Content Details */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">

              {/* Event Image Banner with Tech Overlay */}
              <div className="md:col-span-5 relative rounded-2xl overflow-hidden border border-slate-700/50 aspect-video md:aspect-square group shadow-lg">
                <img
                  src={activeFace.img}
                  alt={activeFace.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />

                {/* HUD Overlay Crosshairs */}
                <div className="absolute top-2 left-2 text-[9px] font-mono text-amber-400/80 bg-black/60 px-1.5 py-0.5 rounded">
                  POS: {activeFace.id.toUpperCase()}
                </div>
                <div className="absolute bottom-2 left-2 right-2 flex justify-between items-center text-[10px] text-white font-bold">
                  <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-amber-400" /> {activeFace.location}</span>
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3 text-amber-400" /> {activeFace.date}</span>
                </div>
              </div>

              {/* Event Text & Impact Metrics */}
              <div className="md:col-span-7 space-y-4">

                {/* Header Title & Badge */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider ${theme === 'bot'
                      ? 'bg-green-950 text-green-400 border border-green-500/40'
                      : 'bg-amber-500/20 text-amber-500 border border-amber-500/30'
                      }`}>
                      {activeFace.badge}
                    </span>
                    <span className="text-xs font-extrabold text-amber-400 flex items-center gap-1">
                      <ActiveIcon className="w-3.5 h-3.5" /> {activeFace.stat}
                    </span>
                  </div>

                  <h2 className={`text-xl sm:text-2xl font-black tracking-tight leading-snug ${theme === 'bot' ? 'text-green-400' : (theme === 'light' ? 'text-slate-900' : 'text-white')
                    }`}>
                    {activeFace.title}
                  </h2>
                </div>

                {/* Detailed Description */}
                <p className={`text-xs sm:text-sm leading-relaxed ${theme === 'bot' ? 'text-green-700' : (theme === 'light' ? 'text-slate-600' : 'text-slate-300')
                  }`}>
                  {activeFace.desc}
                </p>

                {/* Key Metrics HUD Grid */}
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 py-1.5 sm:py-2">
                  {activeFace.metrics.map((m, idx) => (
                    <div
                      key={idx}
                      className={`p-1.5 sm:p-2.5 rounded-xl border text-center ${theme === 'bot'
                        ? 'bg-green-950/40 border-green-800'
                        : (theme === 'light' ? 'bg-amber-50/80 border-amber-200' : 'bg-slate-800/60 border-slate-700')
                        }`}
                    >
                      <div className={`text-[10px] sm:text-xs md:text-sm font-black truncate ${theme === 'bot' ? 'text-green-400' : (theme === 'light' ? 'text-amber-800' : 'text-amber-400')
                        }`}>
                        {m.value}
                      </div>
                      <div className="text-[8px] sm:text-[9px] font-bold text-slate-400 uppercase tracking-tight mt-0.5 truncate">
                        {m.label}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tech & Skill Tags */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {activeFace.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-md border ${theme === 'bot'
                        ? 'bg-black border-green-800 text-green-500'
                        : (theme === 'light' ? 'bg-slate-100 border-slate-200 text-slate-700' : 'bg-slate-800 border-slate-700 text-slate-300')
                        }`}
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

              </div>
            </div>

            {/* Bottom HUD Footer */}
            <div className="mt-6 pt-4 border-t border-slate-500/20 flex items-center justify-between">
              <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-amber-500" />
                <span>Unit: <strong className={theme === 'bot' ? 'text-green-400' : 'text-slate-200'}>{activeFace.team}</strong></span>
              </div>

              <button
                type="button"
                onClick={onClick}
                className={`text-[10px] font-mono flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition-colors ${theme === 'bot'
                  ? 'bg-black/60 border-green-700 text-green-400 hover:border-green-400'
                  : (theme === 'light'
                    ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                    : 'bg-black/20 border-white/10 text-slate-300 hover:border-amber-400/50 hover:text-amber-300')
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                REGISTRY STATS // VIEW LOGS
              </button>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
