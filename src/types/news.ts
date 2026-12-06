export type TopicId =
  | 'all'
  | 'world'
  | 'technology'
  | 'science'
  | 'economy'
  | 'culture'
  | 'health'
  | 'sports'
  | 'opinion';

export type RegionId =
  | 'all'
  | 'international'
  | 'east-africa'
  | 'africa'
  | 'europe'
  | 'asia'
  | 'americas'
  | 'middle-east';

export interface RegionOption {
  id: RegionId;
  label: string;
  description: string;
}

export interface CountryOption {
  code: string;
  label: string;
  region: RegionId;
}

export interface TopicDesk {
  id: TopicId;
  label: string;
  shortLabel: string;
}

export interface MarginNote {
  index: string;
  title: string;
  body: string;
}

export interface KeyMetric {
  label: string;
  value: string;
  context: string;
}

export interface ArticleSection {
  subheading?: string;
  paragraphs: string[];
}

export type SourceId =
  | 'all'
  | 'bbc'
  | 'guardian'
  | 'npr'
  | 'cnbc'
  | 'arstechnica'
  | 'huggingface'
  | 'hackernews'
  | 'googleai'
  | 'openai'
  | 'mitai'
  | 'aljazeera'
  | 'spaceflight'
  | 'allafrica'
  | 'capitalfm'
  | 'africanews'
  | 'dw'
  | 'cna'
  | 'skysports'
  | 'espn';

export interface NewsSourceOption {
  id: SourceId;
  name: string;
  coverage: string;
}

export interface Article {
  id: string;
  slug: string;
  topic: Exclude<TopicId, 'all'>;
  topicLabel: string;
  tier: 'lead' | 'feature' | 'culture' | 'dispatch';
  headline: string;
  deck: string;
  byline: string;
  dateline: string;
  publishedAt: string;
  readTimeMinutes: number;
  image?: string;
  imageAlt?: string;
  figCaption?: string;
  briefingSummary: string;
  pullQuote: {
    quote: string;
    attribution: string;
  };
  sections: ArticleSection[];
  keyMetrics: KeyMetric[];
  marginNotes: MarginNote[];
  citations: string[];
  sourceId?: Exclude<SourceId, 'all'>;
  sourceName?: string;
  externalUrl?: string;
  region?: RegionId;
  regionLabel?: string;
  isLive?: boolean;
  publishedTimestamp?: number;
  archiveDateKey?: string;
}

export interface BreakingAlertItem {
  id: string;
  articleId: string;
  alertKind: 'breaking' | 'topic';
  topic: Exclude<TopicId, 'all'>;
  headline: string;
  summary: string;
  sourceName: string;
  topicLabel: string;
  regionLabel: string;
  detectedAt: string;
  read: boolean;
}

export type NotificationPermissionState =
  | 'default'
  | 'granted'
  | 'denied'
  | 'unsupported';

export type SportsLeagueId = 'PL' | 'CL' | 'PD' | 'NBA';

export interface SportsMatch {
  id: string;
  league: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: string;
  awayScore: string;
  statusLabel: string;
  state: 'pre' | 'in' | 'post';
  kickoffLabel: string;
  kickoffIso?: string;
}

export interface SportsStandingRow {
  position: number;
  team: string;
  played: number;
  points: number;
  goalDifference: number;
}
