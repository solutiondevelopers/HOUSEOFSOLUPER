import React from 'react';
import { WorkspaceContentPage } from './WorkspaceContentPage';

export const WorkspaceShell = ({ theme, toggleTheme, onNavigate, activeSection }) => {
  const canvasBg =
    theme === 'bot'
      ? 'bg-black text-green-400'
      : theme === 'light'
        ? 'bg-white text-slate-900'
        : 'bg-[#09090b] text-white';

  return (
    <div
      className={`relative z-10 min-h-screen flex flex-col ${canvasBg} ${
        theme === 'bot' ? '' : 'font-pt-serif'
      }`}
    >
      <main className="flex-1 min-w-0 flex flex-col">
        <WorkspaceContentPage
          key={activeSection}
          sectionId={activeSection}
          theme={theme}
          toggleTheme={toggleTheme}
          onNavigate={onNavigate}
        />
      </main>
    </div>
  );
};
