import React from 'react';
import { Mail, Github, Twitter, Linkedin } from 'lucide-react';
import { SectionTitle } from '../../shared/components/SectionTitle';
import { Button } from '../../shared/components/Button';

export const ContactSection = ({ theme }) => {
  const inputClass = `w-full px-4 py-3 rounded-lg outline-none transition-all ${theme === 'bot' ? 'bg-black border border-green-800 text-green-500 placeholder-green-800 focus:border-green-500 font-mono' : (theme === 'light' ? 'bg-slate-50 border border-slate-200 text-slate-800 focus:border-indigo-500' : 'bg-slate-900 border border-slate-700 text-white focus:border-amber-500')}`;
  return (
    <div className={`py-20 px-6 ${theme === 'bot' ? 'bg-black border-t border-green-900' : (theme === 'light' ? 'bg-white border-t border-slate-200' : 'bg-slate-950 border-t border-slate-800')}`}>
      <div className="max-w-4xl mx-auto">
        <SectionTitle theme={theme} title="Initialize Contact" subtitle="Ready to start a project? Transmit your data." />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="space-y-6">
            <input type="text" className={inputClass} placeholder="Name" />
            <input type="email" className={inputClass} placeholder="Email" />
            <textarea className={`${inputClass} h-32 resize-none`} placeholder="Message..."></textarea>
            <Button theme={theme} variant="primary" className="w-full">{theme === 'bot' ? 'TRANSMIT_PACKET' : 'Send Message'}</Button>
          </div>
          <div className={`p-8 rounded-3xl border flex flex-col justify-center items-center text-center space-y-6 ${theme === 'bot' ? 'bg-black border-green-900' : (theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-900 border-slate-800')}`}>
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-2 ${theme === 'bot' ? 'bg-green-900/20 text-green-500' : 'bg-amber-600/10 text-amber-600'}`}><Mail className="w-8 h-8" /></div>
            <div><h3 className={`text-xl font-bold mb-1 ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>Direct Channel</h3><p className={theme === 'bot' ? 'text-green-700 font-mono' : 'text-slate-500'}>hello@solutiondevelopers.com</p></div>
            <div className="flex gap-4"><Github className="w-6 h-6" /><Twitter className="w-6 h-6" /><Linkedin className="w-6 h-6" /></div>
          </div>
        </div>
      </div>
    </div>
  );
};
