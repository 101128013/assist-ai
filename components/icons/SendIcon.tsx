
import React from 'react';

interface IconProps {
  className?: string;
}

export const SendIcon: React.FC<IconProps> = ({ className }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 20 20" 
    fill="currentColor" 
    className={className}
    width="20"
    height="20"
    >
    <path d="M3.105 3.105a.75.75 0 01.815-.356L18.84 9.25a.75.75 0 010 1.5l-14.92 6.5a.75.75 0 01-1.17-.816L4.991 10 3.105 3.105z" />
  </svg>
);
