import { ArrowLeft, ArrowRight, Bookmark, ChevronRight } from 'lucide-react';
import { TOPIC_DESKS } from '../data/articles';
import { useCurrentDateTime } from '../hooks/useCurrentDateTime';
import type {
  Article,
  CountryOption,
  NewsSourceOption,
  RegionId,
  RegionOption,
  SourceId,
  TopicId,
} from '../types/news';
import { cleanArticleText } from '../utils/cleanText';
import { EditorialImage } from './EditorialImage';
import { SportsScoreboard } from './SportsScoreboard';

interface FrontPageProps {
  articles: Article[];
  allArticles: Article[];
  activeRegion: RegionId;
  regions: RegionOption[];
  activeCountry: string;
  countries: CountryOption[];
  activeTopic: TopicId;
  activeSource: SourceId;
  sources: NewsSourceOption[];
  isLoadingLive: boolean;
  liveError: string | null;
  lastFetchedLabel: string | null;
  searchQuery: string;
  showSavedOnly: boolean;
  isExploreActive?: boolean;
  pastWeekArticles?: Article[];
  pastWeekDays?: { dateKey: string; label: string; shortPublished: string }[];
  selectedPastWeekDay?: string;
  isPastWeekActive?: boolean;
  isLoadingPastWeek?: boolean;
  savedIds: string[];
  onOpenArticle: (articleId: string) => void;
  onToggleSave: (articleId: string) => void;
  onSelectTopic: (topic: TopicId) => void;
  onSelectRegion: (region: RegionId) => void;
  onSelectSource: (source: SourceId) => void;
  onRetryLive: () => void;
  onResetFilters: () => void;
  onOpenPastWeek?: () => void;
  onSelectPastWeekDay?: (dayKey: string) => void;
  onBackFromPastWeek?: () => void;
}

