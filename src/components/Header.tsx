import { Bell, Settings } from 'lucide-react';
import type { TopicId } from '../types/news';

interface HeaderProps {
  onNavigateHome: () => void;
  onNavigateExplore: () => void;
  onSelectTopic: (topic: TopicId) => void;
  onOpenAlerts: () => void;
  onOpenSettings: () => void;
  activeTopic: TopicId;
  isExploreActive: boolean;
  unreadAlertsCount: number;
}

export function Header({
  onNavigateHome,
  onNavigateExplore,
  onSelectTopic,
  onOpenAlerts,
  onOpenSettings,
  activeTopic,
  isExploreActive,
  unreadAlertsCount,
}: HeaderProps) {
  const navItems: {
    label: string;
    topic?: TopicId;
    isHome?: boolean;
    isExplore?: boolean;
  }[] = [
    { label: 'Top Stories', isHome: true },
    { label: 'Explore', isExplore: true },
    { label: 'World', topic: 'world' },
    { label: 'Sports', topic: 'sports' },
  ];

  return (
    <header className="border-b border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0B0F17]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHome();
          }}
          className="font-serif text-2xl font-bold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#60A5FA]"
        >
          Onyx News
        </a>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          {navItems.map((item) => {
            const isActive = item.isExplore
              ? isExploreActive
              : item.isHome
                ? !isExploreActive && activeTopic === 'all'
                : activeTopic === item.topic;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (item.isHome) {
                    onNavigateHome();
                  } else if (item.isExplore) {
                    onNavigateExplore();
                  } else if (item.topic) {
                    onSelectTopic(item.topic);
                  }
                }}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#60A5FA] ${
                  isActive
                    ? 'border-[#2563EB] text-slate-950 dark:border-[#3B82F6] dark:text-white font-semibold'
                    : 'border-transparent hover:text-slate-950 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Alerts & Settings actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAlerts}
            aria-label={
              unreadAlertsCount > 0
                ? `Breaking news alerts (${unreadAlertsCount} unread)`
                : 'Breaking news alerts'
            }
            title="Breaking news notifications"
            className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] px-3 py-2 text-xs font-semibold rounded-full border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-offset-[#0B0F17] ${
              unreadAlertsCount > 0
                ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/60'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#131924] dark:text-slate-200 dark:hover:border-slate-700'
            }`}
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline tabular-nums">
              {unreadAlertsCount > 0 ? `Alerts (${unreadAlertsCount})` : 'Alerts'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            title="Settings"
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131924] hover:border-slate-300 dark:hover:border-slate-700 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-offset-[#0B0F17]"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
}
