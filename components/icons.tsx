
import React from 'react';

export const ArmIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg width="60" height="60" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
    <path d="M17 14V17.5C17 20.5 14.5 23 11.5 23C8.5 23 6 20.5 6 17.5V14H4V17.5C4 21.64 7.36 25 11.5 25C15.64 25 19 21.64 19 17.5V14H17Z" fill="#06b6d4"/>
    <path d="M12 7C10.9 7 10 7.9 10 9V14H14V9C14 7.9 13.1 7 12 7Z" fill="#06b6d4"/>
    <path d="M11.5 2C8.48 2 6 4.48 6 7.5V11H17V7.5C17 4.48 14.52 2 11.5 2Z" fill="#06b6d4"/>
  </svg>
);

export const InfoIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="16" x2="12" y2="12"></line>
        <line x1="12" y1="8" x2="12.01" y2="8"></line>
    </svg>
);

export const CloseIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
);
