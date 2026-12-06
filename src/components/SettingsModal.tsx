import { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Bookmark,
  Globe,
  LocateFixed,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { TOPIC_DESKS } from '../data/articles';
import type { PublicPageId } from './PublicPolicyPage';
import type {
  CountryOption,
  NewsSourceOption,
  NotificationPermissionState,
  RegionId,
  RegionOption,
  SourceId,
  TopicId,
} from '../types/news';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  activeRegion: RegionId;
  detectedRegion: RegionId | null;
  detectedLocationLabel?: string | null;
  isLocatingPhone?: boolean;
  locationError?: string | null;
  onRequestPhoneLocation?: () => void;
  regions: RegionOption[];
  onSelectRegion: (region: RegionId) => void;
  activeCountry: string;
  countries: CountryOption[];
  onSelectCountry: (countryCode: string) => void;
  activeSource: SourceId;
  sources: NewsSourceOption[];
  onSelectSource: (source: SourceId) => void;
  activeTopic: TopicId;
  onSelectTopic: (topic: TopicId) => void;
  isLoadingLive: boolean;
  onRefreshLive: () => void;
  showSavedOnly: boolean;
  onToggleSavedOnly: () => void;
  savedCount: number;
  onClearSaved: () => void;
  onResetAll: () => void;
  onClearAllLocalData: () => void;
  localDataCleared?: boolean;
  onShowIntroAgain: () => void;
  onNavigatePage: (page: PublicPageId) => void;
  inAppAlertsEnabled: boolean;
  onToggleInAppAlerts: () => void;
  browserAlertsEnabled: boolean;
  notificationPermission: NotificationPermissionState;
  onRequestBrowserNotifications: () => void;
  onToggleBrowserAlerts: () => void;
  unreadAlertsCount: number;
  onOpenAlertsCenter: () => void;
  includeBreakingAlerts: boolean;
  onToggleIncludeBreakingAlerts: () => void;
  followedAlertTopics: Exclude<TopicId, 'all'>[];
  onToggleFollowedTopic: (topic: Exclude<TopicId, 'all'>) => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  isDark,
  onToggleTheme,
  activeRegion,
  detectedRegion,
  detectedLocationLabel = null,
  isLocatingPhone = false,
  locationError = null,
  onRequestPhoneLocation,
  regions,
  onSelectRegion,
  activeCountry,
  countries,
  onSelectCountry,
  activeSource,
  sources,
  onSelectSource,
  activeTopic,
  onSelectTopic,
  isLoadingLive,
  onRefreshLive,
  showSavedOnly,
  onToggleSavedOnly,
  savedCount,
  onClearSaved,
  onResetAll,
  onClearAllLocalData,
  localDataCleared = false,
  onShowIntroAgain,
  onNavigatePage,
  inAppAlertsEnabled,
  onToggleInAppAlerts,
  browserAlertsEnabled,
  notificationPermission,
  onRequestBrowserNotifications,
  onToggleBrowserAlerts,
  unreadAlertsCount,
  onOpenAlertsCenter,
  includeBreakingAlerts,
  onToggleIncludeBreakingAlerts,
  followedAlertTopics,
  onToggleFollowedTopic,
}: SettingsModalProps) {

  const [showLocationDisclosure, setShowLocationDisclosure] = useState(false);
  const [showNotificationDisclosure, setShowNotificationDisclosure] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setShowLocationDisclosure(false);
      setShowNotificationDisclosure(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const visibleCountries = countries.filter(
    (c) =>
      c.code === 'all' ||
      activeRegion === 'all' ||
      activeRegion === 'international' ||
      c.region === activeRegion
  );

  const detectedRegionLabel =
    regions.find((r) => r.id === detectedRegion)?.label ?? null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] flex flex-col bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#2563EB] dark:text-[#60A5FA] font-semibold mb-1">
              Reader Preferences
            </p>
            <h2
              id="settings-title"
              className="text-xl font-bold text-slate-950 dark:text-white"
            >
              Edition, Sources &amp; Display Settings
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Organized Settings Body */}
        <div className="overflow-y-auto px-6 py-5 space-y-6">
          {/* 1. News Feed & Connected Sites */}
          <section aria-labelledby="settings-feed-label" className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3
                id="settings-feed-label"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                1. Feed &amp; News Sources
              </h3>
              <button
                type="button"
                onClick={onRefreshLive}
                disabled={isLoadingLive}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isLoadingLive ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isLoadingLive ? 'Updating…' : 'Refresh Live Feed'}</span>
              </button>
            </div>

            <div>
              <label
                htmlFor="settings-source-select"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Connected Site
              </label>
              <select
                id="settings-source-select"
                value={activeSource}
                onChange={(e) => onSelectSource(e.target.value as SourceId)}
                className="w-full px-3 py-2.5 text-xs font-medium bg-slate-50 dark:bg-[#0B0F17] border border-slate-200 dark:border-slate-800 rounded-xl text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                {sources.map((src) => (
                  <option key={src.id} value={src.id}>
                    {src.name}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* 2. Region & Country Focus */}
          <section
            aria-labelledby="settings-region-label"
            className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                id="settings-region-label"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                2. Region &amp; Country Focus
              </h3>
              <div className="flex items-center gap-3">
                {detectedRegion && detectedRegion !== activeRegion && detectedRegionLabel && (
                  <button
                    type="button"
                    onClick={() => onSelectRegion(detectedRegion)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Use {detectedRegionLabel}</span>
                  </button>
                )}
                {onRequestPhoneLocation && (
                  <button
                    type="button"
                    onClick={() => setShowLocationDisclosure(true)}
                    disabled={isLocatingPhone}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <LocateFixed
                      className={`w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA] ${isLocatingPhone ? 'animate-pulse' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{isLocatingPhone ? 'Locating…' : 'Use my phone location'}</span>
                  </button>
                )}
              </div>
            </div>

            {showLocationDisclosure && onRequestPhoneLocation && (
              <div
                role="region"
                aria-label="Location disclosure"
                className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 space-y-2.5"
              >
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  Location is used only to pick your regional edition. Your coordinates are sent to OpenStreetMap Nominatim to find your city and country.
                </p>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowLocationDisclosure(false)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-200 hover:border-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLocationDisclosure(false);
                      onRequestPhoneLocation();
                    }}
                    className="px-3.5 py-1.5 text-xs font-semibold rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer"
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            {(detectedLocationLabel || locationError) && (
              <p
                className={`text-xs ${
                  locationError
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {locationError
                  ? locationError
                  : `Prioritizing news near ${detectedLocationLabel}${
                      detectedRegionLabel ? ` (${detectedRegionLabel})` : ''
                    }.`}
              </p>
            )}

            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                Regions
              </span>
              <div className="flex flex-wrap gap-2">
                {regions.map((region) => {
                  const isSelected = activeRegion === region.id;
                  return (
                    <button
                      key={region.id}
                      type="button"
                      onClick={() => onSelectRegion(region.id)}
                      aria-pressed={isSelected}
                      className={`px-3.5 py-2 text-xs font-semibold rounded-full border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#2563EB] text-white border-[#2563EB] dark:bg-[#3B82F6] dark:border-[#3B82F6]'
                          : 'bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      {region.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="settings-country-select"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Country Filter
              </label>
              <select
                id="settings-country-select"
                value={activeCountry}
                onChange={(e) => onSelectCountry(e.target.value)}
                className="w-full px-3 py-2.5 text-xs font-medium bg-slate-50 dark:bg-[#0B0F17] border border-slate-200 dark:border-slate-800 rounded-xl text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              >
                {visibleCountries.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.label}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* 3. Topic Desks */}
          <section
            aria-labelledby="settings-desks-label"
            className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-2.5"
          >
            <h3
              id="settings-desks-label"
              className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              3. Editorial Topic Desks
            </h3>
            <div className="flex flex-wrap gap-2">
              {TOPIC_DESKS.map((desk) => {
                const isSelected = activeTopic === desk.id && !showSavedOnly;
                return (
                  <button
                    key={desk.id}
                    type="button"
                    onClick={() => {
                      onSelectTopic(desk.id);
                    }}
                    aria-pressed={isSelected}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-full border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-slate-950 text-white border-slate-950 dark:bg-white dark:text-slate-950 dark:border-white'
                        : 'bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {desk.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Display & Appearance */}
          <section
            aria-labelledby="settings-appearance-label"
            className="pt-5 border-t border-slate-100 dark:border-slate-800"
          >
            <h3
              id="settings-appearance-label"
              className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3"
            >
              4. Appearance
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (isDark) onToggleTheme();
                }}
                aria-pressed={!isDark}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  !isDark
                    ? 'bg-slate-950 text-white border-slate-950 dark:bg-white dark:text-slate-950 dark:border-white'
                    : 'bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <Sun className="w-4 h-4" aria-hidden="true" />
                <span>Light Mode</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!isDark) onToggleTheme();
                }}
                aria-pressed={isDark}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-slate-950 text-white border-slate-950 dark:bg-white dark:text-slate-950 dark:border-white'
                    : 'bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <Moon className="w-4 h-4" aria-hidden="true" />
                <span>Dark Mode</span>
              </button>
            </div>
          </section>

          {/* 5. Phone Bar & Topic Notifications */}
          <section
            aria-labelledby="settings-alerts-label"
            className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3
                id="settings-alerts-label"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                5. Phone Bar &amp; Topic Notifications
              </h3>
              <button
                type="button"
                onClick={() => {
                  onOpenAlertsCenter();
                }}
                className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer tabular-nums"
              >
                Open Alerts Center{unreadAlertsCount > 0 ? ` (${unreadAlertsCount})` : ''}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {notificationPermission === 'granted' ? (
                <button
                  type="button"
                  onClick={onToggleBrowserAlerts}
                  aria-pressed={browserAlertsEnabled}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full border transition-colors cursor-pointer ${
                    browserAlertsEnabled
                      ? 'bg-[#2563EB] text-white border-[#2563EB] dark:bg-[#3B82F6] dark:border-[#3B82F6]'
                      : 'bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  {browserAlertsEnabled ? (
                    <>
                      <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Phone Bar Alerts: On</span>
                    </>
                  ) : (
                    <>
                      <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Phone Bar Alerts: Off</span>
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={
                    notificationPermission === 'unsupported' ||
                    notificationPermission === 'denied'
                  }
                  onClick={() => setShowNotificationDisclosure(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] rounded-full transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {notificationPermission === 'denied'
                      ? 'Phone Alerts Blocked'
                      : notificationPermission === 'unsupported'
                        ? 'Phone Alerts Unsupported'
                        : 'Enable Phone Bar Alerts'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onToggleInAppAlerts}
                aria-pressed={inAppAlertsEnabled}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full border transition-colors cursor-pointer ${
                  inAppAlertsEnabled
                    ? 'bg-slate-950 text-white border-slate-950 dark:bg-white dark:text-slate-950 dark:border-white'
                    : 'bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                <span>In-App Banners: {inAppAlertsEnabled ? 'On' : 'Off'}</span>
              </button>
            </div>

            {showNotificationDisclosure && notificationPermission !== 'granted' && (
              <div
                role="region"
                aria-label="Notification disclosure"
                className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 space-y-2.5"
              >
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  Onyx News can send breaking-news alerts while the app is open. You can turn them off anytime in Settings.
                </p>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNotificationDisclosure(false)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-200 hover:border-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowNotificationDisclosure(false);
                      onRequestBrowserNotifications();
                    }}
                    className="px-3.5 py-1.5 text-xs font-semibold rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer"
                  >
                    Continue
                  </button>
                </div>
              </div>
            )}

            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                Notify me for Breaking News &amp; Topics of Interest
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={onToggleIncludeBreakingAlerts}
                  aria-pressed={includeBreakingAlerts}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer ${
                    includeBreakingAlerts
                      ? 'bg-rose-600 text-white border-rose-600 dark:bg-rose-500 dark:border-rose-500'
                      : 'bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  Breaking News
                </button>
                {TOPIC_DESKS.filter(
                  (d): d is { id: Exclude<TopicId, 'all'>; label: string; shortLabel: string } =>
                    d.id !== 'all'
                ).map((desk) => {
                  const selected = followedAlertTopics.includes(desk.id);
                  return (
                    <button
                      key={desk.id}
                      type="button"
                      onClick={() => onToggleFollowedTopic(desk.id)}
                      aria-pressed={selected}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#2563EB] text-white border-[#2563EB] dark:bg-[#3B82F6] dark:border-[#3B82F6]'
                          : 'bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      {desk.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 6. Saved Archive & Reset */}
          <section
            aria-labelledby="settings-archive-label"
            className="pt-5 border-t border-slate-100 dark:border-slate-800"
          >
            <h3
              id="settings-archive-label"
              className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3"
            >
              6. Saved Stories &amp; Filters
            </h3>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onToggleSavedOnly();
                }}
                aria-pressed={showSavedOnly}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full border transition-colors cursor-pointer ${
                  showSavedOnly
                    ? 'bg-[#2563EB] text-white border-[#2563EB] dark:bg-[#3B82F6] dark:border-[#3B82F6]'
                    : 'bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {showSavedOnly ? 'Viewing Saved' : 'View Saved'} ({savedCount})
                </span>
              </button>

              <button
                type="button"
                onClick={onClearSaved}
                disabled={savedCount === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-800 rounded-full text-slate-700 dark:text-slate-200 hover:border-slate-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear Saved</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetAll();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-800 rounded-full text-slate-700 dark:text-slate-200 hover:border-slate-300 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>

              <button
                type="button"
                onClick={onClearAllLocalData}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 rounded-full text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear all local data</span>
              </button>
            </div>
            {localDataCleared && (
              <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>All local data cleared from this device.</span>
              </p>
            )}
          </section>

          {/* 7. Legal, Policies & Contact */}
          <section
            aria-labelledby="settings-policies-label"
            className="pt-5 border-t border-slate-100 dark:border-slate-800"
          >
            <h3
              id="settings-policies-label"
              className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3"
            >
              7. Policies &amp; Contact
            </h3>
            <nav aria-label="Policies and contact" className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'privacy', label: 'Privacy Policy', href: '/privacy' },
                  { id: 'editorial-policy', label: 'Editorial & Sourcing', href: '/editorial-policy' },
                  { id: 'copyright', label: 'Copyright & Takedown', href: '/copyright' },
                  { id: 'contact', label: 'Contact', href: '/contact' },
                ] as const
              ).map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePage(item.id);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </nav>
            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/70">
              <button
                type="button"
                onClick={onShowIntroAgain}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Show intro again</span>
              </button>
            </div>
          </section>

          {/* 8. About Onyx News */}
          <section
            aria-labelledby="settings-about-label"
            className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-2"
          >
            <h3
              id="settings-about-label"
              className="font-serif text-lg font-bold tracking-tight text-slate-950 dark:text-white"
            >
              Onyx News
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              An international news platform delivering regional editions, verified reporting, and sports wires across every desk.
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-500">
              © {new Date().getFullYear()} Onyx News · Nairobi, Kenya
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Preferences save automatically
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] rounded-full transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
