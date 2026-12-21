import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { SCHOOL_ASSETS } from '../lib/constants';

interface SchoolLogoProps {
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  alt?: string;
}

const SIZE_MAP = {
  sm: 'w-9 h-9 rounded-lg',
  md: 'w-12 h-12 rounded-xl',
  lg: 'w-16 h-16 rounded-2xl',
  xl: 'w-24 h-24 rounded-2xl',
};

export const SchoolLogo: React.FC<SchoolLogoProps> = ({
  src,
  size = 'md',
  className = '',
  alt = 'Logo SDIT/SMPIT Cahaya Qurani',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${SIZE_MAP[size]} bg-gradient-to-br from-[#0B1E40] to-[#1D63FF] text-[#F5C518] flex items-center justify-center shrink-0 ring-1 ring-[#F5C518]/40 ${className}`}
        aria-label={alt}
      >
        <BookOpen className={size === 'sm' ? 'w-5 h-5' : size === 'xl' ? 'w-11 h-11' : 'w-6 h-6'} />
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_MAP[size]} bg-white overflow-hidden shrink-0 ring-1 ring-[#0B1E40]/10 shadow-sm p-0.5 ${className}`}
    >
      <img
        src={src || SCHOOL_ASSETS.logo}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain rounded-[inherit]"
      />
    </div>
  );
};
