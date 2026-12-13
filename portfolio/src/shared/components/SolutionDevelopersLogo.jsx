import React, { useState } from 'react';

export const SolutionDevelopersLogo = ({ className }) => {
  const [logoSrc, setLogoSrc] = useState('/images/soluperslogo.png');

  const handleError = () => {
    if (logoSrc === '/images/soluperslogo.png') {
      setLogoSrc('/soluperslogo.png');
    }
  };

  return (
    <img
      src={logoSrc}
      alt="Solution Developers Logo"
      className={className}
      onError={handleError}
    />
  );
};
