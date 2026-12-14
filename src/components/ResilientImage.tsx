import { Sparkles } from 'lucide-react';
import { useState } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
  sizes?: string;
  fallbackTitle?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  eager = false,
  sizes = '(max-width: 768px) 100vw, 50vw',
  fallbackTitle = 'Bloomora GalaxyGlow',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#100B21] via-[#1B123A] to-[#080611] text-[#C9BDD9] p-6 text-center ${className}`}
      >
        <Sparkles className="w-8 h-8 text-[#9671C7]" aria-hidden="true" />
        <span className="text-xs font-medium tracking-wide text-[#C9BDD9]">{fallbackTitle}</span>
      </div>
    );
  }

  const isLocalWebp = src.startsWith('/src/assets/images/webp/') && src.endsWith('.webp') && !src.endsWith('-sm.webp');
  const smallVariant = isLocalWebp ? src.replace(/\.webp$/, '-sm.webp') : undefined;

  return (
    <img
      src={src}
      srcSet={smallVariant ? `${smallVariant} 768w, ${src} 1400w` : undefined}
      sizes={smallVariant ? sizes : undefined}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding={eager ? 'sync' : 'async'}
      fetchPriority={eager ? 'high' : 'auto'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
