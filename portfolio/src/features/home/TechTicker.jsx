import React from 'react';
import { Atom, Server, Terminal, Cloud, Box, Layers, Code2, Shield, Brain, Palette, Zap, Database } from 'lucide-react';

export const TechTicker = ({ theme }) => {
  const techItems = [
    { name: "React", icon: Atom },
    { name: "Node.js", icon: Server },
    { name: "Python", icon: Terminal },
    { name: "AWS", icon: Cloud },
    { name: "Docker", icon: Box },
    { name: "Kubernetes", icon: Layers },
    { name: "Go", icon: Code2 },
    { name: "Rust", icon: Shield },
    { name: "TensorFlow", icon: Brain },
    { name: "Figma", icon: Palette },
    { name: "Next.js", icon: Zap },
    { name: "GraphQL", icon: Database }
  ];

  return (
    <div className={`w-full py-6 overflow-hidden border-y backdrop-blur-sm ${theme === 'bot' ? 'bg-black/50 border-green-900' : (theme === 'light' ? 'bg-white/50 border-slate-200' : 'bg-slate-900/50 border-slate-800')}`}>
      <div className="flex animate-marquee whitespace-nowrap">
        {[...techItems, ...techItems, ...techItems].map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={i} className="mx-8 flex items-center gap-2 group">
              <Icon className={`w-6 h-6 ${theme === 'bot' ? 'text-green-500' : (theme === 'light' ? 'text-amber-600' : 'text-amber-400')} transition-transform group-hover:scale-110`} />
              <span className={`text-lg font-bold uppercase tracking-wider ${theme === 'bot' ? 'text-green-500/70 font-mono' : (theme === 'light' ? 'text-slate-500' : 'text-slate-400')}`}>
                {item.name}
              </span>
              <span className={`text-xs ml-2 ${theme === 'bot' ? 'text-green-900' : 'text-slate-700/20'}`}>•</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