export function FrontPage({
  articles,
  allArticles,
  activeRegion,
  regions,
  activeCountry,
  countries,
  activeTopic,
  activeSource,
  sources,
  isLoadingLive,
  liveError,
  lastFetchedLabel,
  searchQuery,
  showSavedOnly,
  isExploreActive = false,
  pastWeekArticles = [],
  pastWeekDays = [],
  selectedPastWeekDay = 'all',
  isPastWeekActive = false,
  isLoadingPastWeek = false,
  savedIds,
  onOpenArticle,
  onToggleSave,
  onSelectTopic,
  onSelectRegion,
  onSelectSource,
  onRetryLive,
  onResetFilters,
  onOpenPastWeek,
  onSelectPastWeekDay,
  onBackFromPastWeek,
}: FrontPageProps) {
  const { fullDateLabel, compactDayDateLabel, timeLabel } = useCurrentDateTime();

  const activeRegionLabel =
    activeRegion === 'all'
      ? 'All Regions'
      : regions.find((r) => r.id === activeRegion)?.label ?? 'International';
  const activeCountryLabel =
    countries.find((c) => c.code === activeCountry)?.label ?? 'All Countries';

  const isFilteredView =
    activeTopic !== 'all' ||
    activeSource !== 'all' ||
    activeCountry !== 'all' ||
    searchQuery.trim().length > 0 ||
    showSavedOnly;

  const showGridBrowseView = isExploreActive || isFilteredView;

  // Dedicated Past Week Archive Page
  if (isPastWeekActive) {
    const selectedDayMeta = pastWeekDays.find((d) => d.dateKey === selectedPastWeekDay);
    const displayedPastWeekArticles =
      selectedPastWeekDay === 'all'
        ? pastWeekArticles
        : pastWeekArticles.filter(
            (a) =>
              a.archiveDateKey === selectedPastWeekDay ||
              (selectedDayMeta && a.publishedAt === selectedDayMeta.shortPublished)
          );

    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="pb-3 mb-3 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white headline-balance">
            Past Week
          </h1>
          {onBackFromPastWeek && (
            <button
              type="button"
              onClick={onBackFromPastWeek}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] hover:border-slate-300 dark:hover:border-slate-700 rounded-full transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
          )}
        </div>

        {/* 7-Day Filter Pills */}
        {pastWeekDays.length > 0 && onSelectPastWeekDay && (
          <div
            role="tablist"
            aria-label="Filter past week stories by day"
            className="flex items-center gap-1.5 pb-3 overflow-x-auto no-scrollbar"
          >
            <button
              role="tab"
              type="button"
              aria-selected={selectedPastWeekDay === 'all'}
              onClick={() => onSelectPastWeekDay('all')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedPastWeekDay === 'all'
                  ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300 bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              All 7 Days
            </button>
            {pastWeekDays.map((day) => {
              const isSelected = selectedPastWeekDay === day.dateKey;
              return (
                <button
                  key={day.dateKey}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => onSelectPastWeekDay(day.dateKey)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-300 bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {day.label}
                </button>
              );
            })}
          </div>
        )}

        {isLoadingPastWeek && displayedPastWeekArticles.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-72 bg-slate-200 dark:bg-[#131924] rounded-2xl animate-pulse"
              />
            ))}
          </div>
        ) : displayedPastWeekArticles.length === 0 ? (
          <div className="py-12 text-center border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131924] rounded-2xl px-6">
            <h2 className="text-xl font-bold text-slate-950 dark:text-white mb-2">
              No archived stories for this day yet
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              Try selecting All 7 Days or another day from the past week.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayedPastWeekArticles.map((article) => {
              const isSaved = savedIds.includes(article.id);

              return (
                <article
                  key={article.id}
                  className="group flex flex-col justify-between bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl overflow-hidden hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenArticle(article.id)}
                      className="block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                    >
                      <EditorialImage
                        src={article.image}
                        alt={article.imageAlt ?? article.headline}
                        sourceName={article.sourceName}
                        topic={article.topic}
                        aspectClass="aspect-[16/10]"
                      />
                    </button>

                    <div className="p-4 pb-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                        <span className="font-semibold uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
                          {article.topicLabel}
                        </span>
                        {article.sourceName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {article.sourceName}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{article.publishedAt}</span>
                      </div>

                      <h2 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white leading-snug mb-1.5 headline-balance">
                        <button
                          type="button"
                          onClick={() => onOpenArticle(article.id)}
                          className="text-left hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                        >
                          {cleanArticleText(article.headline)}
                        </button>
                      </h2>

                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                        {cleanArticleText(article.deck)}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="truncate">{article.byline}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleSave(article.id)}
                      aria-label={isSaved ? `Remove ${article.headline} from saved` : `Save ${article.headline}`}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full transition-colors cursor-pointer shrink-0 ${
                        isSaved
                          ? 'text-[#2563EB] dark:text-[#60A5FA] bg-[#2563EB]/10 font-semibold'
                          : 'hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Bookmark
                        className="w-3.5 h-3.5"
                        fill={isSaved ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                      <span>{isSaved ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Loading state
  if (isLoadingLive && allArticles.length === 0 && !showSavedOnly) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
          <div className="lg:col-span-7 aspect-[16/10] bg-slate-200 dark:bg-[#131924] rounded-2xl" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-28 bg-slate-200 dark:bg-[#131924] rounded-2xl" />
            <div className="h-28 bg-slate-200 dark:bg-[#131924] rounded-2xl" />
            <div className="h-28 bg-slate-200 dark:bg-[#131924] rounded-2xl" />
          </div>
        </div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Loading {activeRegionLabel} dispatches…
        </p>
      </div>
    );
  }

  // Error or empty live feed state
  if ((liveError || (!isLoadingLive && allArticles.length === 0)) && !showSavedOnly) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="py-14 px-6 text-center border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131924] rounded-2xl">
          <h2 className="text-2xl font-bold text-slate-950 dark:text-white mb-2">
            Unable to load live feeds for {activeRegionLabel}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-6">
            {liveError || 'No live stories could be retrieved from upstream news wires right now.'} Please check your connection and try again.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRetryLive}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] rounded-full cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Explore / Filtered / Search / Saved / Desk Grid View
  if (showGridBrowseView) {
    const activeDeskLabel =
      TOPIC_DESKS.find((d) => d.id === activeTopic)?.label ?? 'All Desks';
    const activeSourceLabel =
      sources.find((s) => s.id === activeSource)?.name ?? 'All Connected Sites';

    const titleParts: string[] = [];
    if (showSavedOnly) {
      titleParts.push('Saved Stories');
    } else if (searchQuery.trim()) {
      titleParts.push(`Results for "${searchQuery.trim()}"`);
    } else {
      if (activeCountry !== 'all') {
        titleParts.push(activeCountryLabel);
      } else {
        titleParts.push(activeRegionLabel);
      }
      if (activeSource !== 'all') {
        titleParts.push(activeSourceLabel);
      }
      if (activeTopic !== 'all' || (isExploreActive && activeSource === 'all')) {
        titleParts.push(activeDeskLabel);
      }
    }

    const headingText = titleParts.join(' · ') || activeDeskLabel;
    const HeadingTag = isExploreActive && !showSavedOnly ? 'h2' : 'h1';

    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
        {showSavedOnly && (
          <div className="pb-3 mb-4 border-b border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#2563EB] dark:text-[#60A5FA] font-semibold mb-1">
                Reading List
              </p>
              <HeadingTag className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white headline-balance">
                {headingText}
              </HeadingTag>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={onResetFilters}
                className="px-3.5 py-1.5 font-semibold text-[#2563EB] dark:text-[#60A5FA] bg-slate-100 dark:bg-[#131924] hover:bg-slate-200/80 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Back to Top Stories
              </button>
            </div>
          </div>
        )}

        {(activeTopic === 'sports' || activeSource === 'espn') &&
          !showSavedOnly &&
          !searchQuery.trim() && <SportsScoreboard />}

        {articles.length === 0 ? (
          <div className="py-12 text-center border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131924] rounded-2xl px-6">
            <h2 className="text-xl font-bold text-slate-950 dark:text-white mb-2">
              {showSavedOnly ? 'No saved stories yet' : 'No matching stories found'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-5">
              {showSavedOnly
                ? 'Tap the bookmark icon on any story to keep it here for offline or later reading.'
                : 'Try switching to All Countries, selecting International, or clearing the active desk filter.'}
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] rounded-full transition-colors cursor-pointer"
            >
              View International Edition
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {articles.map((article) => {
              const isSaved = savedIds.includes(article.id);

              return (
                <article
                  key={article.id}
                  className="group flex flex-col justify-between bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl overflow-hidden hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenArticle(article.id)}
                      className="block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                    >
                      <EditorialImage
                        src={article.image}
                        alt={article.imageAlt ?? article.headline}
                        sourceName={article.sourceName}
                        topic={article.topic}
                        aspectClass="aspect-[16/10]"
                      />
                    </button>

                    <div className="p-5 pb-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                        <span className="font-semibold uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
                          {article.topicLabel}
                        </span>
                        {article.sourceName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {article.sourceName}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{article.readTimeMinutes}m read</span>
                      </div>

                      <h2 className="text-lg font-bold text-slate-950 dark:text-white leading-snug mb-2 headline-balance">
                        <button
                          type="button"
                          onClick={() => onOpenArticle(article.id)}
                          className="text-left hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                        >
                          {cleanArticleText(article.headline)}
                        </button>
                      </h2>

                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                        {cleanArticleText(article.deck)}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="truncate">{article.byline}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleSave(article.id)}
                      aria-label={isSaved ? `Remove ${article.headline} from saved` : `Save ${article.headline}`}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full transition-colors cursor-pointer shrink-0 ${
                        isSaved
                          ? 'text-[#2563EB] dark:text-[#60A5FA] bg-[#2563EB]/10 font-semibold'
                          : 'hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Bookmark
                        className="w-3.5 h-3.5"
                        fill={isSaved ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                      <span>{isSaved ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Modern Mobile-First News App Front Page (Breaking Carousel + Desktop Hero Split + Recommendation Media List)
  const leadArticle = allArticles.find((a) => a.tier === 'lead') ?? allArticles[0];
  const featureArticles = allArticles
    .filter((a) => a.id !== leadArticle?.id && a.tier === 'feature')
    .slice(0, 3);
  const featureIds = new Set(featureArticles.map((a) => a.id));
  const breakingCarouselArticles = leadArticle
    ? [leadArticle, ...featureArticles]
    : featureArticles;
  const cultureArticle = allArticles.find(
    (a) => a.id !== leadArticle?.id && !featureIds.has(a.id) && a.tier === 'culture'
  );
  const dispatchArticles = allArticles.filter(
    (a) =>
      a.id !== leadArticle?.id &&
      !featureIds.has(a.id) &&
      a.id !== cultureArticle?.id
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-8">
      {/* SECTION 1: Breaking News — Mobile Horizontal Carousel + Desktop Asymmetric Hero Split */}
      {leadArticle && (
        <section aria-label="Breaking News" className="mb-5">
          <div className="flex items-center justify-between mb-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
              Breaking News
            </h1>
            <button
              type="button"
              onClick={() => onSelectTopic('world')}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              <span>View all</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Mobile / Tablet Snap-Scroll Hero Cards (< lg) */}
          <div className="flex lg:hidden overflow-x-auto snap-x snap-mandatory gap-3 pb-1 no-scrollbar">
            {breakingCarouselArticles.map((article, idx) => {
              const isSaved = savedIds.includes(article.id);
              return (
                <article
                  key={article.id}
                  className="group relative w-[84vw] sm:w-[380px] shrink-0 snap-start rounded-2xl overflow-hidden bg-slate-900 aspect-[16/11]"
                >
                  <button
                    type="button"
                    onClick={() => onOpenArticle(article.id)}
                    aria-label={article.headline}
                    className="block w-full h-full text-left cursor-pointer"
                  >
                    <EditorialImage
                      src={article.image}
                      alt={article.imageAlt ?? article.headline}
                      sourceName={article.sourceName}
                      topic={article.topic}
                      aspectClass="w-full h-full"
                      priority={idx === 0}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/45 to-slate-950/10" />
                    <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-blue-300 mb-1.5">
                        <span>{article.topicLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-200 truncate">
                          {article.sourceName ?? article.dateline}
                        </span>
                      </div>
                      <h2 className="text-lg font-bold text-white leading-snug line-clamp-2 headline-balance">
                        {cleanArticleText(article.headline)}
                      </h2>
                      <p className="text-xs text-slate-300 mt-1.5">
                        {article.byline} · {article.publishedAt}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleSave(article.id)}
                    aria-label={isSaved ? 'Remove from saved' : 'Save story'}
                    className={`absolute top-3 right-3 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full backdrop-blur-md transition-colors cursor-pointer ${
                      isSaved
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-slate-950/55 text-white hover:bg-slate-950/80'
                    }`}
                  >
                    <Bookmark
                      className="w-4 h-4"
                      fill={isSaved ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  </button>
                </article>
              );
            })}
          </div>

          {/* Desktop Asymmetric Hero Split (lg+) */}
          <div className="hidden lg:grid lg:grid-cols-12 gap-4 items-stretch">
            {/* Dominant Left Hero Card */}
            <article className="group lg:col-span-7 relative rounded-2xl overflow-hidden bg-slate-900 min-h-[420px] flex flex-col justify-end">
              <button
                type="button"
                onClick={() => onOpenArticle(leadArticle.id)}
                aria-label={leadArticle.headline}
                className="absolute inset-0 w-full h-full cursor-pointer text-left"
              >
                <EditorialImage
                  src={leadArticle.image}
                  alt={leadArticle.imageAlt ?? leadArticle.headline}
                  sourceName={leadArticle.sourceName}
                  topic={leadArticle.topic}
                  aspectClass="w-full h-full"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/50 to-slate-950/15" />
              </button>

              <button
                type="button"
                onClick={() => onToggleSave(leadArticle.id)}
                aria-label={savedIds.includes(leadArticle.id) ? 'Remove from saved' : 'Save story'}
                className={`absolute top-4 right-4 z-10 min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full backdrop-blur-md transition-colors cursor-pointer ${
                  savedIds.includes(leadArticle.id)
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-slate-950/55 text-white hover:bg-slate-950/80'
                }`}
              >
                <Bookmark
                  className="w-4 h-4"
                  fill={savedIds.includes(leadArticle.id) ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              </button>

              <div className="relative z-10 p-7 pointer-events-none">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-300 mb-2.5">
                  <span>{leadArticle.regionLabel ?? leadArticle.topicLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-200">
                    {leadArticle.sourceName ?? leadArticle.dateline}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-300 tabular-nums">
                    {leadArticle.readTimeMinutes} min read
                  </span>
                </div>

                <h2 className="font-serif text-3xl xl:text-4xl font-bold text-white leading-[1.15] mb-3 headline-balance">
                  {cleanArticleText(leadArticle.headline)}
                </h2>

                <p className="text-sm text-slate-200 leading-relaxed line-clamp-2 max-w-2xl mb-4">
                  {cleanArticleText(leadArticle.deck)}
                </p>

                <div className="flex items-center justify-between text-xs text-slate-300 pt-3 border-t border-white/15 pointer-events-auto">
                  <span>
                    By <strong className="font-semibold text-white">{leadArticle.byline}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenArticle(leadArticle.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-full transition-colors cursor-pointer"
                  >
                    <span>Read Story</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>

            {/* Right Stack: 3 Featured Highlights */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-3">
              {featureArticles.map((article) => {
                const isSaved = savedIds.includes(article.id);

                return (
                  <article
                    key={article.id}
                    className="group flex-1 p-3 bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl flex items-center gap-3 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenArticle(article.id)}
                      className="w-24 h-24 rounded-xl overflow-hidden shrink-0 cursor-pointer"
                    >
                      <EditorialImage
                        src={article.image}
                        alt={article.imageAlt ?? article.headline}
                        sourceName={article.sourceName}
                        topic={article.topic}
                        aspectClass="w-full h-full"
                        compact
                      />
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        <span className="uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
                          {article.topicLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{article.sourceName ?? article.publishedAt}</span>
                      </div>

                      <h3 className="text-sm font-bold text-slate-950 dark:text-white leading-snug line-clamp-2 mb-2 headline-balance">
                        <button
                          type="button"
                          onClick={() => onOpenArticle(article.id)}
                          className="text-left hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                        >
                          {cleanArticleText(article.headline)}
                        </button>
                      </h3>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="truncate tabular-nums">
                          {article.readTimeMinutes}m read
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleSave(article.id)}
                          aria-label={isSaved ? 'Remove from saved' : 'Save story'}
                          className={`p-1 rounded-full transition-colors cursor-pointer ${
                            isSaved
                              ? 'text-[#2563EB] dark:text-[#60A5FA]'
                              : 'hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <Bookmark
                            className="w-3.5 h-3.5"
                            fill={isSaved ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: Recommendation & Dispatches Feed + Sidebar */}
      <section aria-label="Recommendation and latest wire reports">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Recommendation Feed */}
          <div className={cultureArticle ? 'lg:col-span-8' : 'lg:col-span-12'}>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
              <h2 className="text-xl font-bold tracking-tight text-slate-950 dark:text-white">
                Recommendation
              </h2>
              <time className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                <span className="sm:hidden">{compactDayDateLabel}</span>
                <span className="hidden sm:inline">{fullDateLabel}</span>
                {' · '}
                {timeLabel}
              </time>
            </div>

            <div
              className={
                cultureArticle
                  ? 'space-y-2.5'
                  : 'grid grid-cols-1 lg:grid-cols-2 gap-3'
              }
            >
              {dispatchArticles.map((article) => {
                const isSaved = savedIds.includes(article.id);

                return (
                  <article
                    key={article.id}
                    className="group p-3 bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl flex gap-3 items-start hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenArticle(article.id)}
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden shrink-0 cursor-pointer"
                    >
                      <EditorialImage
                        src={article.image}
                        alt={article.imageAlt ?? article.headline}
                        sourceName={article.sourceName}
                        topic={article.topic}
                        aspectClass="w-full h-full"
                        compact
                      />
                    </button>

                    <div className="flex-1 min-w-0 flex flex-col justify-between min-h-[96px]">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                          <button
                            type="button"
                            onClick={() => onSelectTopic(article.topic)}
                            className="font-semibold uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                          >
                            {article.topicLabel}
                          </button>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{article.sourceName ?? article.dateline}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{article.readTimeMinutes}m read</span>
                        </div>

                        <h3 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white leading-snug mb-1.5 line-clamp-2 headline-balance">
                          <button
                            type="button"
                            onClick={() => onOpenArticle(article.id)}
                            className="text-left hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                          >
                            {cleanArticleText(article.headline)}
                          </button>
                        </h3>

                        <p className="hidden sm:line-clamp-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-2">
                          {cleanArticleText(article.deck)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="truncate">{article.byline}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleSave(article.id)}
                          aria-label={isSaved ? 'Remove from saved' : 'Save story'}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full cursor-pointer transition-colors shrink-0 ${
                            isSaved
                              ? 'text-[#2563EB] dark:text-[#60A5FA] bg-[#2563EB]/10 font-semibold'
                              : 'hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Bookmark
                            className="w-3.5 h-3.5"
                            fill={isSaved ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                          <span>{isSaved ? 'Saved' : 'Save'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Right 4 Columns: Culture Spotlight */}
          {cultureArticle && (
            <aside className="lg:col-span-4 flex flex-col gap-6">
              <article className="group bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => onOpenArticle(cultureArticle.id)}
                  className="block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                >
                  <EditorialImage
                    src={cultureArticle.image}
                    alt={cultureArticle.imageAlt ?? cultureArticle.headline}
                    sourceName={cultureArticle.sourceName}
                    topic={cultureArticle.topic}
                    aspectClass="aspect-[16/10]"
                  />
                </button>

                <div className="p-5">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
                    <span className="font-semibold uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
                      {cultureArticle.topicLabel} Spotlight
                    </span>
                    <span className="tabular-nums">{cultureArticle.readTimeMinutes}m read</span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-950 dark:text-white leading-snug mb-2 headline-balance">
                    <button
                      type="button"
                      onClick={() => onOpenArticle(cultureArticle.id)}
                      className="text-left hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                    >
                      {cleanArticleText(cultureArticle.headline)}
                    </button>
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4 line-clamp-3">
                    {cleanArticleText(cultureArticle.deck)}
                  </p>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate">{cultureArticle.byline}</span>
                    <button
                      type="button"
                      onClick={() => onOpenArticle(cultureArticle.id)}
                      className="font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer shrink-0"
                    >
                      Read Report
                    </button>
                  </div>
                </div>
              </article>
            </aside>
          )}
        </div>
      </section>

      {/* SECTION 3: Past Week Archive (Compact Preview Strip + Link to Full 7-Day Archive Page) */}
      {pastWeekArticles.length > 0 && (
        <section aria-label="Past Week" className="mt-6 pt-5 border-t border-slate-200/80 dark:border-slate-800/80">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2 className="text-xl font-bold tracking-tight text-slate-950 dark:text-white">
              Past Week
            </h2>
            {onOpenPastWeek && (
              <button
                type="button"
                onClick={onOpenPastWeek}
                className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer shrink-0"
              >
                <span>View all</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex lg:grid lg:grid-cols-3 overflow-x-auto lg:overflow-visible snap-x snap-mandatory gap-3 pb-1 no-scrollbar">
            {pastWeekArticles.slice(0, 6).map((article) => {
              const isSaved = savedIds.includes(article.id);
              return (
                <article
                  key={article.id}
                  className="group w-[78vw] sm:w-[320px] lg:w-auto shrink-0 snap-start flex flex-col justify-between bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl overflow-hidden hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenArticle(article.id)}
                      className="block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                    >
                      <EditorialImage
                        src={article.image}
                        alt={article.imageAlt ?? article.headline}
                        sourceName={article.sourceName}
                        topic={article.topic}
                        aspectClass="aspect-[16/10]"
                      />
                    </button>

                    <div className="p-3">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        <span className="font-semibold uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA]">
                          {article.topicLabel}
                        </span>
                        {article.sourceName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                              {article.sourceName}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{article.publishedAt}</span>
                      </div>

                      <h3 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white leading-snug line-clamp-2 headline-balance">
                        <button
                          type="button"
                          onClick={() => onOpenArticle(article.id)}
                          className="text-left hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer"
                        >
                          {cleanArticleText(article.headline)}
                        </button>
                      </h3>
                    </div>
                  </div>

                  <div className="px-3 py-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate">{article.byline}</span>
                    <button
                      type="button"
                      onClick={() => onToggleSave(article.id)}
                      aria-label={isSaved ? 'Remove from saved' : 'Save story'}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full cursor-pointer transition-colors shrink-0 ${
                        isSaved
                          ? 'text-[#2563EB] dark:text-[#60A5FA] bg-[#2563EB]/10 font-semibold'
                          : 'hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Bookmark
                        className="w-3 h-3"
                        fill={isSaved ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                      <span>{isSaved ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
