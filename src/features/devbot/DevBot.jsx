import React, { useState } from 'react';
import { Bot, X, Send, MessageSquare } from 'lucide-react';

export const DevBot = ({ theme }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([{ type: 'bot', text: 'Hello! I am DevBot. How can I assist you today?' }]);
  const [input, setInput] = useState("");

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages(prev => [...prev, { type: 'user', text: input }]);
    setInput("");
    setTimeout(() => {
      let botText = "I'm focusing on the code right now. Try Domain Mentor on the bottom-left or contact the team below!";
      if (input.toLowerCase().includes('hire') || input.toLowerCase().includes('contact')) botText = "You can reach us via the Contact form below or email us directly at hello@solutiondevelopers.com";
      else if (input.toLowerCase().includes('tech')) botText = "We specialize in React, Node.js, Python, Go, and Cloud Native technologies.";
      setMessages(prev => [...prev, { type: 'bot', text: botText }]);
    }, 800);
  };

  const containerClass = theme === 'bot' ? 'bg-black border-green-500' : (theme === 'light' ? 'bg-white border-slate-200 shadow-xl' : 'bg-slate-900 border-slate-700 shadow-xl');
  const textClass = theme === 'bot' ? 'text-green-500 font-mono' : (theme === 'light' ? 'text-slate-800' : 'text-white');

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {isOpen && (
        <div className={`mb-4 w-80 h-96 rounded-2xl border flex flex-col overflow-hidden ${containerClass}`}>
          <div className={`p-4 border-b flex justify-between items-center ${theme === 'bot' ? 'border-green-800 bg-green-900/20' : 'border-slate-700/50 bg-slate-800/50'}`}>
            <span className={`font-bold flex items-center gap-2 ${textClass}`}><Bot className="w-5 h-5" /> DevBot AI</span>
            <button onClick={() => setIsOpen(false)} className={textClass}><X className="w-4 h-4" /></button>
          </div>
          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-3 rounded-xl text-sm ${msg.type === 'user' ? (theme === 'bot' ? 'bg-green-900/50 text-green-400 border border-green-700' : 'bg-amber-600 text-white') : (theme === 'bot' ? 'bg-black border border-green-800 text-green-500' : (theme === 'light' ? 'bg-slate-100 text-slate-700' : 'bg-slate-800 text-slate-300'))}`}>{msg.text}</div>
              </div>
            ))}
          </div>
          <div className="p-3 border-t border-slate-700/50 flex gap-2">
            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleSend()} placeholder="Type a message..." className={`flex-1 bg-transparent border-none outline-none text-sm ${textClass}`} />
            <button onClick={handleSend} className={theme === 'bot' ? 'text-green-500' : 'text-amber-500'}><Send className="w-4 h-4" /></button>
          </div>
        </div>
      )}
      <button onClick={() => setIsOpen(!isOpen)} className={`p-4 rounded-full shadow-lg transition-transform hover:scale-110 ${theme === 'bot' ? 'bg-black border border-green-500 text-green-500' : 'bg-amber-600 text-white'}`}>
        {isOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
      </button>
    </div>
  );
};
