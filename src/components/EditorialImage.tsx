import { useEffect, useState } from 'react';
import type { TopicId } from '../types/news';
import deskCultureImg from '../assets/images/desk_culture_1795894788821.jpg';
import deskEconomyImg from '../assets/images/desk_economy_1795894787001.jpg';
import deskScienceImg from '../assets/images/desk_science_1795894787929.jpg';
import deskSportsImg from '../assets/images/desk_sports_1795894787158.jpg';
import deskTechnologyImg from '../assets/images/desk_technology_1795894786838.jpg';
import deskWorldImg from '../assets/images/desk_world_1795894786395.jpg';

const DESK_ILLUSTRATIONS: Record<TopicId, string> = {
  all: deskWorldImg,
  world: deskWorldImg,
  economy: deskEconomyImg,
  technology: deskTechnologyImg,
  sports: deskSportsImg,
  science: deskScienceImg,
  health: deskScienceImg,
  culture: deskCultureImg,
  opinion: deskCultureImg,
};

interface EditorialImageProps {
  src?: string;
  alt: string;
  sourceName?: string;
  topic?: TopicId;
  aspectClass?: string;
  className?: string;
  priority?: boolean;
  compact?: boolean;
}

export function EditorialImage({
  src,
  alt,
  sourceName,
  topic = 'world',
  aspectClass = 'aspect-[4/3]',
  className = '',
  priority = false,
  compact = false,
}: EditorialImageProps) {
  const [hasError, setHasError] = useState(false);
  const [fallbackError, setFallbackError] = useState(false);

  useEffect(() => {
    setHasError(false);
    setFallbackError(false);
  }, [src, topic]);

  const showDeskIllustration = !src || hasError;
  const deskArtSrc = DESK_ILLUSTRATIONS[topic] ?? deskWorldImg;

  if (showDeskIllustration && fallbackError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative overflow-hidden flex items-center justify-center bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-[#182030] dark:to-slate-900 ${aspectClass} ${className}`}
      >
        <span
          className={`font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 text-center select-none line-clamp-2 ${
            compact ? 'text-[10px] px-2 leading-tight' : 'text-xs px-4'
          }`}
        >
          {sourceName || 'Onyx News'}
        </span>
      </div>
    );
  }

  if (showDeskIllustration) {
    return (
      <div
        className={`relative overflow-hidden bg-slate-900 dark:bg-[#131924] ${aspectClass} ${className}`}
      >
        <img
          src={deskArtSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          onError={() => {
            setFallbackError(true);
          }}
          className="w-full h-full object-cover scale-[1.06] transition-transform duration-300 ease-out group-hover:scale-[1.09]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent pointer-events-none"
        />
        <span
          className={`absolute bottom-2 left-2.5 px-2 py-0.5 rounded-full bg-slate-950/75 text-white/95 font-semibold uppercase tracking-wider backdrop-blur-xs select-none truncate max-w-[85%] ${
            compact ? 'text-[9px]' : 'text-[10px]'
          }`}
        >
          {sourceName || 'Onyx News'}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-slate-100 dark:bg-[#1A2232] ${aspectClass} ${className}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        onError={() => {
          setHasError(true);
        }}
        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
