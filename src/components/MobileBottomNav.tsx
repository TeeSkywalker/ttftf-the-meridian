import { Bookmark, Compass, Home } from 'lucide-react';

interface MobileBottomNavProps {
  showSavedOnly: boolean;
  isArticleOpen: boolean;
  isExploreActive: boolean;
  savedCount: number;
  onNavigateHome: () => void;
  onNavigateExplore: () => void;
  onToggleSaved: () => void;
}

export function MobileBottomNav({
  showSavedOnly,
  isArticleOpen,
  isExploreActive,
  savedCount,
  onNavigateHome,
  onNavigateExplore,
  onToggleSaved,
}: MobileBottomNavProps) {
  const isExploreTabActive = isExploreActive && !showSavedOnly && !isArticleOpen;
  const isSavedTabActive = showSavedOnly && !isArticleOpen;
  const isHomeTabActive =
    !isExploreTabActive && !isSavedTabActive && !isArticleOpen;

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0B0F17]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800/80 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-3 h-[60px]">
        <button
          type="button"
          onClick={onNavigateHome}
          aria-current={isHomeTabActive ? 'page' : undefined}
          className={`relative min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#60A5FA] ${
            isHomeTabActive
              ? 'text-[#2563EB] dark:text-[#60A5FA]'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
          }`}
        >
          {isHomeTabActive && (
            <span
              aria-hidden="true"
              className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2.5px] rounded-full bg-[#2563EB] dark:bg-[#3B82F6]"
            />
          )}
          <Home className="w-5 h-5" strokeWidth={isHomeTabActive ? 2.25 : 1.75} aria-hidden="true" />
          <span className="text-[11px] font-semibold tracking-tight leading-none whitespace-nowrap">
            Home
          </span>
        </button>

        <button
          type="button"
          onClick={onNavigateExplore}
          aria-current={isExploreTabActive ? 'page' : undefined}
          className={`relative min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#60A5FA] ${
            isExploreTabActive
              ? 'text-[#2563EB] dark:text-[#60A5FA]'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
          }`}
        >
          {isExploreTabActive && (
            <span
              aria-hidden="true"
              className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2.5px] rounded-full bg-[#2563EB] dark:bg-[#3B82F6]"
            />
          )}
          <Compass className="w-5 h-5" strokeWidth={isExploreTabActive ? 2.25 : 1.75} aria-hidden="true" />
          <span className="text-[11px] font-semibold tracking-tight leading-none whitespace-nowrap">
            Explore
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleSaved}
          aria-current={isSavedTabActive ? 'page' : undefined}
          className={`relative min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#60A5FA] ${
            isSavedTabActive
              ? 'text-[#2563EB] dark:text-[#60A5FA]'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
          }`}
        >
          {isSavedTabActive && (
            <span
              aria-hidden="true"
              className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2.5px] rounded-full bg-[#2563EB] dark:bg-[#3B82F6]"
            />
          )}
          <Bookmark
            className="w-5 h-5"
            strokeWidth={isSavedTabActive ? 2.25 : 1.75}
            fill={isSavedTabActive ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
          <span className="text-[11px] font-semibold tracking-tight leading-none whitespace-nowrap tabular-nums">
            {savedCount > 0 ? `Saved (${savedCount})` : 'Saved'}
          </span>
        </button>
      </div>
    </nav>
  );
}
