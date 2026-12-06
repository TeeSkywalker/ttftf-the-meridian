import { Search, X } from 'lucide-react';
import { TOPIC_DESKS } from '../data/articles';
import type {
  NewsSourceOption,
  SourceId,
  TopicId,
} from '../types/news';
import { NewsChannelStrip } from './NewsChannelStrip';

interface EditionToolbarProps {
  isExploreActive: boolean;
  activeSource: SourceId;
  sources: NewsSourceOption[];
  onSelectSource: (source: SourceId) => void;
  activeTopic: TopicId;
  onSelectTopic: (topic: TopicId) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  showSavedOnly: boolean;
}

export function EditionToolbar({
  isExploreActive,
  activeSource,
  sources,
  onSelectSource,
  activeTopic,
  onSelectTopic,
  searchQuery,
  onSearchChange,
  showSavedOnly,
}: EditionToolbarProps) {
  if (!isExploreActive) {
    return null;
  }

  return (
    <section
      aria-label="Explore search, connected news sites, and topic desks"
      className="border-b border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0B0F17]"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pt-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white tracking-tight">
              Search Sources &amp; Desks
            </h1>

            <div className="relative w-full sm:w-80">
              <Search
                className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search news, topics, countries..."
                aria-label="Search articles by topic, country, headline, or author"
                className="w-full pl-9 pr-8 py-2 text-xs bg-slate-100 dark:bg-[#131924] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-transparent focus:bg-white dark:focus:bg-[#182030] focus:border-[#2563EB] dark:focus:border-[#3B82F6] rounded-full focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Connected News Sites Tile Strip directly beneath the Search Bar */}
          <NewsChannelStrip
            sources={sources}
            activeSource={activeSource}
            onSelectSource={onSelectSource}
          />

          {/* Topic Desks Tabs */}
          <div
            role="tablist"
            aria-label="Filter news by topic desk"
            className="flex items-center gap-1.5 py-2 overflow-x-auto no-scrollbar"
          >
            {TOPIC_DESKS.map((desk) => {
              const isSelected = activeTopic === desk.id && !showSavedOnly;
              return (
                <button
                  key={desk.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => onSelectTopic(desk.id)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#60A5FA] ${
                    isSelected
                      ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#131924]'
                  }`}
                >
                  {desk.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
