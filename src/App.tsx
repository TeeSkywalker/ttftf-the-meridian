import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { ArticleReader } from './components/ArticleReader';
import {
  BreakingAlertToast,
  BreakingAlertsModal,
} from './components/BreakingAlertsCenter';
import { EditionToolbar } from './components/EditionToolbar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FrontPage } from './components/FrontPage';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OnboardingFlow } from './components/OnboardingFlow';
import { PublicPolicyPage, type PublicPageId } from './components/PublicPolicyPage';
import { SettingsModal } from './components/SettingsModal';
import { SplashScreen } from './components/SplashScreen';
import {
  getNotificationPermissionState,
  registerNotificationServiceWorker,
  showSystemNotification,
} from './utils/notifications';
import type {
  Article,
  BreakingAlertItem,
  CountryOption,
  NewsSourceOption,
  NotificationPermissionState,
  RegionId,
  RegionOption,
  SourceId,
  TopicId,
} from './types/news';

const STORAGE_SAVED_KEY = 'meridian_saved_articles_v1';
const STORAGE_SAVED_CACHE_KEY = 'onyx_saved_articles_cache_v1';
const STORAGE_THEME_KEY = 'meridian_theme_v1';
const STORAGE_REGION_KEY = 'onyx_preferred_region_v1';
const STORAGE_DEVICE_GEO_KEY = 'onyx_device_geo_v1';
const STORAGE_ALERTS_KEY = 'onyx_breaking_alerts_v1';
const STORAGE_SEEN_BREAKING_KEY = 'onyx_seen_breaking_keys_v1';
const STORAGE_ALERT_PREFS_KEY = 'onyx_breaking_alert_prefs_v1';
const STORAGE_PAST_WEEK_ARCHIVE_KEY = 'onyx_past_week_archive_v1';
const STORAGE_ONBOARDING_DONE_KEY = 'onyx_onboarding_done_v1';

const DEFAULT_FOLLOWED_ALERT_TOPICS: Exclude<TopicId, 'all'>[] = [
  'world',
  'technology',
  'sports',
];

function normalizeBreakingKey(headline: string): string {
  return headline.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 72);
}

const DEFAULT_REGIONS: RegionOption[] = [
  { id: 'all', label: 'All', description: 'All areas & international wires' },
  { id: 'international', label: 'International', description: 'Global multi-continent wire' },
  { id: 'east-africa', label: 'East Africa', description: 'Kenya, Tanzania, Uganda, Rwanda, Ethiopia' },
  { id: 'africa', label: 'Africa', description: 'Pan-African & regional reporting' },
  { id: 'europe', label: 'Europe', description: 'EU, UK & continental affairs' },
  { id: 'asia', label: 'Asia-Pacific', description: 'East, South & Southeast Asia' },
  { id: 'americas', label: 'Americas', description: 'North, Central & South America' },
  { id: 'middle-east', label: 'Middle East', description: 'Levant, Gulf & North Africa' },
];

const DEFAULT_COUNTRIES: CountryOption[] = [
  { code: 'all', label: 'All Countries', region: 'international' },
  { code: 'ke', label: 'Kenya', region: 'east-africa' },
  { code: 'tz', label: 'Tanzania', region: 'east-africa' },
  { code: 'ug', label: 'Uganda', region: 'east-africa' },
  { code: 'rw', label: 'Rwanda', region: 'east-africa' },
  { code: 'et', label: 'Ethiopia', region: 'east-africa' },
  { code: 'ng', label: 'Nigeria', region: 'africa' },
  { code: 'za', label: 'South Africa', region: 'africa' },
  { code: 'gh', label: 'Ghana', region: 'africa' },
  { code: 'eg', label: 'Egypt', region: 'africa' },
  { code: 'gb', label: 'United Kingdom', region: 'europe' },
  { code: 'de', label: 'Germany', region: 'europe' },
  { code: 'fr', label: 'France', region: 'europe' },
  { code: 'ua', label: 'Ukraine', region: 'europe' },
  { code: 'sg', label: 'Singapore', region: 'asia' },
  { code: 'in', label: 'India', region: 'asia' },
  { code: 'jp', label: 'Japan', region: 'asia' },
  { code: 'au', label: 'Australia', region: 'asia' },
  { code: 'us', label: 'United States', region: 'americas' },
  { code: 'ca', label: 'Canada', region: 'americas' },
  { code: 'br', label: 'Brazil', region: 'americas' },
  { code: 'ae', label: 'UAE', region: 'middle-east' },
  { code: 'sa', label: 'Saudi Arabia', region: 'middle-east' },
];

const DEFAULT_SOURCES: NewsSourceOption[] = [
  { id: 'all', name: 'All Connected Sites', coverage: 'All Regions & Desks' },
  { id: 'bbc', name: 'BBC News', coverage: 'Global + Regional Desks' },
  { id: 'guardian', name: 'The Guardian', coverage: 'Global + Africa, Europe, Asia, Mideast' },
  { id: 'npr', name: 'NPR News', coverage: 'World, Science, Economy & Health' },
  { id: 'cnbc', name: 'CNBC', coverage: 'Global Markets, Tech & Economy' },
  { id: 'allafrica', name: 'allAfrica East Africa', coverage: 'Kenya, Tanzania, Uganda, Rwanda' },
  { id: 'capitalfm', name: 'Capital FM Kenya', coverage: 'Kenya & East Africa' },
  { id: 'africanews', name: 'Africanews', coverage: 'Pan-African Reporting' },
  { id: 'dw', name: 'Deutsche Welle', coverage: 'Europe Affairs' },
  { id: 'cna', name: 'Channel NewsAsia', coverage: 'Asia-Pacific & Sport' },
  { id: 'skysports', name: 'Sky Sports', coverage: 'Football & Global Sport' },
  { id: 'espn', name: 'ESPN', coverage: 'Football, NBA & Live Scores' },
  { id: 'arstechnica', name: 'Ars Technica', coverage: 'Technology & Science' },
  { id: 'huggingface', name: 'Hugging Face AI', coverage: 'Daily AI Papers API' },
  { id: 'hackernews', name: 'Hacker News AI', coverage: 'Algolia AI Wire API' },
  { id: 'googleai', name: 'Google AI', coverage: 'AI Research & Gemini' },
  { id: 'openai', name: 'OpenAI News', coverage: 'Models & Safety' },
  { id: 'mitai', name: 'MIT News AI', coverage: 'AI Research & Robotics' },
  { id: 'aljazeera', name: 'Al Jazeera', coverage: 'Global World Wire' },
  { id: 'spaceflight', name: 'Spaceflight News', coverage: 'Science & Space' },
];

