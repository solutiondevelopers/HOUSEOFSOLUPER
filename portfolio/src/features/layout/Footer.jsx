import React from 'react';
import { ContactSection } from './ContactSection';

export const Footer = ({ theme }) => (
  <footer className={`bg-transparent relative z-10`}>
    <ContactSection theme={theme} />
    <div className={`py-8 text-center text-sm border-t ${theme === 'bot' ? 'border-green-900 text-green-800 font-mono bg-black' : (theme === 'light' ? 'border-slate-200 text-slate-500 bg-white' : 'border-slate-800 text-slate-500 bg-slate-950')}`}>
      <p>&copy; 2025 SOLUTION DEVELOPERS. System Operational.</p>
    </div>
  </footer>
);
