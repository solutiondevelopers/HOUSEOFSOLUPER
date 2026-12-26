import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronDown,
  Sun,
  Moon,
  Bot,
  X,
  Menu,
} from 'lucide-react';
import { WORKSPACE_NAV_MENUS, WORKSPACE_SECTIONS } from './data/workspaceData';

export const WorkspaceContentPage = ({
  sectionId,
  theme,
  toggleTheme,
  onNavigate,
}) => {
  const config = WORKSPACE_SECTIONS[sectionId] || WORKSPACE_SECTIONS.blogs;

  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const dropdownAreaRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownAreaRef.current && !dropdownAreaRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const currentPath =
    sectionId === 'studio'
      ? '/studio'
      : sectionId === 'joining'
        ? '/joining-portal'
        : sectionId === 'community'
          ? '/community'
          : sectionId === 'signin'
            ? '/signin'
            : '/';

  const handleMenuItemClick = (item) => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    if (item.actionPath) {
      onNavigate(item.actionPath);
    } else if (item.targetPath) {
      onNavigate(item.targetPath);
    }
  };

  const isLight = theme === 'light';
  const isBot = theme === 'bot';

  const headerBg = isBot
    ? 'bg-black border-green-900'
    : isLight
      ? 'bg-white border-neutral-200'
      : 'bg-[#09090b] border-zinc-800';

  const subtleBorder = isBot
    ? 'border-green-900'
    : isLight
      ? 'border-neutral-200'
      : 'border-zinc-800';

  const pageSurface = isBot
    ? 'bg-black text-green-400'
    : isLight
      ? 'bg-white text-black'
      : 'bg-[#09090b] text-white';

  const getThemeIcon = () => {
    if (isLight) return <Sun className="w-4 h-4" />;
    if (isBot) return <Bot className="w-4 h-4" />;
    return <Moon className="w-4 h-4" />;
  };

  return (
    <div className={`flex-1 flex flex-col min-w-0 ${pageSurface}`}>
      {/* Top Navigation Bar */}
      <header className={`border-b sticky top-0 z-40 ${headerBg}`} ref={dropdownAreaRef}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Left: Logo + HOUSE OF SOLUPERS Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              onClick={() => onNavigate('/')}
              className={`flex items-center gap-2 cursor-pointer select-none min-w-0 ${
                isBot
                  ? 'font-bold text-xs sm:text-sm tracking-tighter text-green-500 font-mono'
                  : 'font-india font-normal text-[11px] sm:text-xs xl:text-sm tracking-normal'
              }`}
            >
              <img
                src="/images/soluperslogo.png"
                alt="House of Solupers"
                className="w-8 h-8 sm:w-9 sm:h-9 object-contain flex-shrink-0"
                onError={(e) => {
                  if (e.currentTarget.src.includes('/images/soluperslogo.png')) {
                    e.currentTarget.src = '/soluperslogo.png';
                  }
                }}
              />
              <span className="truncate flex items-center gap-x-1.5">
                <span className={isBot ? '' : 'brand-solve-text'}>HOUSE OF</span>
                <span className={isBot ? 'opacity-80' : 'brand-crimson-text'}>SOLUPERS</span>
              </span>
            </div>
          </div>

          {/* Center: Clean Text-Only Hover Dropdowns */}
          <nav
            aria-label="Primary Workspace Navigation"
            className="hidden lg:flex items-center gap-2"
          >
            {WORKSPACE_NAV_MENUS.map((menu) => {
              const hasItems = menu.items.length > 0;
              const isOpen = hasItems && openDropdown === menu.label;
              return (
                <div
                  key={menu.id}
                  className="relative"
                  onMouseEnter={() => {
                    if (hasItems) setOpenDropdown(menu.label);
                  }}
                  onMouseLeave={() => {
                    if (hasItems) setOpenDropdown(null);
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (menu.defaultPath) {
                        onNavigate(menu.defaultPath);
                      } else if (hasItems) {
                        setOpenDropdown(isOpen ? null : menu.label);
                      }
                    }}
                    className={`flex items-center gap-1 px-3 py-2 text-sm font-bold transition-colors focus:outline-none ${
                      isOpen
                        ? isBot
                          ? 'text-green-400'
                          : isLight
                            ? 'text-[#910000]'
                            : 'text-[#886237]'
                        : isBot
                          ? 'text-green-600 hover:text-green-400'
                          : isLight
                            ? 'text-black hover:text-[#910000]'
                            : 'text-zinc-200 hover:text-[#886237]'
                    }`}
                  >
                    <span>{menu.label}</span>
                    {hasItems && (
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    )}
                  </button>

                  {isOpen && (
                    <div
                      className={`absolute left-0 top-full w-64 border shadow-xl z-50 rounded-xl py-1.5 overflow-hidden ${
                        isBot
                          ? 'bg-black border-green-700 text-green-400 rounded-none'
                          : isLight
                            ? 'bg-white border-neutral-200 text-black'
                            : 'bg-[#141418] border-zinc-700 text-zinc-100'
                      }`}
                    >
                      {menu.items.map((item) => {
                        const isSelected = item.targetPath && item.targetPath === currentPath;
                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() => handleMenuItemClick(item)}
                            className={`w-full text-left px-4 py-2 text-xs sm:text-sm transition-colors block ${
                              isSelected
                                ? isBot
                                  ? 'text-green-300 font-bold'
                                  : isLight
                                    ? 'text-[#910000] font-bold'
                                    : 'text-[#886237] font-bold'
                                : isBot
                                  ? 'hover:bg-green-950/50 hover:text-green-300'
                                  : isLight
                                    ? 'hover:bg-[#886237]/10 hover:text-[#910000]'
                                    : 'hover:bg-[#910000]/20 hover:text-white'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Right: Theme Circle, Sign In Button & Mobile Menu */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Switch theme"
              title="Toggle theme"
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors ${
                isBot
                  ? 'border-green-800 text-green-500 hover:border-green-500'
                  : isLight
                    ? 'border-neutral-300 text-black hover:border-[#910000]'
                    : 'border-zinc-700 text-zinc-200 hover:border-[#886237]'
              }`}
            >
              {getThemeIcon()}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/signin')}
              className={`px-4 py-1.5 text-xs sm:text-sm font-bold rounded-xl inline-flex items-center justify-center transition-colors ${
                isBot
                  ? 'border border-green-500 text-green-400 bg-black hover:bg-green-950/30 font-mono rounded-none'
                  : 'bg-[#910000] text-white border border-[#886237] hover:bg-[#750000]'
              }`}
            >
              Sign In
            </button>

            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className={`lg:hidden p-2 rounded-xl border transition-colors ${
                isBot
                  ? 'border-green-800 text-green-500 rounded-none'
                  : isLight
                    ? 'border-neutral-300 text-black bg-white'
                    : 'border-zinc-700 text-zinc-100 bg-zinc-900'
              }`}
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div
            className={`lg:hidden border-t px-4 py-4 space-y-4 max-h-[75vh] overflow-y-auto ${subtleBorder} ${
              isBot ? 'bg-black' : isLight ? 'bg-white' : 'bg-[#09090b]'
            }`}
          >
            {WORKSPACE_NAV_MENUS.map((menu) => (
              <div key={menu.id} className="space-y-1.5">
                {menu.items.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      if (menu.defaultPath) onNavigate(menu.defaultPath);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs font-bold uppercase tracking-widest border rounded-xl block transition-colors ${
                      menu.defaultPath === currentPath
                        ? isBot
                          ? 'border-green-500 text-green-300 rounded-none'
                          : isLight
                            ? 'border-[#910000] text-[#910000]'
                            : 'border-[#886237] text-[#886237]'
                        : isBot
                          ? 'border-green-900 text-green-400 hover:border-green-500 rounded-none'
                          : isLight
                            ? 'border-neutral-200 text-black hover:border-[#910000] hover:text-[#910000]'
                            : 'border-zinc-800 text-zinc-200 hover:border-[#886237] hover:text-[#886237]'
                    }`}
                  >
                    {menu.label}
                  </button>
                ) : (
                  <>
                    <div
                      className={`text-[11px] font-bold uppercase tracking-widest ${
                        isBot ? 'text-green-500' : 'text-[#886237]'
                      }`}
                    >
                      {menu.label}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {menu.items.map((item) => {
                        const isSelected = item.targetPath && item.targetPath === currentPath;
                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() => handleMenuItemClick(item)}
                            className={`text-left px-3 py-2 text-xs font-semibold border rounded-xl block transition-colors ${
                              isSelected
                                ? isBot
                                  ? 'border-green-500 text-green-300 rounded-none'
                                  : isLight
                                    ? 'border-[#910000] text-[#910000]'
                                    : 'border-[#886237] text-[#886237]'
                                : isBot
                                  ? 'border-green-900 text-green-400 hover:border-green-500 rounded-none'
                                  : isLight
                                    ? 'border-neutral-200 text-black hover:border-[#910000] hover:text-[#910000]'
                                    : 'border-zinc-800 text-zinc-200 hover:border-[#886237] hover:text-[#886237]'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </header>

      {/* Full Blank Clean Page with Black Ink Message */}
      <section className="flex-1 flex items-center justify-center px-4 sm:px-6 py-16">
        <div className="w-full max-w-2xl text-center space-y-4">
          <h1
            className={`text-2xl sm:text-4xl font-bold tracking-tight ${
              isBot ? 'text-green-400 font-mono' : isLight ? 'text-black' : 'text-white'
            }`}
          >
            {config.title}
          </h1>

          <p
            className={`text-sm sm:text-base leading-relaxed ${
              isBot ? 'text-green-600 font-mono' : isLight ? 'text-black' : 'text-zinc-200'
            }`}
          >
            {config.description}
          </p>

          <p
            className={`text-sm sm:text-base font-medium ${
              isBot ? 'text-green-500 font-mono' : isLight ? 'text-black' : 'text-zinc-100'
            }`}
          >
            Till then stay tuned and visit{' '}
            <button
              type="button"
              onClick={() => onNavigate('/about')}
              className={`font-bold underline underline-offset-4 transition-opacity hover:opacity-80 focus:outline-none ${
                isBot ? 'text-green-400' : 'text-[#910000]'
              }`}
            >
              Solupers Portfolio
            </button>
            .
          </p>
        </div>
      </section>
    </div>
  );
};
