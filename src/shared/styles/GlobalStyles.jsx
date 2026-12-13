import React from 'react';

export const GlobalStyles = ({ theme }) => {
  const scrollColor = theme === 'bot' ? '#22c55e' : (theme === 'light' ? '#d97706' : '#f59e0b');
  const trackColor = theme === 'bot' ? '#000000' : (theme === 'light' ? '#f1f5f9' : '#0f172a');

  return (
    <style>{`
      ::-webkit-scrollbar {
        width: 8px;
      }
      ::-webkit-scrollbar-track {
        background: ${trackColor}; 
      }
      ::-webkit-scrollbar-thumb {
        background: ${scrollColor}; 
        border-radius: 4px;
      }
      ::-webkit-scrollbar-thumb:hover {
        background: ${theme === 'bot' ? '#16a34a' : '#d97706'}; 
      }
      .no-scrollbar::-webkit-scrollbar {
        display: none;
      }
      .no-scrollbar {
        -ms-overflow-style: none;
        scrollbar-width: none;
      }
      
      @keyframes gradient-x {
        0%, 100% {
          background-size: 200% 200%;
          background-position: left center;
        }
        50% {
          background-size: 200% 200%;
          background-position: right center;
        }
      }
      .animate-gradient-x {
        animation: gradient-x 3s ease infinite;
      }
      
      @keyframes marquee {
        0% { transform: translateX(0); }
        100% { transform: translateX(-50%); }
      }
      .animate-marquee {
        animation: marquee 30s linear infinite;
      }
      
      .perspective-1000 {
        perspective: 1000px;
      }
      .preserve-3d {
        transform-style: preserve-3d;
      }
      
      /* 3D Rotation Animation for Founders Note */
      @keyframes spin-3d {
        from { transform: rotateY(0deg); }
        to { transform: rotateY(-360deg); }
      }
      .animate-spin-3d {
        animation: spin-3d 25s linear infinite;
      }
      .pause-on-hover:hover {
        animation-play-state: paused;
      }
      .backface-hidden {
        backface-visibility: hidden;
        -webkit-backface-visibility: hidden;
      }
      
      /* New Shimmer Animation for Loading Bar */
      @keyframes shimmer {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(100%); }
      }

      /* Radar Pulse Animation for Collabs */
      @keyframes radar-pulse {
        0% { transform: scale(1); opacity: 0.8; }
        100% { transform: scale(2); opacity: 0; }
      }
      .animate-radar {
        animation: radar-pulse 2s infinite ease-out;
      }
    `}</style>
  );
};
