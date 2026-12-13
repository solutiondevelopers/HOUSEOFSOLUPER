import React from 'react';

export const Button = ({ children, variant = 'primary', icon: Icon, theme, className = "", onClick, ...props }) => {
  const baseStyles = "relative px-6 py-3 font-bold transition-all duration-300 ease-out flex items-center justify-center gap-2 group cursor-pointer active:scale-95 focus:outline-none tracking-wide overflow-hidden";

  const lightStyles = {
    primary: "bg-slate-900 text-white rounded-xl shadow-[0_10px_20px_-5px_rgba(15,23,42,0.3)] hover:shadow-[0_20px_30px_-5px_rgba(15,23,42,0.4)] hover:-translate-y-1",
    secondary: "bg-white text-slate-700 border border-slate-200 rounded-xl shadow-sm hover:border-amber-500 hover:text-amber-600 hover:shadow-lg",
    outline: "border-2 border-slate-300 text-slate-600 hover:border-amber-600 hover:text-amber-600 rounded-lg bg-transparent"
  };

  const darkStyles = {
    primary: "bg-gradient-to-r from-amber-600 to-yellow-500 text-white rounded-xl shadow-[0_0_20px_rgba(245,158,11,0.5)] hover:shadow-[0_0_35px_rgba(245,158,11,0.8)] border border-white/10 hover:-translate-y-1",
    secondary: "bg-slate-800/80 backdrop-blur-md text-white border border-slate-700 rounded-xl hover:bg-slate-700 hover:border-yellow-500 hover:shadow-[0_0_15px_rgba(245,158,11,0.3)]",
    outline: "border-2 border-slate-600 text-slate-400 hover:border-white hover:text-white rounded-lg bg-transparent"
  };

  const botStyles = {
    primary: "bg-green-500 text-black border-2 border-green-400 rounded-none uppercase font-mono shadow-[0_0_15px_rgba(34,197,94,0.6)] hover:bg-green-400 hover:shadow-[0_0_30px_rgba(34,197,94,1)]",
    secondary: "bg-black text-green-500 border-2 border-green-800 rounded-none font-mono uppercase hover:border-green-500 hover:text-green-400 hover:shadow-[inset_0_0_15px_rgba(34,197,94,0.4)]",
    outline: "border border-green-800 text-green-800 hover:text-green-500 hover:border-green-500 rounded-none font-mono uppercase bg-transparent"
  };

  let styles = lightStyles;
  if (theme === 'dark') styles = darkStyles;
  if (theme === 'bot') styles = botStyles;

  let selectedStyle = variant === 'primary' ? styles.primary : (variant === 'secondary' ? styles.secondary : styles.outline);

  return (
    <button className={`${baseStyles} ${selectedStyle} ${className}`} onClick={onClick} {...props}>
      {(theme !== 'bot' && variant === 'primary') && (
        <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-[shimmer_1s_infinite]" />
      )}

      {theme === 'bot' && (
        <span className="absolute inset-0 bg-green-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
      )}

      <span className="relative z-10 flex items-center gap-2">
        {children}
        {Icon && <Icon className={`w-4 h-4 transition-transform duration-300 group-hover:translate-x-1`} />}
      </span>
    </button>
  );
};
