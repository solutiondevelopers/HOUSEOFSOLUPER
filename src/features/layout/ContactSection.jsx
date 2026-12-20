import React, { useState } from 'react';
import { Mail, Github, Twitter, Linkedin, CheckCircle2, AlertCircle } from 'lucide-react';
import { SectionTitle } from '../../shared/components/SectionTitle';
import { Button } from '../../shared/components/Button';

const CONTACT_EMAIL = 'hello@solutiondevelopers.com';
const ORG_GITHUB_URL = 'https://github.com/solutiondevelopers';

export const ContactSection = ({ theme }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error' | 'info', text: string }

  const inputClass = `w-full px-4 py-3 rounded-lg outline-none transition-all ${theme === 'bot' ? 'bg-black border border-green-800 text-green-500 placeholder-green-800 focus:border-green-500 font-mono' : (theme === 'light' ? 'bg-slate-50 border border-slate-200 text-slate-800 focus:border-indigo-500' : 'bg-slate-900 border border-slate-700 text-white focus:border-amber-500')}`;

  const handleSubmit = () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setFeedback({ type: 'error', text: 'Please fill in your name, email, and message.' });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFeedback({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }

    const subject = encodeURIComponent(`[House of Solupers] Message from ${trimmedName}`);
    const body = encodeURIComponent(`Name: ${trimmedName}\nEmail: ${trimmedEmail}\n\n${trimmedMessage}`);
    if (typeof window !== 'undefined') {
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    }

    setFeedback({
      type: 'success',
      text: `Ready to transmit! If your mail client did not open, write to ${CONTACT_EMAIL}.`,
    });
    setName('');
    setEmail('');
    setMessage('');
  };

  const iconBtnClass = `p-2 rounded-full border transition-colors ${
    theme === 'bot'
      ? 'border-green-800 text-green-500 hover:border-green-400 hover:text-green-300 rounded-none'
      : theme === 'light'
        ? 'border-slate-200 text-slate-600 hover:border-amber-500 hover:text-amber-600 bg-white'
        : 'border-slate-700 text-slate-300 hover:border-amber-400 hover:text-amber-400 bg-slate-800/60'
  }`;

  return (
    <div id="contact-section" className={`py-20 px-6 ${theme === 'bot' ? 'bg-black border-t border-green-900' : (theme === 'light' ? 'bg-white border-t border-slate-200' : 'bg-slate-950 border-t border-slate-800')}`}>
      <div className="max-w-4xl mx-auto">
        <SectionTitle theme={theme} title="Initialize Contact" subtitle="Ready to start a project? Transmit your data." />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="space-y-6">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
              placeholder="Name"
              aria-label="Contact Name"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              placeholder="Email"
              aria-label="Contact Email"
            />
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className={`${inputClass} h-32 resize-none`}
              placeholder="Message..."
              aria-label="Contact Message"
            ></textarea>
            {feedback && (
              <div
                role="status"
                className={`px-4 py-2.5 text-xs rounded-xl border flex items-center gap-2 ${
                  feedback.type === 'error'
                    ? (theme === 'bot' ? 'border-red-700 bg-red-950/40 text-red-400 font-mono rounded-none' : 'border-red-500/30 bg-red-500/10 text-red-500')
                    : feedback.type === 'success'
                      ? (theme === 'bot' ? 'border-green-600 bg-green-950/40 text-green-400 font-mono rounded-none' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500')
                      : (theme === 'bot' ? 'border-green-800 bg-green-950/20 text-green-400 font-mono rounded-none' : 'border-amber-500/30 bg-amber-500/10 text-amber-500')
                }`}
              >
                {feedback.type === 'error' ? <AlertCircle className="w-4 h-4 flex-shrink-0" /> : <CheckCircle2 className="w-4 h-4 flex-shrink-0" />}
                <span>{feedback.text}</span>
              </div>
            )}
            <Button type="button" onClick={handleSubmit} theme={theme} variant="primary" className="w-full">
              {theme === 'bot' ? 'TRANSMIT_PACKET' : 'Send Message'}
            </Button>
          </div>
          <div className={`p-8 rounded-3xl border flex flex-col justify-center items-center text-center space-y-6 ${theme === 'bot' ? 'bg-black border-green-900' : (theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-900 border-slate-800')}`}>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              aria-label="Email Solution Developers"
              className={`w-16 h-16 rounded-full flex items-center justify-center mb-2 transition-transform hover:scale-105 ${theme === 'bot' ? 'bg-green-900/20 text-green-500' : 'bg-amber-600/10 text-amber-600'}`}
            >
              <Mail className="w-8 h-8" />
            </a>
            <div>
              <h3 className={`text-xl font-bold mb-1 ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>Direct Channel</h3>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className={`hover:underline ${theme === 'bot' ? 'text-green-700 font-mono hover:text-green-400' : 'text-slate-500 hover:text-amber-500'}`}
              >
                {CONTACT_EMAIL}
              </a>
            </div>
            <div className="flex gap-4">
              <a
                href={ORG_GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Solution Developers GitHub"
                title="Solution Developers on GitHub"
                className={iconBtnClass}
              >
                <Github className="w-5 h-5" />
              </a>
              <button
                type="button"
                onClick={() => setFeedback({ type: 'info', text: `Official X / Twitter handle coming soon. Reach us at ${CONTACT_EMAIL}.` })}
                aria-label="Solution Developers Twitter / X"
                title="Official X handle coming soon"
                className={iconBtnClass}
              >
                <Twitter className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setFeedback({ type: 'info', text: `Official LinkedIn page coming soon. Reach us at ${CONTACT_EMAIL}.` })}
                aria-label="Solution Developers LinkedIn"
                title="Official LinkedIn page coming soon"
                className={iconBtnClass}
              >
                <Linkedin className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
