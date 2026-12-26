import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Home, Users, Briefcase, Image, Activity, Trophy, Handshake, Sun, Bot, Moon, User, Menu, X, PanelLeft } from 'lucide-react';
import { getPortalPathForRole, useAuth } from '../../context/authState';

export const Navbar = ({ theme, toggleTheme, onNavigate }) => {
  const { user } = useAuth();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Home', id: 'home', path: '/about', icon: Home },
    { name: 'Team', id: 'team', path: '/team', icon: Users },
    { name: 'Projects', id: 'projects', path: '/projects', icon: Briefcase },
    { name: 'Gallery', id: 'gallery', path: '/gallery', icon: Image },
    { name: 'Legacy Map', id: 'legacy', path: '/legacy', icon: Activity },
    { name: 'Events', id: 'events', path: '/events', icon: Trophy },
    { name: 'Collabs', id: 'collabs', path: '/collabs', icon: Handshake }
  ];

  const isLinkActive = (link) => {
    if (link.path === '/about') return location.pathname === '/about';
    if (link.path === '/team') return location.pathname.startsWith('/team');
    return location.pathname === link.path;
  };

  const portalPath = user ? getPortalPathForRole(user.role) : '/login';
  const portalLabel = !user
    ? 'Portal'
    : user.role === 'ADMIN'
      ? 'Admin Portal'
      : 'Member Portal';

  const getThemeIcon = () => {
    if (theme === 'light') return <Sun className="w-4 h-4" />;
    if (theme === 'bot') return <Bot className="w-4 h-4" />;
    return <Moon className="w-4 h-4" />;
  };

  const getThemeLabel = () => {
    if (theme === 'light') return 'LIGHT';
    if (theme === 'bot') return 'BOT';
    return 'DARK';
  };

  const getNavButtonStyle = (link, isMobile = false) => {
    const isActive = isLinkActive(link);
    let style = isMobile
      ? "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-300 w-full text-left "
      : "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium transition-all duration-300 relative group overflow-hidden ";

    if (theme === 'bot') {
      style += "rounded-none border-l-2 " + (isActive ? "border-green-500 bg-green-900/40 text-green-400 font-mono" : "border-transparent text-green-700 hover:text-green-400 hover:bg-green-900/10 font-mono");
    } else {
      if (isActive) {
        if (theme === 'light') style += "bg-amber-600 text-white shadow-md shadow-amber-500/20";
        else style += "bg-amber-600 text-white shadow-lg shadow-amber-500/25";
      } else {
        if (theme === 'light') style += "text-slate-700 hover:bg-slate-100/80 hover:text-slate-900";
        else style += "text-slate-300 hover:text-white hover:bg-white/10";
      }
    }
    return style;
  };

  const handleMobileNav = (path) => {
    onNavigate(path);
    setMobileMenuOpen(false);
  };

  return (
    <nav className={`fixed w-full z-50 transition-all duration-300 ${scrolled ? (theme === 'bot' ? "bg-black/95 border-b border-green-900 py-3" : (theme === 'light' ? "bg-white/80 backdrop-blur-xl border-b border-slate-200 py-3 shadow-sm" : "bg-slate-950/80 backdrop-blur-xl border-b border-slate-800 py-3 shadow-lg")) : "bg-transparent py-4 sm:py-5"}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between">
          <div
            className={`flex items-center gap-2 cursor-pointer select-none min-w-0 ${
              theme === 'bot'
                ? 'font-bold text-sm sm:text-base lg:text-lg tracking-tighter text-green-500 font-mono'
                : 'font-india font-normal text-xs sm:text-sm xl:text-base tracking-normal'
            }`}
            onClick={() => handleMobileNav('/about')}
          >
            <img
              src="/images/soluperslogo.png"
              alt="Solution Developers"
              className="w-8 h-8 sm:w-10 sm:h-10 object-contain flex-shrink-0"
              onError={(e) => {
                if (e.currentTarget.src.includes('/images/soluperslogo.png')) {
                  e.currentTarget.src = '/soluperslogo.png';
                }
              }}
            />
            <span className="truncate flex items-center gap-x-1.5">
              <span className={theme === 'bot' ? '' : 'brand-solve-text'}>SOLUTION</span>
              <span className={theme === 'bot' ? 'opacity-70' : 'brand-crimson-text'}>
                DEVELOPER&apos;S
              </span>
            </span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-3">
            <div className={`flex items-center p-1 rounded-full border backdrop-blur-md transition-colors mr-2 ${theme === 'bot' ? 'bg-black/50 border-green-900 rounded-none' : (theme === 'light' ? 'bg-white/40 border-slate-200 shadow-sm' : 'bg-slate-900/40 border-slate-700 shadow-xl')}`}>
              {navLinks.map(link => {
                const Icon = link.icon;
                const active = isLinkActive(link);
                return <button key={link.id} onClick={() => onNavigate(link.path)} className={getNavButtonStyle(link)}><Icon className={`w-3.5 h-3.5 ${theme === 'bot' && active ? 'animate-pulse' : ''}`} /><span>{link.name}</span></button>;
              })}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              aria-label="Open sidebar workspace"
              title="Back to Main Sidebar"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-full text-[11px] font-bold border transition-all shadow-sm ${
                theme === 'bot'
                  ? 'border-green-800 text-green-500 hover:border-green-500 hover:bg-green-950/30 rounded-none font-mono'
                  : theme === 'light'
                    ? 'bg-white border-slate-200 text-slate-700 hover:border-amber-500 hover:text-amber-600'
                    : 'bg-slate-800 border-slate-700 text-slate-200 hover:border-amber-500 hover:text-white'
              }`}
            >
              <PanelLeft className="w-3.5 h-3.5" />
              <span>Sidebar</span>
            </button>
            <button onClick={toggleTheme} className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-[11px] font-bold border transition-all shadow-sm ${theme === 'bot' ? 'border-green-800 text-green-700 hover:border-green-500 hover:bg-green-950/30 rounded-none' : (theme === 'light' ? 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 hover:shadow-md' : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white hover:border-slate-600 hover:shadow-lg hover:shadow-amber-500/10')}`}>{getThemeIcon()}{getThemeLabel()}</button>
            <button
              onClick={() => onNavigate(portalPath)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[11px] font-bold border transition-all shadow-sm ${theme === 'bot'
                ? 'border-green-500 text-green-500 bg-black hover:border-green-400 hover:bg-green-950/30 rounded-none font-mono shadow-[0_0_10px_rgba(34,197,94,0.2)]'
                : (theme === 'light' ? 'bg-amber-600 border-amber-600 text-white hover:bg-amber-500 hover:shadow-md' : 'bg-amber-600 border-amber-600 text-white hover:bg-amber-500 hover:shadow-lg hover:shadow-amber-500/15')
                }`}
            >
              <User className="w-3.5 h-3.5" /> {portalLabel}
            </button>
          </div>

          {/* Mobile Right Controls */}
          <div className="md:hidden flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              aria-label="Toggle Theme"
              className={`p-2 rounded-full border ${theme === 'bot' ? 'border-green-800 text-green-500 bg-black' : (theme === 'light' ? 'border-slate-200 text-slate-700 bg-slate-50' : 'border-slate-700 text-slate-200 bg-slate-900')}`}
            >
              {getThemeIcon()}
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle Mobile Menu"
              className={`p-2 rounded-xl border transition-colors ${theme === 'bot' ? 'border-green-800 text-green-500 bg-black' : (theme === 'light' ? 'border-slate-200 text-slate-800 bg-slate-50' : 'border-slate-700 text-slate-100 bg-slate-900')}`}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer Overlay */}
        {mobileMenuOpen && (
          <div className={`md:hidden mt-3 p-4 rounded-2xl border backdrop-blur-2xl shadow-2xl transition-all animate-fadeIn ${theme === 'bot'
            ? 'bg-black/95 border-green-900 text-green-500'
            : (theme === 'light' ? 'bg-white/95 border-slate-200 text-slate-900 shadow-slate-300/50' : 'bg-slate-900/95 border-slate-800 text-white shadow-black/80')
            }`}>
            <div className="flex flex-col gap-1.5">
              {navLinks.map(link => {
                const Icon = link.icon;
                return (
                  <button
                    key={link.id}
                    onClick={() => handleMobileNav(link.path)}
                    className={getNavButtonStyle(link, true)}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{link.name}</span>
                  </button>
                );
              })}

              <div className="pt-3 mt-2 border-t border-slate-200/10 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleMobileNav('/')}
                  className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                    theme === 'bot'
                      ? 'border-green-800 text-green-500 bg-black font-mono rounded-none'
                      : theme === 'light'
                        ? 'bg-slate-100 border-slate-200 text-slate-700'
                        : 'bg-slate-800 border-slate-700 text-slate-200'
                  }`}
                >
                  <PanelLeft className="w-4 h-4" /> Sidebar
                </button>
                <button
                  onClick={() => handleMobileNav(portalPath)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold border transition-all ${theme === 'bot'
                    ? 'border-green-500 text-green-500 bg-black font-mono'
                    : (theme === 'light' ? 'bg-amber-600 border-amber-600 text-white' : 'bg-amber-600 border-amber-600 text-white')
                    }`}
                >
                  <User className="w-4 h-4" /> {portalLabel}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};
