import { useState } from 'react';

interface OnyxLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<OnyxLogoProps['size']>, string> = {
  sm: 'w-12 h-12 rounded-xl',
  md: 'w-16 h-16 rounded-2xl',
  lg: 'w-20 h-20 rounded-2xl',
};

export function OnyxLogo({ size = 'lg', className = '' }: OnyxLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`${SIZE_CLASSES[size]} overflow-hidden bg-[#131924] border border-slate-700/70 shadow-lg flex items-center justify-center shrink-0 ${className}`}
    >
      {!imgFailed ? (
        <img
          src="/pwa-512x512.png"
          alt="Onyx News logo"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <svg
          viewBox="0 0 64 64"
          className="w-full h-full"
          role="img"
          aria-label="Onyx News logo"
        >
          <rect width="64" height="64" rx="14" fill="#0B0F17" />
          <rect
            x="6"
            y="6"
            width="52"
            height="52"
            rx="10"
            fill="none"
            stroke="#3B82F6"
            strokeOpacity="0.45"
            strokeWidth="2"
          />
          <text
            x="32"
            y="40"
            textAnchor="middle"
            fill="#F8FAFC"
            fontFamily="Georgia, serif"
            fontWeight="700"
            fontSize="24"
          >
            ON
          </text>
        </svg>
      )}
    </div>
  );
}