function inferRegionFromTimezone(): RegionId {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (
      /^Africa\/(Nairobi|Kampala|Dar_es_Salaam|Kigali|Bujumbura|Addis_Ababa|Mogadishu|Juba|Asmara|Djibouti)/i.test(
        tz
      )
    ) {
      return 'east-africa';
    }
    if (/^Africa\//i.test(tz)) return 'africa';
    if (/^Europe\//i.test(tz)) return 'europe';
    if (
      /^Asia\/(Dubai|Riyadh|Qatar|Kuwait|Muscat|Bahrain|Amman|Beirut|Jerusalem|Tehran|Baghdad)/i.test(
        tz
      )
    ) {
      return 'middle-east';
    }
    if (/^(Asia|Australia|Pacific)\//i.test(tz)) return 'asia';
    if (/^America\//i.test(tz)) return 'americas';
  } catch {
    // Ignore Intl errors
  }
  return 'international';
}

function getPublicPageFromPath(pathname: string): PublicPageId | null {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/privacy') return 'privacy';
  if (normalized === '/editorial-policy') return 'editorial-policy';
  if (normalized === '/copyright') return 'copyright';
  if (normalized === '/contact') return 'contact';
  return null;
}

interface NavSnapshot {
  selectedArticleId: string | null;
  publicPage: PublicPageId | null;
  isPastWeekActive: boolean;
  isExploreActive: boolean;
  showSavedOnly: boolean;
  isSettingsOpen: boolean;
  isAlertsOpen: boolean;
  onboardingStep: number | null;
}

interface OnyxHistoryState extends NavSnapshot {
  onyxNav: true;
  depth: number;
}

export default function App() {
  const [activeRegion, setActiveRegion] = useState<RegionId>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_REGION_KEY) as RegionId | null;
      if (saved && DEFAULT_REGIONS.some((r) => r.id === saved)) {
        return saved;
      }
    } catch {
      // Ignore
    }
    return inferRegionFromTimezone();
  });
  const [detectedRegion, setDetectedRegion] = useState<RegionId | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_DEVICE_GEO_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { region?: RegionId; updatedAt?: number };
        if (
          parsed.region &&
          DEFAULT_REGIONS.some((r) => r.id === parsed.region) &&
          Date.now() - (parsed.updatedAt ?? 0) < 6 * 60 * 60_000
        ) {
          return parsed.region;
        }
      }
    } catch {
      // Ignore
    }
    return inferRegionFromTimezone();
  });
  const [priorityCountry, setPriorityCountry] = useState<string>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_DEVICE_GEO_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { country?: string; updatedAt?: number };
        if (
          parsed.country &&
          Date.now() - (parsed.updatedAt ?? 0) < 6 * 60 * 60_000
        ) {
          return parsed.country;
        }
      }
    } catch {
      // Ignore
    }
    return 'all';
  });
  const [detectedLocationLabel, setDetectedLocationLabel] = useState<string | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_DEVICE_GEO_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { label?: string; updatedAt?: number };
        if (
          parsed.label &&
          Date.now() - (parsed.updatedAt ?? 0) < 6 * 60 * 60_000
        ) {
          return parsed.label;
        }
      }
    } catch {
      // Ignore
    }
    return null;
  });
  const [isLocatingPhone, setIsLocatingPhone] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [regionReady, setRegionReady] = useState<boolean>(false);
  const [activeCountry, setActiveCountry] = useState<string>('all');
  const [activeTopic, setActiveTopic] = useState<TopicId>('all');
  const [activeSource, setActiveSource] = useState<SourceId>('all');

  const [regions, setRegions] = useState<RegionOption[]>(DEFAULT_REGIONS);
  const [countries, setCountries] = useState<CountryOption[]>(DEFAULT_COUNTRIES);
  const [sources, setSources] = useState<NewsSourceOption[]>(DEFAULT_SOURCES);
  const [contactEmail, setContactEmail] = useState<string>('');
  const [organizationName, setOrganizationName] = useState<string>('Onyx News');
  const [localDataCleared, setLocalDataCleared] = useState<boolean>(false);

  const [liveArticles, setLiveArticles] = useState<Article[]>([]);
  const [isLoadingLive, setIsLoadingLive] = useState<boolean>(true);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [lastFetchedLabel, setLastFetchedLabel] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [publicPage, setPublicPage] = useState<PublicPageId | null>(() =>
    getPublicPageFromPath(window.location.pathname)
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const [isExploreActive, setIsExploreActive] = useState(false);
  const [isPastWeekActive, setIsPastWeekActive] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [onboardingStep, setOnboardingStep] = useState<number | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('article')) return null;
      return localStorage.getItem(STORAGE_ONBOARDING_DONE_KEY) === '1' ? null : 0;
    } catch {
      return 0;
    }
  });

  const navRef = useRef<NavSnapshot>({
    selectedArticleId: null,
    publicPage: getPublicPageFromPath(window.location.pathname),
    isPastWeekActive: false,
    isExploreActive: false,
    showSavedOnly: false,
    isSettingsOpen: false,
    isAlertsOpen: false,
    onboardingStep,
  });

  const applyNavSnapshot = useCallback((next: NavSnapshot) => {
    navRef.current = next;
    setSelectedArticleId(next.selectedArticleId);
    setPublicPage(next.publicPage);
    setIsPastWeekActive(next.isPastWeekActive);
    setIsExploreActive(next.isExploreActive);
    setShowSavedOnly(next.showSavedOnly);
    setIsSettingsOpen(next.isSettingsOpen);
    setIsAlertsOpen(next.isAlertsOpen);
    setOnboardingStep(next.onboardingStep);
  }, []);

  const navigateTo = useCallback(
    (patch: Partial<NavSnapshot>, mode: 'push' | 'replace' = 'push') => {
      const prev = navRef.current;
      const next: NavSnapshot = { ...prev, ...patch };
      if (
        prev.selectedArticleId === next.selectedArticleId &&
        prev.publicPage === next.publicPage &&
        prev.isPastWeekActive === next.isPastWeekActive &&
        prev.isExploreActive === next.isExploreActive &&
        prev.showSavedOnly === next.showSavedOnly &&
        prev.isSettingsOpen === next.isSettingsOpen &&
        prev.isAlertsOpen === next.isAlertsOpen &&
        prev.onboardingStep === next.onboardingStep
      ) {
        return;
      }

      const targetPath = next.publicPage ? `/${next.publicPage}` : '/';
      const st = window.history.state as OnyxHistoryState | null;
      const currentDepth = st?.onyxNav && typeof st.depth === 'number' ? st.depth : 0;
      try {
        if (mode === 'push') {
          window.history.pushState(
            { onyxNav: true, depth: currentDepth + 1, ...next },
            '',
            targetPath
          );
        } else {
          window.history.replaceState(
            { onyxNav: true, depth: currentDepth, ...next },
            '',
            targetPath
          );
        }
      } catch {
        // Ignore history errors in restricted contexts
      }
      applyNavSnapshot(next);
    },
    [applyNavSnapshot]
  );

  const navigateBack = useCallback(
    (fallbackPatch: Partial<NavSnapshot>) => {
      const st = window.history.state as OnyxHistoryState | null;
      if (st?.onyxNav && st.depth > 0) {
        window.history.back();
      } else {
        navigateTo(fallbackPatch, 'replace');
      }
    },
    [navigateTo]
  );
  const [selectedPastWeekDay, setSelectedPastWeekDay] = useState<string>('all');
  const [pastWeekApiArticles, setPastWeekApiArticles] = useState<Article[]>([]);
  const [isLoadingPastWeek, setIsLoadingPastWeek] = useState<boolean>(false);

  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionState>(() => getNotificationPermissionState());

  const [inAppAlertsEnabled, setInAppAlertsEnabled] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ALERT_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { inApp?: boolean };
        if (typeof parsed.inApp === 'boolean') return parsed.inApp;
      }
    } catch {
      // Ignore
    }
    return true;
  });

  const [browserAlertsEnabled, setBrowserAlertsEnabled] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ALERT_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { browser?: boolean };
        if (typeof parsed.browser === 'boolean') {
          return parsed.browser && getNotificationPermissionState() === 'granted';
        }
      }
    } catch {
      // Ignore
    }
    return getNotificationPermissionState() === 'granted';
  });

  const [includeBreakingAlerts, setIncludeBreakingAlerts] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ALERT_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { includeBreaking?: boolean };
        if (typeof parsed.includeBreaking === 'boolean') {
          return parsed.includeBreaking;
        }
      }
    } catch {
      // Ignore
    }
    return true;
  });

  const [followedAlertTopics, setFollowedAlertTopics] = useState<
    Exclude<TopicId, 'all'>[]
  >(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ALERT_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          followedTopics?: Exclude<TopicId, 'all'>[];
        };
        if (Array.isArray(parsed.followedTopics)) {
          return parsed.followedTopics;
        }
      }
    } catch {
      // Ignore
    }
    return DEFAULT_FOLLOWED_ALERT_TOPICS;
  });

  const [breakingAlerts, setBreakingAlerts] = useState<BreakingAlertItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ALERTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as Partial<BreakingAlertItem>[];
      return parsed.map((item) => ({
        id: item.id ?? `brk-${Date.now()}`,
        articleId: item.articleId ?? '',
        alertKind: item.alertKind === 'topic' ? 'topic' : 'breaking',
        topic: item.topic ?? 'world',
        headline: item.headline ?? '',
        summary: item.summary ?? '',
        sourceName: item.sourceName ?? 'Onyx Wire',
        topicLabel: item.topicLabel ?? 'World',
        regionLabel: item.regionLabel ?? 'International',
        detectedAt: item.detectedAt ?? '',
        read: Boolean(item.read),
      }));
    } catch {
      return [];
    }
  });

  const [activeToastAlert, setActiveToastAlert] = useState<BreakingAlertItem | null>(
    null
  );

  const seenBreakingKeysRef = useRef<Set<string>>(
    (() => {
      try {
        const raw = localStorage.getItem(STORAGE_SEEN_BREAKING_KEY);
        return new Set(raw ? (JSON.parse(raw) as string[]) : []);
      } catch {
        return new Set<string>();
      }
    })()
  );
  const lastFetchedMsRef = useRef<number>(0);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SAVED_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [savedArchiveMap, setSavedArchiveMap] = useState<Record<string, Article>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SAVED_CACHE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, Article>) : {};
    } catch {
      return {};
    }
  });

  const requestPhoneLocation = useCallback(
    (options?: { applyToActiveRegion?: boolean; userInitiated?: boolean }) => {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        if (options?.userInitiated) {
          setLocationError('Device location is not supported in this browser.');
        }
        return;
      }

      if (options?.userInitiated) {
        setIsLocatingPhone(true);
        setLocationError(null);
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const res = await fetch(
              `/api/region/geolocate?lat=${encodeURIComponent(String(latitude))}&lng=${encodeURIComponent(String(longitude))}`
            );
            if (!res.ok) {
              throw new Error('Could not resolve region from coordinates.');
            }
            const data = (await res.json()) as {
              detectedRegion?: RegionId;
              detectedCountry?: string;
              localityLabel?: string;
              countryName?: string;
            };
            const resolvedRegion =
              data.detectedRegion && DEFAULT_REGIONS.some((r) => r.id === data.detectedRegion)
                ? data.detectedRegion
                : inferRegionFromTimezone();
            const resolvedCountry = data.detectedCountry || 'all';
            const resolvedLabel = data.localityLabel || data.countryName || null;

            setDetectedRegion(resolvedRegion);
            setPriorityCountry(resolvedCountry);
            setDetectedLocationLabel(resolvedLabel);
            setLocationError(null);

            try {
              localStorage.setItem(
                STORAGE_DEVICE_GEO_KEY,
                JSON.stringify({
                  region: resolvedRegion,
                  country: resolvedCountry,
                  label: resolvedLabel,
                  updatedAt: Date.now(),
                })
              );
            } catch {
              // Ignore
            }

            if (options?.applyToActiveRegion) {
              setActiveRegion(resolvedRegion);
              setActiveCountry('all');
              setActiveSource('all');
              if (options?.userInitiated) {
                try {
                  localStorage.setItem(STORAGE_REGION_KEY, resolvedRegion);
                } catch {
                  // Ignore
                }
              }
            }
          } catch {
            if (options?.userInitiated) {
              setLocationError('Unable to resolve region from your device location right now.');
            }
          } finally {
            setIsLocatingPhone(false);
          }
        },
        (err) => {
          setIsLocatingPhone(false);
          if (options?.userInitiated) {
            setLocationError(
              err.code === err.PERMISSION_DENIED
                ? 'Location permission denied. Enable location access in your browser settings.'
                : 'Unable to read your phone location right now.'
            );
          }
        },
        {
          enableHighAccuracy: false,
          timeout: 8000,
          maximumAge: 10 * 60_000,
        }
      );
    },
    []
  );

  // Detect visitor region & load sources/regions metadata
  useEffect(() => {
    let active = true;
    let hasSavedPref = false;
    try {
      hasSavedPref = Boolean(localStorage.getItem(STORAGE_REGION_KEY));
    } catch {
      hasSavedPref = false;
    }

    Promise.all([
      fetch('/api/region').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/sources').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(
        ([regionData, sourcesData]: [
          {
            detectedRegion?: RegionId;
            detectedCountry?: string;
            method?: string;
            regions?: RegionOption[];
            countries?: CountryOption[];
          } | null,
          {
            sources?: NewsSourceOption[];
            contactEmail?: string;
            organizationName?: string;
          } | null,
        ]) => {
          if (!active) return;

          if (sourcesData?.sources && sourcesData.sources.length > 0) {
            setSources(sourcesData.sources);
          }
          if (typeof sourcesData?.contactEmail === 'string') {
            setContactEmail(sourcesData.contactEmail);
          }
          if (sourcesData?.organizationName) {
            setOrganizationName(sourcesData.organizationName);
          }
          if (regionData?.regions && regionData.regions.length > 0) {
            setRegions(regionData.regions);
          }
          if (regionData?.countries && regionData.countries.length > 0) {
            setCountries(regionData.countries);
          }

          const serverRegion =
            regionData?.detectedRegion && regionData.method !== 'default'
              ? regionData.detectedRegion
              : null;
          const tzRegion = inferRegionFromTimezone();
          const resolvedDetected = serverRegion ?? tzRegion;

          setDetectedRegion((prev) => prev ?? resolvedDetected);
          if (regionData?.detectedCountry && regionData.detectedCountry !== 'all') {
            setPriorityCountry((prev) => (prev === 'all' ? regionData.detectedCountry! : prev));
          }

          if (!hasSavedPref && resolvedDetected) {
            setActiveRegion((prev) =>
              serverRegion ? serverRegion : prev === 'international' ? resolvedDetected : prev
            );
          }
        }
      )
      .finally(() => {
        if (active) setRegionReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleOpenArticle = useCallback(
    (articleId: string) => {
      const replacingModal = navRef.current.isAlertsOpen || navRef.current.isSettingsOpen;
      navigateTo(
        {
          selectedArticleId: articleId,
          publicPage: null,
          isSettingsOpen: false,
          isAlertsOpen: false,
        },
        replacingModal ? 'replace' : 'push'
      );
      setActiveToastAlert((prev) =>
        prev?.articleId === articleId ? null : prev
      );
      setBreakingAlerts((prev) =>
        prev.map((a) => (a.articleId === articleId ? { ...a, read: true } : a))
      );
    },
    [navigateTo]
  );

  const handleNavigatePublicPage = useCallback(
    (page: PublicPageId) => {
      const replacingModal = navRef.current.isAlertsOpen || navRef.current.isSettingsOpen;
      navigateTo(
        {
          publicPage: page,
          selectedArticleId: null,
          isPastWeekActive: false,
          isExploreActive: false,
          showSavedOnly: false,
          isSettingsOpen: false,
          isAlertsOpen: false,
        },
        replacingModal ? 'replace' : 'push'
      );
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [navigateTo]
  );

  // Sync History API (popstate) for Android Back navigation across views, modals, and onboarding
  useEffect(() => {
    const existing = window.history.state as OnyxHistoryState | null;
    if (!existing?.onyxNav) {
      try {
        if (navRef.current.onboardingStep !== null) {
          window.history.replaceState(
            { onyxNav: true, depth: 0, ...navRef.current, onboardingStep: null },
            ''
          );
          window.history.pushState(
            { onyxNav: true, depth: 1, ...navRef.current, onboardingStep: 0 },
            ''
          );
        } else {
          window.history.replaceState(
            { onyxNav: true, depth: 0, ...navRef.current },
            ''
          );
        }
      } catch {
        // Ignore
      }
    } else if (
      navRef.current.onboardingStep === 0 &&
      typeof existing.onboardingStep !== 'number'
    ) {
      try {
        window.history.pushState(
          {
            onyxNav: true,
            depth: (typeof existing.depth === 'number' ? existing.depth : 0) + 1,
            ...navRef.current,
            onboardingStep: 0,
          },
          ''
        );
      } catch {
        // Ignore
      }
    }

    const handlePopState = (event: PopStateEvent) => {
      const prevOnboarding = navRef.current.onboardingStep;
      const st = event.state as OnyxHistoryState | null;
      const pathPage = getPublicPageFromPath(window.location.pathname);
      const nextOnboarding =
        st?.onyxNav && typeof st.onboardingStep === 'number'
          ? st.onboardingStep
          : null;

      if (prevOnboarding !== null && nextOnboarding === null) {
        try {
          localStorage.setItem(STORAGE_ONBOARDING_DONE_KEY, '1');
        } catch {
          // Ignore
        }
      }

      if (st?.onyxNav) {
        applyNavSnapshot({
          selectedArticleId: st.selectedArticleId ?? null,
          publicPage: st.publicPage ?? pathPage,
          isPastWeekActive: Boolean(st.isPastWeekActive),
          isExploreActive: Boolean(st.isExploreActive),
          showSavedOnly: Boolean(st.showSavedOnly),
          isSettingsOpen: Boolean(st.isSettingsOpen),
          isAlertsOpen: Boolean(st.isAlertsOpen),
          onboardingStep: nextOnboarding,
        });
      } else {
        applyNavSnapshot({
          selectedArticleId: null,
          publicPage: pathPage,
          isPastWeekActive: false,
          isExploreActive: false,
          showSavedOnly: false,
          isSettingsOpen: false,
          isAlertsOpen: false,
          onboardingStep: null,
        });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [applyNavSnapshot]);

  const handleOnboardingCompleteOrSkip = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_ONBOARDING_DONE_KEY, '1');
    } catch {
      // Ignore
    }
    const st = window.history.state as OnyxHistoryState | null;
    const currentStep = navRef.current.onboardingStep;
    if (
      st?.onyxNav &&
      typeof currentStep === 'number' &&
      typeof st.onboardingStep === 'number' &&
      st.depth > st.onboardingStep
    ) {
      applyNavSnapshot({ ...navRef.current, onboardingStep: null });
      try {
        window.history.go(-(st.onboardingStep + 1));
      } catch {
        navigateTo({ onboardingStep: null }, 'replace');
      }
    } else {
      navigateTo({ onboardingStep: null }, 'replace');
    }
  }, [applyNavSnapshot, navigateTo]);

  const handleOnboardingNext = useCallback(() => {
    const current = navRef.current.onboardingStep;
    if (current === null) return;
    if (current >= 3) {
      handleOnboardingCompleteOrSkip();
      return;
    }
    navigateTo({ onboardingStep: current + 1 }, 'push');
  }, [handleOnboardingCompleteOrSkip, navigateTo]);

  const handleOnboardingBack = useCallback(() => {
    const current = navRef.current.onboardingStep;
    if (current === null) return;
    if (current <= 0) {
      handleOnboardingCompleteOrSkip();
      return;
    }
    navigateBack({ onboardingStep: current - 1 });
  }, [handleOnboardingCompleteOrSkip, navigateBack]);

  const handleOnboardingSelectStep = useCallback(
    (targetStep: number) => {
      const clamped = Math.max(0, Math.min(3, targetStep));
      const current = navRef.current.onboardingStep;
      if (current === null || clamped === current) return;
      if (clamped < current) {
        const diff = current - clamped;
        const st = window.history.state as OnyxHistoryState | null;
        if (st?.onyxNav && st.depth >= diff) {
          try {
            window.history.go(-diff);
            return;
          } catch {
            // Fallback below
          }
        }
        navigateTo({ onboardingStep: clamped }, 'replace');
      } else {
        for (let step = current + 1; step <= clamped; step++) {
          navigateTo({ onboardingStep: step }, 'push');
        }
      }
    },
    [navigateTo]
  );

  const handleShowIntroAgain = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_ONBOARDING_DONE_KEY);
    } catch {
      // Ignore
    }
    const st = window.history.state as OnyxHistoryState | null;
    const mode = st?.onyxNav && st.depth > 0 ? 'replace' : 'push';
    navigateTo({ isSettingsOpen: false, onboardingStep: 0 }, mode);
  }, [navigateTo]);

  // Register Service Worker for mobile notification bar delivery & handle tap-to-open deep links
  useEffect(() => {
    void registerNotificationServiceWorker();

    const params = new URLSearchParams(window.location.search);
    const articleParam = params.get('article');
    if (articleParam) {
      try {
        const cleanUrl = `${window.location.pathname}${window.location.hash}`;
        window.history.replaceState(
          { onyxNav: true, depth: 0, ...navRef.current },
          '',
          cleanUrl
        );
      } catch {
        // Ignore
      }
      handleOpenArticle(articleParam);
    }

    if ('serviceWorker' in navigator) {
      const handleSwMessage = (event: MessageEvent) => {
        const data = event.data as { type?: string; articleId?: string } | undefined;
        if (
          data?.type === 'OPEN_ARTICLE_FROM_NOTIFICATION' &&
          data.articleId
        ) {
          handleOpenArticle(data.articleId);
        }
      };
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
      return () => {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      };
    }
    return undefined;
  }, [handleOpenArticle]);

  const dispatchBrowserNotification = useCallback(
    (item: BreakingAlertItem) => {
      if (!browserAlertsEnabled) return;
      void showSystemNotification(item, (articleId) => {
        handleOpenArticle(articleId);
      });
    },
    [browserAlertsEnabled, handleOpenArticle]
  );

  const processBreakingDispatches = useCallback(
    (incoming: Article[], maxAlerts = 1) => {
      if (incoming.length === 0) return;
      if (!includeBreakingAlerts && followedAlertTopics.length === 0) return;

      const createdAlerts: BreakingAlertItem[] = [];
      const detectedTime = new Date().toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      });

      for (const article of incoming) {
        if (createdAlerts.length >= maxAlerts) break;
        const isBreakingMatch =
          includeBreakingAlerts &&
          (article.tier === 'lead' || article.tier === 'feature');
        const isTopicMatch = followedAlertTopics.includes(article.topic);

        if (!isBreakingMatch && !isTopicMatch) continue;

        const key = normalizeBreakingKey(article.headline);
        if (!key || seenBreakingKeysRef.current.has(key)) continue;

        seenBreakingKeysRef.current.add(key);
        createdAlerts.push({
          id: `brk-${Date.now()}-${createdAlerts.length}`,
          articleId: article.id,
          alertKind: isBreakingMatch ? 'breaking' : 'topic',
          topic: article.topic,
          headline: article.headline,
          summary: article.deck,
          sourceName: article.sourceName ?? 'Onyx Wire',
          topicLabel: article.topicLabel,
          regionLabel: article.regionLabel ?? 'International',
          detectedAt: detectedTime,
          read: false,
        });
      }

      if (createdAlerts.length === 0) return;

      try {
        const recentKeys = Array.from(seenBreakingKeysRef.current).slice(-120);
        seenBreakingKeysRef.current = new Set(recentKeys);
        localStorage.setItem(STORAGE_SEEN_BREAKING_KEY, JSON.stringify(recentKeys));
      } catch {
        // Ignore
      }

      setBreakingAlerts((prev) => {
        const existingKeys = new Set(
          prev.map((a) => normalizeBreakingKey(a.headline))
        );
        const uniqueNew = createdAlerts.filter(
          (a) => !existingKeys.has(normalizeBreakingKey(a.headline))
        );
        return [...uniqueNew, ...prev].slice(0, 20);
      });

      const newest = createdAlerts[0];
      if (inAppAlertsEnabled) {
        setActiveToastAlert(newest);
      }
      dispatchBrowserNotification(newest);
    },
    [
      dispatchBrowserNotification,
      followedAlertTopics,
      inAppAlertsEnabled,
      includeBreakingAlerts,
    ]
  );

  const loadLiveNews = useCallback(
    async (
      region: RegionId,
      country: string,
      topic: TopicId,
      source: SourceId,
      forceRefresh = false,
      silent = false
    ) => {
      if (!silent) {
        setIsLoadingLive(true);
      }
      setLiveError(null);
      try {
        const params = new URLSearchParams({
          region,
          country,
          topic,
          source,
          priorityRegion: detectedRegion ?? 'international',
          priorityCountry,
        });
        if (forceRefresh) {
          params.set('refresh', '1');
        }
        const res = await fetch(`/api/news?${params.toString()}`);
        if (!res.ok) {
          throw new Error(`Feed request failed (${res.status})`);
        }
        const data = (await res.json()) as {
          articles?: Article[];
          fetchedAt?: string;
        };
        const incoming = data.articles ?? [];
        setLiveArticles(incoming);
        lastFetchedMsRef.current = Date.now();
        if (data.fetchedAt) {
          const time = new Date(data.fetchedAt).toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          });
          setLastFetchedLabel(time);
        }
        processBreakingDispatches(incoming, forceRefresh ? 2 : 1);
      } catch (err) {
        if (!silent) {
          setLiveError(
            err instanceof Error ? err.message : 'Could not fetch live news feeds.'
          );
        }
      } finally {
        if (!silent) {
          setIsLoadingLive(false);
        }
      }
    },
    [detectedRegion, priorityCountry, processBreakingDispatches]
  );

  // Fetch live feeds once region is resolved and whenever filters change
  useEffect(() => {
    if (regionReady) {
      void loadLiveNews(activeRegion, activeCountry, activeTopic, activeSource, false);
    }
  }, [regionReady, activeRegion, activeCountry, activeTopic, activeSource, loadLiveNews]);

  // Keep live wire and breaking news alerts updated automatically every 2 minutes and on tab focus
  useEffect(() => {
    if (!regionReady) return;

    const pollInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadLiveNews(
          activeRegion,
          activeCountry,
          activeTopic,
          activeSource,
          true,
          true
        );
      }
    }, 120_000);

    const handleVisibilityOrFocus = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastFetchedMsRef.current > 90_000
      ) {
        void loadLiveNews(
          activeRegion,
          activeCountry,
          activeTopic,
          activeSource,
          true,
          true
        );
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(pollInterval);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [regionReady, activeRegion, activeCountry, activeTopic, activeSource, loadLiveNews]);

  const pastWeekMeta = useMemo(() => {
    const now = new Date();
    const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const toKey = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const days: { dateKey: string; label: string; shortPublished: string }[] = [];
    for (let offset = 1; offset <= 7; offset++) {
      const d = new Date(todayLocal.getFullYear(), todayLocal.getMonth(), todayLocal.getDate() - offset);
      const dateKey = toKey(d);
      const shortPublished = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      const shortChip = new Intl.DateTimeFormat(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }).format(d);
      const label = offset === 1 ? `Yesterday (${shortChip})` : shortChip;
      days.push({ dateKey, label, shortPublished });
    }

    const weekStart = new Date(todayLocal.getFullYear(), todayLocal.getMonth(), todayLocal.getDate() - 7);
    const yesterday = new Date(todayLocal.getFullYear(), todayLocal.getMonth(), todayLocal.getDate() - 1);
    const fmtRange = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
    const rangeLabel = `${fmtRange.format(weekStart)} – ${fmtRange.format(yesterday)}, ${yesterday.getFullYear()}`;

    return {
      todayKey: toKey(todayLocal),
      tzOffset: now.getTimezoneOffset(),
      weekStartMs: weekStart.getTime(),
      todayStartMs: todayLocal.getTime(),
      days,
      rangeLabel,
    };
  }, []);

  // Archive any live stories published in the past 7 days into localStorage
  const archivedPastWeekArticles = useMemo(() => {
    let stored: Article[] = [];
    try {
      const raw = localStorage.getItem(STORAGE_PAST_WEEK_ARCHIVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { items?: Article[] };
        if (Array.isArray(parsed.items)) {
          stored = parsed.items.filter(
            (a) =>
              a.publishedTimestamp !== undefined &&
              a.publishedTimestamp >= pastWeekMeta.weekStartMs &&
              a.publishedTimestamp < pastWeekMeta.todayStartMs
          );
        }
      }
    } catch {
      // Ignore storage errors
    }

    const fromLive = liveArticles
      .filter(
        (a) =>
          a.publishedTimestamp !== undefined &&
          a.publishedTimestamp >= pastWeekMeta.weekStartMs &&
          a.publishedTimestamp < pastWeekMeta.todayStartMs
      )
      .map((a) => {
        const d = new Date(a.publishedTimestamp!);
        const archiveDateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        return { ...a, archiveDateKey };
      });

    const combinedMap = new Map<string, Article>();
    for (const a of [...fromLive, ...stored]) {
      combinedMap.set(a.id, a);
    }
    const merged = Array.from(combinedMap.values())
      .sort((a, b) => (b.publishedTimestamp ?? 0) - (a.publishedTimestamp ?? 0))
      .slice(0, 60);

    if (merged.length > 0) {
      try {
        localStorage.setItem(
          STORAGE_PAST_WEEK_ARCHIVE_KEY,
          JSON.stringify({ items: merged })
        );
      } catch {
        // Ignore quota errors
      }
    }
    return merged;
  }, [liveArticles, pastWeekMeta]);

  useEffect(() => {
    if (!regionReady) return;
    let cancelled = false;
    setIsLoadingPastWeek(true);
    const params = new URLSearchParams({
      today: pastWeekMeta.todayKey,
      tzOffset: String(pastWeekMeta.tzOffset),
      region: activeRegion,
    });
    fetch(`/api/news/past-week?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('HTTP error'))))
      .then((data: { articles?: Article[] }) => {
        if (!cancelled && Array.isArray(data.articles)) {
          setPastWeekApiArticles(data.articles);
        }
      })
      .catch(() => {
        // Fallback cleanly to locally archived past-week articles
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingPastWeek(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [regionReady, activeRegion, pastWeekMeta.todayKey, pastWeekMeta.tzOffset]);

  const pastWeekArticles = useMemo(() => {
    const seenHeadlines = new Set<string>();
    const result: Article[] = [];
    for (const a of [...pastWeekApiArticles, ...archivedPastWeekArticles]) {
      if (
        a.publishedTimestamp !== undefined &&
        (a.publishedTimestamp < pastWeekMeta.weekStartMs ||
          a.publishedTimestamp >= pastWeekMeta.todayStartMs)
      ) {
        continue;
      }
      const norm = a.headline.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 64);
      if (!norm || seenHeadlines.has(norm)) continue;
      seenHeadlines.add(norm);
      result.push(a);
    }
    result.sort((a, b) => (b.publishedTimestamp ?? 0) - (a.publishedTimestamp ?? 0));
    return result;
  }, [pastWeekApiArticles, archivedPastWeekArticles, pastWeekMeta.weekStartMs, pastWeekMeta.todayStartMs]);

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [isDark]);

  // Persist saved bookmarks & snapshots
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_CACHE_KEY, JSON.stringify(savedArchiveMap));
    } catch {
      // Ignore
    }
  }, [savedArchiveMap]);


  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ALERTS_KEY, JSON.stringify(breakingAlerts));
    } catch {
      // Ignore
    }
  }, [breakingAlerts]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_ALERT_PREFS_KEY,
        JSON.stringify({
          inApp: inAppAlertsEnabled,
          browser: browserAlertsEnabled,
          includeBreaking: includeBreakingAlerts,
          followedTopics: followedAlertTopics,
        })
      );
    } catch {
      // Ignore
    }
  }, [
    inAppAlertsEnabled,
    browserAlertsEnabled,
    includeBreakingAlerts,
    followedAlertTopics,
  ]);

  const handleToggleFollowedTopic = useCallback(
    (topic: Exclude<TopicId, 'all'>) => {
      setFollowedAlertTopics((prev) =>
        prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
      );
    },
    []
  );

  const handleRequestBrowserNotifications = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    try {
      await registerNotificationServiceWorker();
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      if (permission === 'granted') {
        setBrowserAlertsEnabled(true);
        const latest =
          liveArticles.find(
            (a) =>
              (includeBreakingAlerts && (a.tier === 'lead' || a.tier === 'feature')) ||
              followedAlertTopics.includes(a.topic)
          ) ??
          liveArticles[0];
        if (latest) {
          const confirmItem: BreakingAlertItem = {
            id: `brk-enabled-${Date.now()}`,
            articleId: latest.id,
            alertKind:
              includeBreakingAlerts && (latest.tier === 'lead' || latest.tier === 'feature')
                ? 'breaking'
                : 'topic',
            topic: latest.topic,
            headline: latest.headline,
            summary: latest.deck,
            sourceName: latest.sourceName ?? 'Onyx Wire',
            topicLabel: latest.topicLabel,
            regionLabel: latest.regionLabel ?? 'International',
            detectedAt: new Date().toLocaleTimeString([], {
              hour: 'numeric',
              minute: '2-digit',
            }),
            read: false,
          };
          void showSystemNotification(confirmItem, (articleId) => {
            handleOpenArticle(articleId);
          });
        }
      } else {
        setBrowserAlertsEnabled(false);
      }
    } catch {
      setNotificationPermission(getNotificationPermissionState());
    }
  }, [
    followedAlertTopics,
    handleOpenArticle,
    includeBreakingAlerts,
    liveArticles,
  ]);

  const handleSendTestBreakingAlert = useCallback(() => {
    const pool = liveArticles;
    const candidate =
      pool.find(
        (a) =>
          (followedAlertTopics.length > 0 &&
            followedAlertTopics.includes(a.topic)) ||
          (includeBreakingAlerts && a.tier === 'lead')
      ) ?? pool[0];
    if (!candidate) return;

    const isTopicPreferred =
      followedAlertTopics.includes(candidate.topic) && !includeBreakingAlerts;
    const alertKind: 'breaking' | 'topic' = isTopicPreferred
      ? 'topic'
      : candidate.tier === 'lead' || candidate.tier === 'feature'
        ? 'breaking'
        : 'topic';

    const testItem: BreakingAlertItem = {
      id: `brk-test-${Date.now()}`,
      articleId: candidate.id,
      alertKind,
      topic: candidate.topic,
      headline: candidate.headline,
      summary: candidate.deck,
      sourceName: candidate.sourceName ?? 'Onyx Wire',
      topicLabel: candidate.topicLabel,
      regionLabel: candidate.regionLabel ?? 'International',
      detectedAt: new Date().toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      }),
      read: false,
    };

    setBreakingAlerts((prev) => [testItem, ...prev.slice(0, 19)]);
    if (inAppAlertsEnabled) {
      setActiveToastAlert(testItem);
    }
    void showSystemNotification(testItem, (articleId) => {
      handleOpenArticle(articleId);
    });
  }, [
    followedAlertTopics,
    handleOpenArticle,
    inAppAlertsEnabled,
    includeBreakingAlerts,
    liveArticles,
  ]);


  const activeEditionPool = liveArticles;

  const allKnownArticlesMap = useMemo(() => {
    const map = new Map<string, Article>();
    for (const a of Object.values(savedArchiveMap)) map.set(a.id, a);
    for (const a of pastWeekArticles) map.set(a.id, a);
    for (const a of liveArticles) map.set(a.id, a);
    return map;
  }, [liveArticles, pastWeekArticles, savedArchiveMap]);

  const handleToggleSave = (articleId: string) => {
    const isRemoving = savedIds.includes(articleId);
    const target = allKnownArticlesMap.get(articleId);

    setSavedIds((prev) =>
      isRemoving ? prev.filter((id) => id !== articleId) : [...prev, articleId]
    );
    if (!isRemoving && target) {
      setSavedArchiveMap((prev) => ({ ...prev, [articleId]: target }));
    }
  };

  const handleSelectRegion = (region: RegionId) => {
    navigateTo(
      { selectedArticleId: null, publicPage: null, showSavedOnly: false },
      'replace'
    );
    setActiveRegion(region);
    setActiveCountry('all');
    setActiveSource('all');
    try {
      localStorage.setItem(STORAGE_REGION_KEY, region);
    } catch {
      // Ignore
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectCountry = (countryCode: string) => {
    navigateTo(
      {
        selectedArticleId: null,
        publicPage: null,
        showSavedOnly: false,
        isPastWeekActive: false,
      },
      'replace'
    );
    setActiveCountry(countryCode);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectTopic = (topic: TopicId) => {
    const enteringExplore = !navRef.current.isExploreActive && topic !== 'all';
    navigateTo(
      {
        selectedArticleId: null,
        publicPage: null,
        showSavedOnly: false,
        isPastWeekActive: false,
        isExploreActive: navRef.current.isExploreActive || topic !== 'all',
        isSettingsOpen: false,
        isAlertsOpen: false,
      },
      enteringExplore ? 'push' : 'replace'
    );
    setActiveTopic(topic);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectSource = (source: SourceId) => {
    const enteringExplore = !navRef.current.isExploreActive && source !== 'all';
    navigateTo(
      {
        selectedArticleId: null,
        publicPage: null,
        showSavedOnly: false,
        isPastWeekActive: false,
        isExploreActive: navRef.current.isExploreActive || source !== 'all',
        isSettingsOpen: false,
        isAlertsOpen: false,
      },
      enteringExplore ? 'push' : 'replace'
    );
    setActiveSource(source);
    if (source !== 'all') {
      setActiveCountry('all');
      setActiveTopic('all');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleNavigateHome = () => {
    setActiveTopic('all');
    setActiveCountry('all');
    setActiveSource('all');
    setSearchQuery('');
    const st = window.history.state as OnyxHistoryState | null;
    if (
      st?.onyxNav &&
      st.depth === 1 &&
      !navRef.current.selectedArticleId &&
      !navRef.current.publicPage
    ) {
      navigateBack({
        selectedArticleId: null,
        publicPage: null,
        showSavedOnly: false,
        isExploreActive: false,
        isPastWeekActive: false,
      });
    } else {
      navigateTo(
        {
          selectedArticleId: null,
          publicPage: null,
          showSavedOnly: false,
          isExploreActive: false,
          isPastWeekActive: false,
          isSettingsOpen: false,
          isAlertsOpen: false,
        },
        'push'
      );
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleNavigateExplore = () => {
    navigateTo(
      {
        selectedArticleId: null,
        publicPage: null,
        showSavedOnly: false,
        isPastWeekActive: false,
        isExploreActive: true,
        isSettingsOpen: false,
        isAlertsOpen: false,
      },
      'push'
    );
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenPastWeek = () => {
    setSelectedPastWeekDay('all');
    navigateTo(
      {
        selectedArticleId: null,
        publicPage: null,
        showSavedOnly: false,
        isExploreActive: false,
        isPastWeekActive: true,
        isSettingsOpen: false,
        isAlertsOpen: false,
      },
      'push'
    );
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectPastWeekDay = (dayKey: string) => {
    setSelectedPastWeekDay(dayKey);
    if (dayKey === 'all') return;
    const existingForDay = pastWeekArticles.filter((a) => a.archiveDateKey === dayKey);
    if (existingForDay.length >= 4) return;
    setIsLoadingPastWeek(true);
    const params = new URLSearchParams({
      today: pastWeekMeta.todayKey,
      date: dayKey,
      tzOffset: String(pastWeekMeta.tzOffset),
      region: activeRegion,
    });
    fetch(`/api/news/past-week?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('HTTP error'))))
      .then((data: { articles?: Article[] }) => {
        if (Array.isArray(data.articles) && data.articles.length > 0) {
          setPastWeekApiArticles((prev) => {
            const byId = new Map<string, Article>();
            for (const item of [...data.articles!, ...prev]) {
              byId.set(item.id, item);
            }
            return Array.from(byId.values());
          });
        }
      })
      .catch(() => {
        // Ignore single-day fetch errors
      })
      .finally(() => {
        setIsLoadingPastWeek(false);
      });
  };

  const handleResetToInternational = () => {
    navigateTo(
      {
        selectedArticleId: null,
        publicPage: null,
        showSavedOnly: false,
        isExploreActive: false,
        isPastWeekActive: false,
        isSettingsOpen: false,
        isAlertsOpen: false,
      },
      'replace'
    );
    setActiveRegion('international');
    setActiveCountry('all');
    setActiveTopic('all');
    setActiveSource('all');
    setSearchQuery('');
    try {
      localStorage.setItem(STORAGE_REGION_KEY, 'international');
    } catch {
      // Ignore
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleClearAllLocalData = useCallback(() => {
    const keys = [
      STORAGE_SAVED_KEY,
      STORAGE_SAVED_CACHE_KEY,
      STORAGE_THEME_KEY,
      STORAGE_REGION_KEY,
      STORAGE_DEVICE_GEO_KEY,
      STORAGE_ALERTS_KEY,
      STORAGE_SEEN_BREAKING_KEY,
      STORAGE_ALERT_PREFS_KEY,
      STORAGE_PAST_WEEK_ARCHIVE_KEY,
    ];
    try {
      for (const key of keys) {
        localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
    const defaultRegion = inferRegionFromTimezone();
    setSavedIds([]);
    setSavedArchiveMap({});
    setBreakingAlerts([]);
    setActiveToastAlert(null);
    seenBreakingKeysRef.current = new Set<string>();
    setInAppAlertsEnabled(true);
    setBrowserAlertsEnabled(false);
    setIncludeBreakingAlerts(true);
    setFollowedAlertTopics(DEFAULT_FOLLOWED_ALERT_TOPICS);
    setIsDark(false);
    setDetectedRegion(defaultRegion);
    setActiveRegion(defaultRegion);
    setPriorityCountry('all');
    setDetectedLocationLabel(null);
    setLocationError(null);
    setActiveCountry('all');
    setActiveTopic('all');
    setActiveSource('all');
    setSearchQuery('');
    setLocalDataCleared(true);
    window.setTimeout(() => {
      setLocalDataCleared(false);
    }, 5000);
  }, []);

  const handleToggleSavedView = () => {
    if (navRef.current.showSavedOnly && !navRef.current.isSettingsOpen) {
      navigateBack({ showSavedOnly: false });
    } else {
      navigateTo(
        {
          selectedArticleId: null,
          publicPage: null,
          isExploreActive: false,
          isPastWeekActive: false,
          showSavedOnly: true,
          isSettingsOpen: false,
          isAlertsOpen: false,
        },
        navRef.current.isSettingsOpen ? 'replace' : 'push'
      );
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };



  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    if (showSavedOnly) {
      return savedIds
        .map((id) => allKnownArticlesMap.get(id))
        .filter((a): a is Article => Boolean(a))
        .filter((article) => {
          if (!q) return true;
          return (
            article.headline.toLowerCase().includes(q) ||
            article.deck.toLowerCase().includes(q) ||
            article.byline.toLowerCase().includes(q) ||
            article.topicLabel.toLowerCase().includes(q) ||
            (article.sourceName ?? '').toLowerCase().includes(q)
          );
        });
    }

    return activeEditionPool.filter((article) => {
      if (activeTopic !== 'all' && article.topic !== activeTopic) {
        return false;
      }
      if (activeSource !== 'all' && article.sourceId !== activeSource) {
        return false;
      }
      if (q) {
        const matchesText =
          article.headline.toLowerCase().includes(q) ||
          article.deck.toLowerCase().includes(q) ||
          article.byline.toLowerCase().includes(q) ||
          article.topicLabel.toLowerCase().includes(q) ||
          article.dateline.toLowerCase().includes(q) ||
          (article.sourceName ?? '').toLowerCase().includes(q) ||
          (article.regionLabel ?? '').toLowerCase().includes(q);
        if (!matchesText) return false;
      }
      return true;
    });
  }, [
    showSavedOnly,
    savedIds,
    allKnownArticlesMap,
    activeEditionPool,
    activeTopic,
    activeSource,
    searchQuery,
  ]);

  const activeArticle = selectedArticleId
    ? allKnownArticlesMap.get(selectedArticleId) ?? null
    : null;

  const relatedArticles = useMemo(() => {
    if (!activeArticle) return [];
    const pool = activeEditionPool;
    const sameTopic = pool.filter(
      (a) => a.id !== activeArticle.id && a.topic === activeArticle.topic
    );
    const otherTopics = pool.filter(
      (a) => a.id !== activeArticle.id && a.topic !== activeArticle.topic
    );
    return [...sameTopic, ...otherTopics].slice(0, 4);
  }, [activeArticle, activeEditionPool]);

  const unreadAlertsCount = useMemo(
    () => breakingAlerts.filter((a) => !a.read).length,
    [breakingAlerts]
  );

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <div id="top" className="min-h-screen flex flex-col overflow-x-clip bg-[#F8FAFC] dark:bg-[#0B0F17] text-[#0F172A] dark:text-[#F8FAFC]">
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="bg-amber-600 dark:bg-amber-700 text-white text-xs font-semibold px-4 py-2 text-center flex items-center justify-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>You are offline. Showing cached headlines and saved stories.</span>
        </div>
      )}

      <BreakingAlertToast
        alert={activeToastAlert}
        onDismiss={() => setActiveToastAlert(null)}
        onOpenArticle={(id) => handleOpenArticle(id)}
      />

      {!activeArticle && (
        <Header
          onNavigateHome={handleNavigateHome}
          onNavigateExplore={handleNavigateExplore}
          onSelectTopic={handleSelectTopic}
          onOpenAlerts={() => navigateTo({ isAlertsOpen: true }, 'push')}
          onOpenSettings={() => navigateTo({ isSettingsOpen: true }, 'push')}
          activeTopic={activeTopic}
          isExploreActive={isExploreActive}
          unreadAlertsCount={unreadAlertsCount}
        />
      )}

      {!activeArticle && !isPastWeekActive && !publicPage && (
        <EditionToolbar
          isExploreActive={isExploreActive && !showSavedOnly}
          activeSource={activeSource}
          sources={sources}
          onSelectSource={handleSelectSource}
          activeTopic={activeTopic}
          onSelectTopic={handleSelectTopic}
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setSearchQuery(q);
            navigateTo(
              {
                publicPage: null,
                isPastWeekActive: false,
                isExploreActive: true,
                ...(showSavedOnly && q.trim() ? { showSavedOnly: false } : {}),
              },
              navRef.current.isExploreActive ? 'replace' : 'push'
            );
          }}
          showSavedOnly={showSavedOnly}
        />
      )}

      <main className="flex-1 min-w-0 pb-20 md:pb-6">
        {activeArticle ? (
          <ArticleReader
            article={activeArticle}
            relatedArticles={relatedArticles}
            contactEmail={contactEmail}
            onBack={() => navigateBack({ selectedArticleId: null })}
            onSelectArticle={(id) => handleOpenArticle(id)}
            onSelectTopic={handleSelectTopic}
          />
        ) : publicPage ? (
          <PublicPolicyPage
            page={publicPage}
            sources={sources}
            contactEmail={contactEmail}
            organizationName={organizationName}
            onBack={() => navigateBack({ publicPage: null })}
            onNavigatePage={handleNavigatePublicPage}
            onClearAllLocalData={handleClearAllLocalData}
            localDataCleared={localDataCleared}
          />
        ) : (
          <FrontPage
            articles={filteredArticles}
            allArticles={activeEditionPool}
            activeRegion={activeRegion}
            regions={regions}
            activeCountry={activeCountry}
            countries={countries}
            activeTopic={activeTopic}
            activeSource={activeSource}
            sources={sources}
            isLoadingLive={isLoadingLive}
            liveError={liveError}
            lastFetchedLabel={lastFetchedLabel}
            searchQuery={searchQuery}
            showSavedOnly={showSavedOnly}
            isExploreActive={isExploreActive && !showSavedOnly}
            pastWeekArticles={pastWeekArticles}
            pastWeekDays={pastWeekMeta.days}
            selectedPastWeekDay={selectedPastWeekDay}
            isPastWeekActive={isPastWeekActive}
            isLoadingPastWeek={isLoadingPastWeek}
            savedIds={savedIds}
            onOpenArticle={(id) => handleOpenArticle(id)}
            onToggleSave={handleToggleSave}
            onSelectTopic={handleSelectTopic}
            onSelectRegion={handleSelectRegion}
            onSelectSource={handleSelectSource}
            onRetryLive={() =>
              void loadLiveNews(activeRegion, activeCountry, activeTopic, activeSource, true)
            }
            onResetFilters={handleResetToInternational}
            onOpenPastWeek={handleOpenPastWeek}
            onSelectPastWeekDay={handleSelectPastWeekDay}
            onBackFromPastWeek={() => {
              navigateBack({ isPastWeekActive: false });
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
          />
        )}
      </main>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => navigateBack({ isSettingsOpen: false })}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        activeRegion={activeRegion}
        detectedRegion={detectedRegion}
        detectedLocationLabel={detectedLocationLabel}
        isLocatingPhone={isLocatingPhone}
        locationError={locationError}
        onRequestPhoneLocation={() =>
          requestPhoneLocation({ applyToActiveRegion: true, userInitiated: true })
        }
        regions={regions}
        onSelectRegion={handleSelectRegion}
        activeCountry={activeCountry}
        countries={countries}
        onSelectCountry={handleSelectCountry}
        activeSource={activeSource}
        sources={sources}
        onSelectSource={handleSelectSource}
        activeTopic={activeTopic}
        onSelectTopic={handleSelectTopic}
        isLoadingLive={isLoadingLive}
        onRefreshLive={() =>
          void loadLiveNews(activeRegion, activeCountry, activeTopic, activeSource, true)
        }
        showSavedOnly={showSavedOnly}
        onToggleSavedOnly={handleToggleSavedView}
        savedCount={savedIds.length}
        onClearSaved={() => {
          setSavedIds([]);
          setSavedArchiveMap({});
          navigateTo({ showSavedOnly: false }, 'replace');
        }}
        onResetAll={handleResetToInternational}
        onClearAllLocalData={handleClearAllLocalData}
        localDataCleared={localDataCleared}
        onShowIntroAgain={handleShowIntroAgain}
        onNavigatePage={handleNavigatePublicPage}
        inAppAlertsEnabled={inAppAlertsEnabled}
        onToggleInAppAlerts={() => setInAppAlertsEnabled((prev) => !prev)}
        browserAlertsEnabled={browserAlertsEnabled}
        notificationPermission={notificationPermission}
        onRequestBrowserNotifications={() => void handleRequestBrowserNotifications()}
        onToggleBrowserAlerts={() => setBrowserAlertsEnabled((prev) => !prev)}
        unreadAlertsCount={unreadAlertsCount}
        onOpenAlertsCenter={() =>
          navigateTo({ isSettingsOpen: false, isAlertsOpen: true }, 'replace')
        }
        includeBreakingAlerts={includeBreakingAlerts}
        onToggleIncludeBreakingAlerts={() =>
          setIncludeBreakingAlerts((prev) => !prev)
        }
        followedAlertTopics={followedAlertTopics}
        onToggleFollowedTopic={handleToggleFollowedTopic}
      />

      <BreakingAlertsModal
        isOpen={isAlertsOpen}
        onClose={() => navigateBack({ isAlertsOpen: false })}
        alerts={breakingAlerts}
        inAppAlertsEnabled={inAppAlertsEnabled}
        onToggleInAppAlerts={() => setInAppAlertsEnabled((prev) => !prev)}
        browserAlertsEnabled={browserAlertsEnabled}
        notificationPermission={notificationPermission}
        onRequestBrowserNotifications={() => void handleRequestBrowserNotifications()}
        onToggleBrowserAlerts={() => setBrowserAlertsEnabled((prev) => !prev)}
        includeBreakingAlerts={includeBreakingAlerts}
        onToggleIncludeBreakingAlerts={() =>
          setIncludeBreakingAlerts((prev) => !prev)
        }
        followedAlertTopics={followedAlertTopics}
        onToggleFollowedTopic={handleToggleFollowedTopic}
        isCheckingNow={isLoadingLive}
        onCheckNow={() => {
          void loadLiveNews(
            activeRegion,
            activeCountry,
            activeTopic,
            activeSource,
            true
          );
        }}
        onSendTestAlert={handleSendTestBreakingAlert}
        onOpenArticle={(id) => handleOpenArticle(id)}
        onMarkAllRead={() =>
          setBreakingAlerts((prev) => prev.map((a) => ({ ...a, read: true })))
        }
        onClearAlerts={() => {
          setBreakingAlerts([]);
          setActiveToastAlert(null);
        }}
      />

      <MobileBottomNav
        showSavedOnly={showSavedOnly}
        isArticleOpen={Boolean(activeArticle)}
        isExploreActive={isExploreActive}
        savedCount={savedIds.length}
        onNavigateHome={handleNavigateHome}
        onNavigateExplore={handleNavigateExplore}
        onToggleSaved={handleToggleSavedView}
      />

      {onboardingStep !== null && (
        <ErrorBoundary fallback={null}>
          <OnboardingFlow
            currentStep={onboardingStep}
            onSelectStep={handleOnboardingSelectStep}
            onNext={handleOnboardingNext}
            onBack={handleOnboardingBack}
            onSkip={handleOnboardingCompleteOrSkip}
            onComplete={handleOnboardingCompleteOrSkip}
          />
        </ErrorBoundary>
      )}

      {showSplash && (
        <ErrorBoundary fallback={null}>
          <SplashScreen onComplete={() => setShowSplash(false)} />
        </ErrorBoundary>
      )}
    </div>
  );
}
