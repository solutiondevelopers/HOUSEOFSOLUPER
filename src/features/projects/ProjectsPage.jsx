import React, { useState } from 'react';
import { ExternalLink, X, Mail } from 'lucide-react';
import { SectionTitle } from '../../shared/components/SectionTitle';
import { RevealOnScroll } from '../../shared/components/RevealOnScroll';
import { Button } from '../../shared/components/Button';
import { isValidExternalUrl, scrollToContact } from '../../shared/utils/navigation';
import { PROJECTS } from './data/projectsData';

const PROJECT_DELAY_CLASSES = ['delay-0', 'delay-200', 'delay-[400ms]'];

export const ProjectsPage = ({ theme }) => {
  const [selectedProject, setSelectedProject] = useState(null);

  const modalBgClass =
    theme === 'bot'
      ? 'bg-black/95 border-green-700 text-green-400 font-mono rounded-none'
      : theme === 'light'
        ? 'bg-white border-slate-200 text-slate-900 rounded-3xl'
        : 'bg-slate-950/95 border-slate-800 text-white rounded-3xl';

  return (
    <section className="min-h-screen pt-24 pb-24 bg-transparent relative z-10">
      <div className="max-w-7xl mx-auto px-6">
        <SectionTitle theme={theme} title="The Arsenal" subtitle="Tools we've built for the community." />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {PROJECTS.map((proj, idx) => (
            <RevealOnScroll key={idx} className={PROJECT_DELAY_CLASSES[idx % PROJECT_DELAY_CLASSES.length]}>
              <div className={`group h-full flex flex-col overflow-hidden transition-all duration-300 backdrop-blur-md ${theme === 'bot' ? 'bg-black/80 border border-green-900 hover:border-green-500 rounded-none hover:shadow-[0_0_20px_rgba(34,197,94,0.1)]' : (theme === 'light' ? 'bg-white/80 rounded-2xl border border-slate-200 hover:border-amber-300 hover:shadow-xl hover:shadow-amber-500/10' : 'bg-slate-900/80 rounded-2xl border border-slate-800 hover:border-amber-500/50 hover:shadow-2xl hover:shadow-amber-900/20')}`}>
                <div className={`h-48 relative overflow-hidden flex items-center justify-center ${proj.image ? (proj.imageBg || 'bg-transparent') : (theme === 'bot' ? 'bg-green-900/10' : (theme === 'light' ? 'bg-slate-50/50' : 'bg-slate-800/50'))}`}>
                  {proj.image ? (
                    <img
                      src={proj.image}
                      alt={proj.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      style={proj.imageStyle}
                      className={proj.imageClass || 'w-full h-full object-cover group-hover:scale-105 transition-transform duration-500'}
                    />
                  ) : (
                    <div className={`p-4 rounded-xl ${theme === 'bot' ? 'bg-black border border-green-700 text-green-500' : (theme === 'light' ? 'bg-white border border-slate-200 text-amber-500 shadow-sm' : 'bg-slate-950 border border-slate-700 text-white')}`}>{React.cloneElement(proj.icon, { className: "w-8 h-8" })}</div>
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className={`text-xl font-bold transition-colors ${theme === 'bot' ? 'text-green-400 font-mono group-hover:text-green-300' : (theme === 'light' ? 'text-slate-900 group-hover:text-amber-600' : 'text-white group-hover:text-amber-400')}`}>{proj.title}</h3>
                    {isValidExternalUrl(proj.url) ? (
                      <a
                        href={proj.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${proj.title}`}
                        className={theme === 'bot' ? 'text-green-700 hover:text-green-400' : (theme === 'light' ? 'text-slate-400 hover:text-slate-700' : 'text-slate-500 hover:text-white')}
                      >
                        <ExternalLink className="w-5 h-5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedProject(proj)}
                        aria-label={`Inspect ${proj.title}`}
                        className={theme === 'bot' ? 'text-green-700 hover:text-green-400' : (theme === 'light' ? 'text-slate-400 hover:text-slate-700' : 'text-slate-500 hover:text-white')}
                      >
                        <ExternalLink className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                  <p className={`mb-6 flex-1 ${theme === 'bot' ? 'text-green-800 font-mono text-sm' : (theme === 'light' ? 'text-slate-600' : 'text-slate-400')}`}>{proj.desc}</p>
                  <div className="flex flex-wrap gap-2 mt-auto mb-6">
                    {proj.tags.map(tag => <span key={tag} className={`text-xs px-2 py-1 border ${theme === 'bot' ? 'font-mono text-green-500 bg-green-900/20 border-green-800 rounded-none' : (theme === 'light' ? 'font-mono text-amber-600 bg-amber-50 border-amber-200 rounded' : 'font-mono text-amber-300 bg-amber-900/20 border-amber-900/30 rounded')}`}>{tag}</span>)}
                  </div>
                  <Button
                    type="button"
                    onClick={() => setSelectedProject(proj)}
                    theme={theme}
                    variant="outline"
                    className="w-full"
                  >
                    {theme === 'bot' ? 'INIT_PROJECT' : 'View Details'}
                  </Button>
                </div>
              </div>
            </RevealOnScroll>
          ))}
        </div>
      </div>

      {selectedProject && (
        <div
          onClick={() => setSelectedProject(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-[fade-in_0.2s_ease-out]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative max-w-xl w-full p-6 sm:p-8 border backdrop-blur-xl shadow-2xl ${modalBgClass}`}
          >
            <button
              type="button"
              onClick={() => setSelectedProject(null)}
              aria-label="Close project details"
              className="absolute top-5 right-5 text-slate-400 hover:text-amber-500 transition-colors p-2 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className={`p-3 rounded-xl border ${theme === 'bot' ? 'border-green-700 bg-green-950/30 text-green-400 rounded-none' : 'border-amber-500/30 bg-amber-500/10 text-amber-500'}`}>
                {selectedProject.icon}
              </div>
              <div>
                <span className={`text-[10px] font-mono uppercase tracking-widest ${theme === 'bot' ? 'text-green-600' : 'text-amber-500'}`}>
                  // ARSENAL_PROJECT
                </span>
                <h3 className="text-2xl font-black">{selectedProject.title}</h3>
              </div>
            </div>

            {selectedProject.image && (
              <div className={`h-52 w-full rounded-2xl overflow-hidden mb-5 border ${selectedProject.imageBg || 'bg-slate-900'} ${theme === 'bot' ? 'border-green-900 rounded-none' : 'border-slate-700/40'}`}>
                <img
                  src={selectedProject.image}
                  alt={selectedProject.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
            )}

            <p className={`text-sm leading-relaxed mb-5 ${theme === 'bot' ? 'text-green-600' : (theme === 'light' ? 'text-slate-600' : 'text-slate-300')}`}>
              {selectedProject.desc}
            </p>

            <div className="flex flex-wrap gap-2 mb-6">
              {selectedProject.tags.map((tag) => (
                <span
                  key={tag}
                  className={`text-xs px-2.5 py-1 border font-mono ${theme === 'bot' ? 'text-green-400 bg-green-950/30 border-green-800 rounded-none' : (theme === 'light' ? 'text-amber-700 bg-amber-50 border-amber-200 rounded-lg' : 'text-amber-300 bg-amber-900/20 border-amber-800/40 rounded-lg')}`}
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                type="button"
                theme={theme}
                variant="primary"
                icon={Mail}
                className="flex-1"
                onClick={() => {
                  setSelectedProject(null);
                  scrollToContact();
                }}
              >
                {theme === 'bot' ? 'REQUEST_COLLAB' : 'Request Demo / Collaborate'}
              </Button>
              <Button
                type="button"
                theme={theme}
                variant="secondary"
                onClick={() => setSelectedProject(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
