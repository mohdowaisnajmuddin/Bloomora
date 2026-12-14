import { useId } from 'react';

interface BloomoraLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BloomoraLogo({ size = 'md', className = '' }: BloomoraLogoProps) {
  const gradId = useId();

  const iconSize = size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-7 h-7' : 'w-6 h-6';
  const textSize =
    size === 'sm'
      ? 'text-lg'
      : size === 'lg'
      ? 'text-2xl sm:text-3xl'
      : 'text-xl sm:text-2xl';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E8C6F5" />
            <stop offset="55%" stopColor="#9671C7" />
            <stop offset="100%" stopColor="#4169E1" />
          </linearGradient>
        </defs>
        {/* Minimalist orbital arc */}
        <path
          d="M6.5 22.5C4.2 18.2 5.4 11.8 9.8 8.2C14.1 4.7 20.4 5.0 24.4 8.7"
          stroke={`url(#${gradId})`}
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.85"
        />
        {/* Four-point celestial star */}
        <path
          d="M16 5.5L17.9 13.4L25.5 16L17.9 18.6L16 26.5L14.1 18.6L6.5 16L14.1 13.4L16 5.5Z"
          fill={`url(#${gradId})`}
        />
        <circle cx="24.5" cy="9.5" r="1.25" fill="#E8C6F5" />
      </svg>
      <span className={`font-display ${textSize} font-semibold tracking-tight text-white`}>
        Bloomora
      </span>
    </span>
  );
}
