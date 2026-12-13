import React, { useState } from 'react';

export const AuthPage = ({ theme }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', roleCode: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    alert(isLogin ? "Authenticating Soluper..." : "Registering new Soluper request...");
  };

  return (
    <section className="min-h-screen pt-32 pb-24 flex items-center justify-center bg-transparent relative z-10 px-6">
      <div className={`w-full max-w-md p-8 backdrop-blur-md border transition-all duration-500 ${theme === 'bot'
        ? 'bg-black/90 border-green-900 rounded-none shadow-[0_0_30px_rgba(34,197,94,0.15)]'
        : (theme === 'light' ? 'bg-white/95 rounded-3xl border-slate-200 shadow-2xl' : 'bg-slate-900/95 rounded-3xl border-slate-800 shadow-2xl')
        }`}>
        <div className="text-center mb-8">
          <img
            src="/my-logo.png"
            alt="Solution Developers"
            className="w-16 h-16 object-contain mx-auto mb-4"
          />
          <h2 className={`text-2xl font-bold uppercase tracking-wider ${theme === 'bot' ? 'text-green-400 font-mono' : (theme === 'light' ? 'text-slate-900' : 'text-white')}`}>
            {isLogin ? "Soluper Portal" : "Join the Syndicate"}
          </h2>
          <p className={`text-xs mt-2 ${theme === 'bot' ? 'text-green-800 font-mono' : 'text-slate-500'}`}>
            {isLogin ? "Authenticate to access terminal core" : "Submit registry for new membership protocol"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {!isLogin && (
            <div>
              <label className={`block text-xs uppercase tracking-widest font-bold mb-2 ${theme === 'bot' ? 'text-green-700' : 'text-slate-400'}`}>Full Name</label>
              <input
                type="text"
                required
                className={`w-full px-4 py-3 text-sm focus:outline-none transition-colors bg-transparent border ${theme === 'bot'
                  ? 'border-green-800 text-green-400 rounded-none focus:border-green-500 font-mono'
                  : (theme === 'light' ? 'border-slate-200 text-slate-900 rounded-xl focus:border-amber-500' : 'border-slate-800 text-white rounded-xl focus:border-amber-500')
                  }`}
                placeholder="Enter full name..."
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
          )}

          <div>
            <label className={`block text-xs uppercase tracking-widest font-bold mb-2 ${theme === 'bot' ? 'text-green-700' : 'text-slate-400'}`}>Soluper Email</label>
            <input
              type="email"
              required
              className={`w-full px-4 py-3 text-sm focus:outline-none transition-colors bg-transparent border ${theme === 'bot'
                ? 'border-green-800 text-green-400 rounded-none focus:border-green-500 font-mono'
                : (theme === 'light' ? 'border-slate-200 text-slate-900 rounded-xl focus:border-amber-500' : 'border-slate-800 text-white rounded-xl focus:border-amber-500')
                }`}
              placeholder="name@solutiondevelopers.org"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <div>
            <label className={`block text-xs uppercase tracking-widest font-bold mb-2 ${theme === 'bot' ? 'text-green-700' : 'text-slate-400'}`}>Security Key</label>
            <input
              type="password"
              required
              className={`w-full px-4 py-3 text-sm focus:outline-none transition-colors bg-transparent border ${theme === 'bot'
                ? 'border-green-800 text-green-400 rounded-none focus:border-green-500 font-mono'
                : (theme === 'light' ? 'border-slate-200 text-slate-900 rounded-xl focus:border-amber-500' : 'border-slate-800 text-white rounded-xl focus:border-amber-500')
                }`}
              placeholder="••••••••"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            />
          </div>

          {!isLogin && (
            <div>
              <label className={`block text-xs uppercase tracking-widest font-bold mb-2 ${theme === 'bot' ? 'text-green-700' : 'text-slate-400'}`}>Syndicate Role Invitation Code</label>
              <input
                type="text"
                className={`w-full px-4 py-3 text-sm focus:outline-none transition-colors bg-transparent border ${theme === 'bot'
                  ? 'border-green-800 text-green-400 rounded-none focus:border-green-500 font-mono'
                  : (theme === 'light' ? 'border-slate-200 text-slate-900 rounded-xl focus:border-amber-500' : 'border-slate-800 text-white rounded-xl focus:border-amber-500')
                  }`}
                placeholder="INV-XXXX-2025"
                value={formData.roleCode}
                onChange={(e) => setFormData({ ...formData, roleCode: e.target.value })}
              />
            </div>
          )}

          <button
            type="submit"
            className={`w-full py-3.5 mt-2 text-xs font-bold uppercase tracking-wider transition-all duration-300 hover:scale-[1.02] active:scale-95 ${theme === 'bot'
              ? 'bg-green-500 text-black font-mono border-none hover:shadow-[0_0_15px_rgba(34,197,94,0.4)]'
              : 'bg-amber-600 hover:bg-amber-500 text-white rounded-xl shadow-lg shadow-amber-500/20'
              }`}
          >
            {isLogin ? "Execute Protocol" : "Initialize Registry"}
          </button>
        </form>

        <div className="mt-6 text-center border-t border-slate-800/20 pt-4">
          <button
            onClick={() => setIsLogin(!isLogin)}
            className={`text-xs underline hover:text-amber-500 transition-colors ${theme === 'bot' ? 'text-green-700 hover:text-green-400 font-mono' : 'text-slate-400'
              }`}
          >
            {isLogin ? "Request Membership Protocol (Sign Up)" : "Access Existing Portal (Sign In)"}
          </button>
        </div>
      </div>
    </section>
  );
};
