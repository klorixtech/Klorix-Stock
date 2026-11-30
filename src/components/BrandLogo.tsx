import { useState } from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  className?: string;
}

export function BrandLogo({ size = 'md', onClick, className = '' }: BrandLogoProps) {
  const [imgError, setImgError] = useState(false);

  const boxSizes = {
    sm: 'w-8 h-8',
    md: 'w-9 h-9',
    lg: 'w-11 h-11',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-xl',
  };

  const inner = (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      {!imgError ? (
        <img
          src="/logo.png"
          alt="Klorix Stock Logo"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`${boxSizes[size]} object-contain rounded-lg shrink-0`}
        />
      ) : (
        <span
          className={`${boxSizes[size]} rounded-lg bg-gradient-to-br from-slate-200 via-sky-400 to-blue-600 text-slate-950 font-extrabold flex items-center justify-center text-sm shrink-0`}
        >
          K
        </span>
      )}
      <span className={`${textSizes[size]} font-bold tracking-tight text-white`}>
        Klorix <span className="text-sky-400">Stock</span>
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-lg cursor-pointer"
      >
        {inner}
      </button>
    );
  }

  return inner;
}
