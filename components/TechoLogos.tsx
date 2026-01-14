import React from 'react';

// Normalized Path for 100x100 ViewBox
// Simple House/Arrow shape: Triangle roof, rectangular base
const HOUSE_PATH = "M50 5 L5 50 H22 V95 H78 V50 H95 L50 5 Z";

export const TechoIsotype: React.FC<{ className?: string }> = ({ className }) => (
  <svg 
    viewBox="0 0 100 100" 
    fill="currentColor" 
    className={className} 
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d={HOUSE_PATH} />
  </svg>
);

export const TechoLogo: React.FC<{ className?: string }> = ({ className }) => (
  <svg 
    viewBox="0 0 340 100" 
    fill="currentColor" 
    className={className} 
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* Icon on the left */}
    <path d={HOUSE_PATH} />
    
    {/* Text "TECHO" next to it */}
    <text 
      x="110" 
      y="78" 
      fontFamily="Arial, Helvetica, sans-serif" 
      fontWeight="900" 
      fontSize="85" 
      letterSpacing="-3"
    >
      TECHO
    </text>
  </svg>
);
