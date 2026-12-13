import React from 'react';
import { Star } from 'lucide-react';
import { Button } from '../../shared/components/Button';

export const SpotlightCard = ({ soluper, theme, onClick }) => (
  <div onClick={() => onClick(soluper)} className={`relative h-[26rem] overflow-hidden group cursor-pointer border ${theme === 'bot' ? 'rounded-none border-green-800 hover:border-green-500' : 'rounded-3xl border-transparent hover:border-white/20'}`}>
    {theme === 'bot' ? <div className="absolute inset-0 bg-black/80"><div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(34,197,94,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(34,197,94,0.1)_1px,transparent_1px)] bg-[size:20px_20px] opacity-20"></div></div> : <div className={`absolute inset-0 bg-gradient-to-br ${soluper.gradient} opacity-90 transition-opacity duration-300 ${soluper.status === 'Past' || soluper.status === 'Alumni' ? 'grayscale opacity-70' : ''}`}></div>}

    <img src={soluper.image} alt={soluper.name} className={`absolute right-[-20px] bottom-[-20px] w-64 h-64 object-cover transform group-hover:scale-110 group-hover:-rotate-2 transition-transform duration-500 opacity-80 mix-blend-overlay ${soluper.status === 'Past' || soluper.status === 'Alumni' ? 'grayscale' : ''}`} />

    <div className="absolute inset-0 p-8 flex flex-col justify-between z-10">
      <div className="flex justify-between items-start">
        <div className="flex gap-2">
          <span className={`px-3 py-1 backdrop-blur-md text-xs font-bold uppercase tracking-wider ${theme === 'bot' ? 'bg-green-900/50 text-green-400 border border-green-600 rounded-none' : 'bg-white/20 rounded-full text-white'}`}>Lead</span>
          {(soluper.status === 'Past' || soluper.status === 'Alumni') && (
            <span className={`px-3 py-1 backdrop-blur-md text-xs font-bold uppercase tracking-wider ${theme === 'bot' ? 'bg-gray-900/50 text-gray-400 border border-gray-600 rounded-none' : 'bg-black/40 rounded-full text-white/80'}`}>Past Soluper</span>
          )}
        </div>
        <div className={`p-2 transition-colors ${theme === 'bot' ? 'bg-green-900/30 text-green-400' : 'bg-white/10 rounded-full hover:bg-white/20'}`}><Star className={`w-5 h-5 ${theme === 'bot' ? 'text-green-500' : 'text-yellow-300 fill-yellow-300'}`} /></div>
      </div>
      <div>
        <h3 className={`text-3xl font-bold mb-1 ${theme === 'bot' ? 'text-green-400 font-mono' : 'text-white'}`}>{soluper.name}</h3>
        <p className={`font-medium mb-4 ${theme === 'bot' ? 'text-green-700 font-mono uppercase text-sm' : 'text-white/80'}`}>{soluper.role}</p>
        <div className="flex flex-wrap gap-2 mb-4">
          {soluper.skills.slice(0, 3).map((skill, i) => <span key={i} className={`text-xs font-semibold px-2 py-1 ${theme === 'bot' ? 'bg-green-900/20 text-green-500 border border-green-800 rounded-none font-mono' : 'bg-black/20 text-white/80 rounded'}`}>#{skill.name}</span>)}
        </div>
        <Button theme={theme} variant={theme === 'bot' ? 'outline' : 'secondary'} className="w-full text-center group-hover:bg-white group-hover:text-black">View Profile</Button>
      </div>
    </div>
  </div>
);
