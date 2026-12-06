import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { Article } from './src/types/news.ts';
import {
  initDatabase,
  persistLiveArticlesBatch,
} from './server/db.ts';

type DeskTopic =
  | 'world'
  | 'technology'
  | 'science'
  | 'economy'
  | 'culture'
  | 'health'
  | 'sports'
  | 'opinion';

type RegionId =
  | 'all'
  | 'international'
  | 'east-africa'
  | 'africa'
  | 'europe'
  | 'asia'
  | 'americas'
  | 'middle-east';

type SourceId =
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

interface FeedSpec {
  sourceId: Exclude<SourceId, 'all'>;
  sourceName: string;
  topic: DeskTopic;
  topicLabel: string;
  region: RegionId;
  regionLabel: string;
  url: string;
  format: 'rss' | 'spaceflight_json' | 'hf_papers_json' | 'hn_ai_json';
  keywords?: string[];
}

interface LiveArticlePayload {
  id: string;
  slug: string;
  topic: DeskTopic;
  topicLabel: string;
  tier: 'lead' | 'feature' | 'culture' | 'dispatch';
  headline: string;
  deck: string;
  byline: string;
  dateline: string;
  publishedAt: string;
  publishedTimestamp: number;
  readTimeMinutes: number;
  image?: string;
  imageAlt?: string;
  figCaption?: string;
  briefingSummary: string;
  pullQuote: {
    quote: string;
    attribution: string;
  };
  sections: { subheading?: string; paragraphs: string[] }[];
  keyMetrics: { label: string; value: string; context: string }[];
  marginNotes: { index: string; title: string; body: string }[];
  citations: string[];
  sourceId: Exclude<SourceId, 'all'>;
  sourceName: string;
  externalUrl: string;
  region: RegionId;
  regionLabel: string;
  isLive: true;
}

const TOPIC_LABELS: Record<DeskTopic, string> = {
  world: 'World',
  technology: 'Technology',
  science: 'Science & Climate',
  economy: 'Economy & Markets',
  culture: 'Culture & Arts',
  health: 'Health & Society',
  sports: 'Sports',
  opinion: 'Opinion & Essays',
};

const REGION_OPTIONS: { id: RegionId; label: string; description: string }[] = [
  { id: 'all', label: 'All', description: 'All areas & international wires' },
  { id: 'international', label: 'International', description: 'Global multi-continent wire' },
  { id: 'east-africa', label: 'East Africa', description: 'Kenya, Tanzania, Uganda, Rwanda, Ethiopia' },
  { id: 'africa', label: 'Africa', description: 'Pan-African & regional reporting' },
  { id: 'europe', label: 'Europe', description: 'EU, UK & continental affairs' },
  { id: 'asia', label: 'Asia-Pacific', description: 'East, South & Southeast Asia' },
  { id: 'americas', label: 'Americas', description: 'North, Central & South America' },
  { id: 'middle-east', label: 'Middle East', description: 'Levant, Gulf & North Africa' },
];

const REGION_LABELS: Record<RegionId, string> = {
  all: 'All Regions',
  international: 'International',
  'east-africa': 'East Africa',
  africa: 'Africa',
  europe: 'Europe',
  asia: 'Asia-Pacific',
  americas: 'Americas',
  'middle-east': 'Middle East',
};

const COUNTRY_OPTIONS: { code: string; label: string; region: RegionId; keywords: string[] }[] = [
  { code: 'all', label: 'All Countries', region: 'international', keywords: [] },
  // East Africa
  { code: 'ke', label: 'Kenya', region: 'east-africa', keywords: ['kenya', 'nairobi', 'mombasa', 'ruto', 'capitalfm'] },
  { code: 'tz', label: 'Tanzania', region: 'east-africa', keywords: ['tanzania', 'dar es salaam', 'dodoma', 'zanzibar'] },
  { code: 'ug', label: 'Uganda', region: 'east-africa', keywords: ['uganda', 'kampala', 'museveni'] },
  { code: 'rw', label: 'Rwanda', region: 'east-africa', keywords: ['rwanda', 'kigali'] },
  { code: 'et', label: 'Ethiopia', region: 'east-africa', keywords: ['ethiopia', 'addis ababa'] },
  // Africa
  { code: 'ng', label: 'Nigeria', region: 'africa', keywords: ['nigeria', 'lagos', 'abuja'] },
  { code: 'za', label: 'South Africa', region: 'africa', keywords: ['south africa', 'johannesburg', 'cape town', 'pretoria'] },
  { code: 'gh', label: 'Ghana', region: 'africa', keywords: ['ghana', 'accra'] },
  { code: 'eg', label: 'Egypt', region: 'africa', keywords: ['egypt', 'cairo'] },
  // Europe
  { code: 'gb', label: 'United Kingdom', region: 'europe', keywords: ['uk', 'britain', 'british', 'london', 'england', 'scotland'] },
  { code: 'de', label: 'Germany', region: 'europe', keywords: ['germany', 'german', 'berlin', 'munich'] },
  { code: 'fr', label: 'France', region: 'europe', keywords: ['france', 'french', 'paris', 'macron'] },
  { code: 'ua', label: 'Ukraine', region: 'europe', keywords: ['ukraine', 'kyiv', 'zelensky'] },
  // Asia-Pacific
  { code: 'sg', label: 'Singapore', region: 'asia', keywords: ['singapore'] },
  { code: 'in', label: 'India', region: 'asia', keywords: ['india', 'delhi', 'mumbai'] },
  { code: 'jp', label: 'Japan', region: 'asia', keywords: ['japan', 'tokyo'] },
  { code: 'au', label: 'Australia', region: 'asia', keywords: ['australia', 'sydney', 'canberra'] },
  // Americas
  { code: 'us', label: 'United States', region: 'americas', keywords: ['u.s.', 'us ', 'united states', 'washington', 'california', 'new york'] },
  { code: 'ca', label: 'Canada', region: 'americas', keywords: ['canada', 'ottawa', 'toronto'] },
  { code: 'br', label: 'Brazil', region: 'americas', keywords: ['brazil', 'brasilia', 'sao paulo'] },
  // Middle East
  { code: 'ae', label: 'UAE', region: 'middle-east', keywords: ['uae', 'dubai', 'abu dhabi'] },
  { code: 'sa', label: 'Saudi Arabia', region: 'middle-east', keywords: ['saudi', 'riyadh'] },
];

const COUNTRY_CODE_TO_REGION: Record<string, RegionId> = {
  KE: 'east-africa',
  TZ: 'east-africa',
  UG: 'east-africa',
  RW: 'east-africa',
  BI: 'east-africa',
  ET: 'east-africa',
  SO: 'east-africa',
  SS: 'east-africa',
  DJ: 'east-africa',
  ER: 'east-africa',

  NG: 'africa',
  ZA: 'africa',
  GH: 'africa',
  EG: 'africa',
  MA: 'africa',
  DZ: 'africa',
  SN: 'africa',
  CI: 'africa',
  CM: 'africa',
  ZM: 'africa',
  ZW: 'africa',

  GB: 'europe',
  IE: 'europe',
  FR: 'europe',
  DE: 'europe',
  IT: 'europe',
  ES: 'europe',
  PT: 'europe',
  NL: 'europe',
  BE: 'europe',
  CH: 'europe',
  SE: 'europe',
  NO: 'europe',
  DK: 'europe',
  FI: 'europe',
  PL: 'europe',
  UA: 'europe',
  AT: 'europe',
  GR: 'europe',

  SG: 'asia',
  JP: 'asia',
  KR: 'asia',
  CN: 'asia',
  IN: 'asia',
  ID: 'asia',
  MY: 'asia',
  TH: 'asia',
  VN: 'asia',
  PH: 'asia',
  PK: 'asia',
  BD: 'asia',
  AU: 'asia',
  NZ: 'asia',

  US: 'americas',
  CA: 'americas',
  MX: 'americas',
  BR: 'americas',
  AR: 'americas',
  CO: 'americas',
  CL: 'americas',
  PE: 'americas',

  AE: 'middle-east',
  SA: 'middle-east',
  QA: 'middle-east',
  KW: 'middle-east',
  OM: 'middle-east',
  JO: 'middle-east',
  IL: 'middle-east',
  LB: 'middle-east',
  TR: 'middle-east',
};

const ALLOWED_TOPICS = new Set<string>(['all', ...Object.keys(TOPIC_LABELS)]);
const ALLOWED_REGIONS = new Set<string>(Object.keys(REGION_LABELS));
const ALLOWED_COUNTRIES = new Set<string>(COUNTRY_OPTIONS.map((c) => c.code));
const ALLOWED_SOURCES = new Set<string>([
  'all',
  'bbc',
  'guardian',
  'npr',
  'cnbc',
  'arstechnica',
  'huggingface',
  'hackernews',
  'googleai',
  'openai',
  'mitai',
  'aljazeera',
  'spaceflight',
  'allafrica',
  'capitalfm',
  'africanews',
  'dw',
  'cna',
  'skysports',
  'espn',
]);

// Strictly allowlisted publisher feeds mapped to regions and topics
const FEED_CATALOG: FeedSpec[] = [
  // --- INTERNATIONAL (Global Desk Feeds) ---
  {
    sourceId: 'bbc',
    sourceName: 'BBC News',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'bbc',
    sourceName: 'BBC News',
    topic: 'technology',
    topicLabel: TOPIC_LABELS.technology,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://feeds.bbci.co.uk/news/technology/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'bbc',
    sourceName: 'BBC News',
    topic: 'science',
    topicLabel: TOPIC_LABELS.science,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'bbc',
    sourceName: 'BBC News',
    topic: 'economy',
    topicLabel: TOPIC_LABELS.economy,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://feeds.bbci.co.uk/news/business/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'bbc',
    sourceName: 'BBC News',
    topic: 'culture',
    topicLabel: TOPIC_LABELS.culture,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'bbc',
    sourceName: 'BBC News',
    topic: 'health',
    topicLabel: TOPIC_LABELS.health,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://feeds.bbci.co.uk/news/health/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'guardian',
    sourceName: 'The Guardian',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://www.theguardian.com/world/rss',
    format: 'rss',
  },
  {
    sourceId: 'guardian',
    sourceName: 'The Guardian',
    topic: 'technology',
    topicLabel: TOPIC_LABELS.technology,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://www.theguardian.com/uk/technology/rss',
    format: 'rss',
  },
  {
    sourceId: 'guardian',
    sourceName: 'The Guardian',
    topic: 'science',
    topicLabel: TOPIC_LABELS.science,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://www.theguardian.com/science/rss',
    format: 'rss',
  },
  {
    sourceId: 'guardian',
    sourceName: 'The Guardian',
    topic: 'economy',
    topicLabel: TOPIC_LABELS.economy,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://www.theguardian.com/uk/business/rss',
    format: 'rss',
  },
  {
    sourceId: 'guardian',
    sourceName: 'The Guardian',
    topic: 'culture',
    topicLabel: TOPIC_LABELS.culture,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://www.theguardian.com/uk/culture/rss',
    format: 'rss',
  },
  {
    sourceId: 'guardian',
    sourceName: 'The Guardian',
    topic: 'opinion',
    topicLabel: TOPIC_LABELS.opinion,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://www.theguardian.com/uk/commentisfree/rss',
    format: 'rss',
  },
  {
    sourceId: 'npr',
    sourceName: 'NPR News',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://feeds.npr.org/1004/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'npr',
    sourceName: 'NPR News',
    topic: 'technology',
    topicLabel: TOPIC_LABELS.technology,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://feeds.npr.org/1019/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'npr',
    sourceName: 'NPR News',
    topic: 'science',
    topicLabel: TOPIC_LABELS.science,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://feeds.npr.org/1007/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'npr',
    sourceName: 'NPR News',
    topic: 'economy',
    topicLabel: TOPIC_LABELS.economy,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://feeds.npr.org/1006/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'npr',
    sourceName: 'NPR News',
    topic: 'culture',
    topicLabel: TOPIC_LABELS.culture,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://feeds.npr.org/1008/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'npr',
    sourceName: 'NPR News',
    topic: 'health',
    topicLabel: TOPIC_LABELS.health,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://feeds.npr.org/1128/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'cnbc',
    sourceName: 'CNBC',
    topic: 'economy',
    topicLabel: TOPIC_LABELS.economy,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114',
    format: 'rss',
  },
  {
    sourceId: 'cnbc',
    sourceName: 'CNBC',
    topic: 'technology',
    topicLabel: TOPIC_LABELS.technology,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=19854910',
    format: 'rss',
  },
  {
    sourceId: 'cnbc',
    sourceName: 'CNBC',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100727362',
    format: 'rss',
  },
  {
    sourceId: 'cnbc',
    sourceName: 'CNBC',
    topic: 'health',
    topicLabel: TOPIC_LABELS.health,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000108',
    format: 'rss',
  },
  {
    sourceId: 'arstechnica',
    sourceName: 'Ars Technica',
    topic: 'technology',
    topicLabel: TOPIC_LABELS.technology,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://feeds.arstechnica.com/arstechnica/technology-lab',
    format: 'rss',
  },
  {
    sourceId: 'arstechnica',
    sourceName: 'Ars Technica',
    topic: 'science',
    topicLabel: TOPIC_LABELS.science,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://feeds.arstechnica.com/arstechnica/science',
    format: 'rss',
  },
  {
    sourceId: 'aljazeera',
    sourceName: 'Al Jazeera',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://www.aljazeera.com/xml/rss/all.xml',
    format: 'rss',
  },
  {
    sourceId: 'spaceflight',
    sourceName: 'Spaceflight News',
    topic: 'science',
    topicLabel: TOPIC_LABELS.science,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://api.spaceflightnewsapi.net/v4/articles/?limit=6',
    format: 'spaceflight_json',
  },

  // --- INTERNATIONAL AI & TECHNOLOGY APIS ---
  {
    sourceId: 'huggingface',
    sourceName: 'Hugging Face AI',
    topic: 'technology',
    topicLabel: TOPIC_LABELS.technology,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://huggingface.co/api/daily_papers?limit=6',
    format: 'hf_papers_json',
  },
  {
    sourceId: 'hackernews',
    sourceName: 'Hacker News AI',
    topic: 'technology',
    topicLabel: TOPIC_LABELS.technology,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://hn.algolia.com/api/v1/search_by_date?query=AI%20OR%20LLM%20OR%20OpenAI%20OR%20Anthropic%20OR%20Gemini&tags=story&numericFilters=points%3E35&hitsPerPage=8',
    format: 'hn_ai_json',
  },
  {
    sourceId: 'googleai',
    sourceName: 'Google AI',
    topic: 'technology',
    topicLabel: TOPIC_LABELS.technology,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://blog.google/technology/ai/rss/',
    format: 'rss',
  },
  {
    sourceId: 'openai',
    sourceName: 'OpenAI News',
    topic: 'technology',
    topicLabel: TOPIC_LABELS.technology,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://openai.com/news/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'mitai',
    sourceName: 'MIT News AI',
    topic: 'technology',
    topicLabel: TOPIC_LABELS.technology,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://news.mit.edu/rss/topic/artificial-intelligence2',
    format: 'rss',
  },
  {
    sourceId: 'guardian',
    sourceName: 'The Guardian AI',
    topic: 'technology',
    topicLabel: TOPIC_LABELS.technology,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://www.theguardian.com/technology/artificialintelligenceai/rss',
    format: 'rss',
  },

  // --- INTERNATIONAL SPORTS ---
  {
    sourceId: 'bbc',
    sourceName: 'BBC Sport',
    topic: 'sports',
    topicLabel: TOPIC_LABELS.sports,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://feeds.bbci.co.uk/sport/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'guardian',
    sourceName: 'The Guardian Sport',
    topic: 'sports',
    topicLabel: TOPIC_LABELS.sports,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://www.theguardian.com/uk/sport/rss',
    format: 'rss',
  },
  {
    sourceId: 'skysports',
    sourceName: 'Sky Sports',
    topic: 'sports',
    topicLabel: TOPIC_LABELS.sports,
    region: 'international',
    regionLabel: REGION_LABELS.international,
    url: 'https://www.skysports.com/rss/12040',
    format: 'rss',
  },

  // --- EAST AFRICA ---
  {
    sourceId: 'allafrica',
    sourceName: 'allAfrica East Africa',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'east-africa',
    regionLabel: REGION_LABELS['east-africa'],
    url: 'https://allafrica.com/tools/headlines/rdf/eastafrica/headlines.rdf',
    format: 'rss',
  },
  {
    sourceId: 'capitalfm',
    sourceName: 'Capital FM Kenya',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'east-africa',
    regionLabel: REGION_LABELS['east-africa'],
    url: 'https://www.capitalfm.co.ke/news/feed/',
    format: 'rss',
  },
  {
    sourceId: 'bbc',
    sourceName: 'BBC Africa',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'east-africa',
    regionLabel: REGION_LABELS['east-africa'],
    url: 'https://feeds.bbci.co.uk/news/world/africa/rss.xml',
    format: 'rss',
    keywords: ['kenya', 'tanzania', 'uganda', 'rwanda', 'ethiopia', 'somalia', 'sudan', 'nairobi', 'kampala', 'east africa', 'horn of africa'],
  },
  {
    sourceId: 'africanews',
    sourceName: 'Africanews',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'east-africa',
    regionLabel: REGION_LABELS['east-africa'],
    url: 'https://www.africanews.com/feed/rss',
    format: 'rss',
    keywords: ['kenya', 'tanzania', 'uganda', 'rwanda', 'ethiopia', 'somalia', 'sudan', 'burundi', 'east africa', 'eac'],
  },
  {
    sourceId: 'capitalfm',
    sourceName: 'Capital FM Sports',
    topic: 'sports',
    topicLabel: TOPIC_LABELS.sports,
    region: 'east-africa',
    regionLabel: REGION_LABELS['east-africa'],
    url: 'https://www.capitalfm.co.ke/sports/feed/',
    format: 'rss',
  },

  // --- AFRICA ---
  {
    sourceId: 'bbc',
    sourceName: 'BBC Africa',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'africa',
    regionLabel: REGION_LABELS.africa,
    url: 'https://feeds.bbci.co.uk/news/world/africa/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'africanews',
    sourceName: 'Africanews',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'africa',
    regionLabel: REGION_LABELS.africa,
    url: 'https://www.africanews.com/feed/rss',
    format: 'rss',
  },
  {
    sourceId: 'guardian',
    sourceName: 'The Guardian Africa',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'africa',
    regionLabel: REGION_LABELS.africa,
    url: 'https://www.theguardian.com/world/africa/rss',
    format: 'rss',
  },
  {
    sourceId: 'allafrica',
    sourceName: 'allAfrica Sport',
    topic: 'sports',
    topicLabel: TOPIC_LABELS.sports,
    region: 'africa',
    regionLabel: REGION_LABELS.africa,
    url: 'https://allafrica.com/tools/headlines/rdf/sport/headlines.rdf',
    format: 'rss',
  },

  // --- EUROPE ---
  {
    sourceId: 'bbc',
    sourceName: 'BBC Europe',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'europe',
    regionLabel: REGION_LABELS.europe,
    url: 'https://feeds.bbci.co.uk/news/world/europe/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'dw',
    sourceName: 'Deutsche Welle Europe',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'europe',
    regionLabel: REGION_LABELS.europe,
    url: 'https://rss.dw.com/rdf/rss-en-eu',
    format: 'rss',
  },
  {
    sourceId: 'guardian',
    sourceName: 'The Guardian Europe',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'europe',
    regionLabel: REGION_LABELS.europe,
    url: 'https://www.theguardian.com/world/europe-news/rss',
    format: 'rss',
  },
  {
    sourceId: 'bbc',
    sourceName: 'BBC Football',
    topic: 'sports',
    topicLabel: TOPIC_LABELS.sports,
    region: 'europe',
    regionLabel: REGION_LABELS.europe,
    url: 'https://feeds.bbci.co.uk/sport/football/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'skysports',
    sourceName: 'Sky Sports',
    topic: 'sports',
    topicLabel: TOPIC_LABELS.sports,
    region: 'europe',
    regionLabel: REGION_LABELS.europe,
    url: 'https://www.skysports.com/rss/12040',
    format: 'rss',
  },

  // --- ASIA-PACIFIC ---
  {
    sourceId: 'bbc',
    sourceName: 'BBC Asia',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'asia',
    regionLabel: REGION_LABELS.asia,
    url: 'https://feeds.bbci.co.uk/news/world/asia/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'cna',
    sourceName: 'Channel NewsAsia',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'asia',
    regionLabel: REGION_LABELS.asia,
    url: 'https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml',
    format: 'rss',
  },
  {
    sourceId: 'guardian',
    sourceName: 'The Guardian Asia',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'asia',
    regionLabel: REGION_LABELS.asia,
    url: 'https://www.theguardian.com/world/asia/rss',
    format: 'rss',
  },
  {
    sourceId: 'cna',
    sourceName: 'CNA Sport',
    topic: 'sports',
    topicLabel: TOPIC_LABELS.sports,
    region: 'asia',
    regionLabel: REGION_LABELS.asia,
    url: 'https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml&category=6926',
    format: 'rss',
  },

  // --- AMERICAS ---
  {
    sourceId: 'bbc',
    sourceName: 'BBC US & Canada',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'americas',
    regionLabel: REGION_LABELS.americas,
    url: 'https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'bbc',
    sourceName: 'BBC Latin America',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'americas',
    regionLabel: REGION_LABELS.americas,
    url: 'https://feeds.bbci.co.uk/news/world/latin_america/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'npr',
    sourceName: 'NPR Americas',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'americas',
    regionLabel: REGION_LABELS.americas,
    url: 'https://feeds.npr.org/1001/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'cnbc',
    sourceName: 'CNBC Americas',
    topic: 'economy',
    topicLabel: TOPIC_LABELS.economy,
    region: 'americas',
    regionLabel: REGION_LABELS.americas,
    url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114',
    format: 'rss',
  },

  // --- MIDDLE EAST ---
  {
    sourceId: 'bbc',
    sourceName: 'BBC Middle East',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'middle-east',
    regionLabel: REGION_LABELS['middle-east'],
    url: 'https://feeds.bbci.co.uk/news/world/middle_east/rss.xml',
    format: 'rss',
  },
  {
    sourceId: 'guardian',
    sourceName: 'The Guardian Middle East',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'middle-east',
    regionLabel: REGION_LABELS['middle-east'],
    url: 'https://www.theguardian.com/world/middleeast/rss',
    format: 'rss',
  },
  {
    sourceId: 'aljazeera',
    sourceName: 'Al Jazeera Middle East',
    topic: 'world',
    topicLabel: TOPIC_LABELS.world,
    region: 'middle-east',
    regionLabel: REGION_LABELS['middle-east'],
    url: 'https://www.aljazeera.com/xml/rss/all.xml',
    format: 'rss',
    keywords: ['gaza', 'israel', 'iran', 'lebanon', 'syria', 'yemen', 'iraq', 'saudi', 'qatar', 'uae', 'jordan', 'middle east'],
  },
];

const SOURCE_METADATA: { id: SourceId; name: string; coverage: string }[] = [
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

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 300;

function setBoundedCacheEntry<K, V>(
  cache: Map<K, V>,
  key: K,
  value: V,
  maxEntries = MAX_CACHE_ENTRIES
): void {
  if (cache.has(key)) {
    cache.delete(key);
  }
  cache.set(key, value);
  while (cache.size > maxEntries) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    cache.delete(oldestKey);
  }
}

const responseCache = new Map<
  string,
  {
    expiresAt: number;
    fetchedAt: string;
    articles: LiveArticlePayload[];
    activeProviders: string[];
  }
>();

function safeHttpUrl(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    if (parsed.protocol === 'http:') {
      if (parsed.port && parsed.port !== '80') {
        return undefined;
      }
      parsed.protocol = 'https:';
      parsed.port = '';
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function decodeHtmlEntities(input: string): string {
  const named: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&#039;': "'",
    '&#038;': '&',
    '&apos;': "'",
    '&nbsp;': ' ',
    '&mdash;': '—',
    '&ndash;': '–',
    '&lsquo;': '‘',
    '&rsquo;': '’',
    '&ldquo;': '“',
    '&rdquo;': '”',
    '&hellip;': '…',
    '&laquo;': '«',
    '&raquo;': '»',
    '&copy;': '©',
  };

  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, num: string) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
    })
    .replace(/&[a-zA-Z0-9#]+;/g, (entity) => named[entity.toLowerCase()] ?? entity);
}

function stripTagsToPlainText(raw: string): string {
  // Decode up to 2 passes before stripping tags so XML-escaped HTML (&lt;p&gt;, &amp;lt;p&amp;gt;) is recognized as markup
  let decoded = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  decoded = decodeHtmlEntities(decodeHtmlEntities(decoded));

  const withoutHtml = decoded
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<a\b[^>]*>\s*Continue reading\.{0,3}\s*<\/a>/gi, ' ')
    .replace(/<\/(p|div|li|blockquote|section|article|h\d)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    // Remove incomplete/truncated HTML tags if an excerpt was cut mid-tag
    .replace(/<\/?[a-zA-Z][^>]*$/g, ' ');

  return decodeHtmlEntities(withoutHtml)
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{2,}/g, '\n')
    .replace(/\s*Continue reading\.{0,3}\s*$/i, '')
    .trim();
}

function extractTag(block: string, tagName: string): string {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(
    new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i')
  );
  return match ? match[1].trim() : '';
}

function isLikelyTrackingOrTinyImage(url: string, attrs = ''): boolean {
  if (
    /(\/pixel(?:[.?/]|$)|(?:npr[-_]?rss|rss|track(?:ing)?|ad|stat|analytics)[-_]?pixel|1x1|feedburner|doubleclick|googlesyndication|scorecardresearch|quantserve|\/spacer[._/]|\/beacon[._/])/i.test(
      url
    )
  ) {
    return true;
  }
  if (/\.svg(\?|$)/i.test(url)) return true;
  if (/display\s*:\s*none|visibility\s*:\s*hidden/i.test(attrs)) return true;
  const wMatch = attrs.match(/\bwidth=["']?(\d+)["']?/i);
  const hMatch = attrs.match(/\bheight=["']?(\d+)["']?/i);
  if (wMatch && Number(wMatch[1]) < 40) return true;
  if (hMatch && Number(hMatch[1]) < 40) return true;
  return false;
}

function extractBestImage(block: string): string | undefined {
  const candidates: { url: string; width: number }[] = [];

  const mediaRegex =
    /<(?:media:content|media:thumbnail|enclosure)\b([^>]*)\/?>/gi;
  let match: RegExpExecArray | null;
  while ((match = mediaRegex.exec(block)) !== null) {
    const attrs = match[1];
    const urlMatch = attrs.match(/\burl=["']([^"']+)["']/i);
    const typeMatch = attrs.match(/\btype=["']([^"']+)["']/i);
    const widthMatch = attrs.match(/\bwidth=["'](\d+)["']/i);
    if (!urlMatch) continue;
    if (typeMatch && !typeMatch[1].toLowerCase().startsWith('image/')) continue;
    const validated = safeHttpUrl(decodeHtmlEntities(urlMatch[1]));
    if (validated && !isLikelyTrackingOrTinyImage(validated, attrs)) {
      candidates.push({
        url: validated,
        width: widthMatch ? Number(widthMatch[1]) : 0,
      });
    }
  }

  const itunesMatch = block.match(/<itunes:image\b[^>]*\bhref=["']([^"']+)["']/i);
  if (itunesMatch) {
    const validated = safeHttpUrl(decodeHtmlEntities(itunesMatch[1]));
    if (validated && !isLikelyTrackingOrTinyImage(validated)) {
      candidates.push({ url: validated, width: 100 });
    }
  }

  if (candidates.length === 0) {
    const decodedBlock = decodeHtmlEntities(block);
    const imgRegex = /<img\b([^>]*)\bsrc=["']([^"']+)["']([^>]*)>/gi;
    let imgMatch: RegExpExecArray | null;
    while ((imgMatch = imgRegex.exec(decodedBlock)) !== null) {
      const attrs = `${imgMatch[1]} ${imgMatch[3]}`;
      const validated = safeHttpUrl(imgMatch[2]);
      if (validated && !isLikelyTrackingOrTinyImage(validated, attrs)) {
        const wMatch = attrs.match(/\bwidth=["']?(\d+)["']?/i);
        candidates.push({
          url: validated,
          width: wMatch ? Number(wMatch[1]) : 50,
        });
      }
    }
  }

  if (candidates.length === 0) return undefined;
  candidates.sort((a, b) => b.width - a.width);
  return candidates[0].url;
}

function formatShortDate(dateInput: string): { label: string; timestamp: number } {
  const trimmed = dateInput.trim();
  const parsed = trimmed ? Date.parse(trimmed) : NaN;
  if (!Number.isFinite(parsed)) {
    return { label: 'Date unavailable', timestamp: 0 };
  }
  const date = new Date(parsed);
  const label = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return { label, timestamp: parsed };
}

function makeSlugId(
  sourceId: string,
  region: string,
  topic: string,
  headline: string,
  idx: number
): string {
  const slug = headline
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 44);
  return `live-${sourceId}-${region}-${topic}-${slug || idx}`;
}

function classifyTopicFromCategories(categoriesRaw: string[], fallback: DeskTopic): DeskTopic {
  const joined = categoriesRaw.join(' ').toLowerCase();
  if (/(tech|cyber|ai|software|digital|computing)/.test(joined)) return 'technology';
  if (/(science|climate|environment|space|energy)/.test(joined)) return 'science';
  if (/(business|econom|finance|market|trade|bank)/.test(joined)) return 'economy';
  if (/(cultur|art|music|film|book)/.test(joined)) return 'culture';
  if (/(sport|football|soccer|tennis|cricket|rugby|athletics|nba|f1|olympic)/.test(joined)) return 'sports';
  if (/(health|medic|hospital|disease)/.test(joined)) return 'health';
  if (/(opinion|comment|editorial)/.test(joined)) return 'opinion';
  return fallback;
}

function parseRssFeed(xml: string, spec: FeedSpec, limitPerFeed: number): LiveArticlePayload[] {
  const items = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  const results: LiveArticlePayload[] = [];

  for (let i = 0; i < items.length && results.length < limitPerFeed; i++) {
    const item = items[i];
    const rawTitle = extractTag(item, 'title');
    const rawLink = extractTag(item, 'link');
    const rawDesc = extractTag(item, 'description');
    const rawCreator = extractTag(item, 'dc:creator') || extractTag(item, 'author');
    const rawPubDate =
      extractTag(item, 'pubDate') ||
      extractTag(item, 'dc:date') ||
      extractTag(item, 'published') ||
      extractTag(item, 'updated');

    const categoryMatches = Array.from(
      item.matchAll(/<category\b[^>]*>([\s\S]*?)<\/category>/gi)
    ).map((m) => stripTagsToPlainText(m[1]));

    const headline = stripTagsToPlainText(rawTitle);
    const externalUrl = safeHttpUrl(decodeHtmlEntities(rawLink));
    if (!headline || !externalUrl) continue;

    const plainDesc = stripTagsToPlainText(rawDesc);

    if (spec.sourceId === 'aljazeera' && /\/video\//i.test(externalUrl) && plainDesc.length < 220) {
      continue;
    }

    if (spec.keywords && spec.keywords.length > 0) {
      const searchCorpus = `${headline} ${plainDesc} ${categoryMatches.join(' ')}`.toLowerCase();
      const matched = spec.keywords.some((kw) => searchCorpus.includes(kw));
      if (!matched) continue;
    }

    const descParagraphs = plainDesc
      .split('\n')
      .map((p) => p.trim())
      .filter((p) => p.length > 20);

    const deck =
      descParagraphs[0] ??
      `Regional dispatch from ${spec.sourceName} (${spec.regionLabel}).`;

    const inferredTopic = classifyTopicFromCategories(categoryMatches, spec.topic);
    const byline = stripTagsToPlainText(rawCreator) || `${spec.sourceName} Desk`;
    const { label: publishedAt, timestamp } = formatShortDate(rawPubDate);
    const image = extractBestImage(item);
    const wordCount = deck.split(/\s+/).length;
    const readTimeMinutes = Math.max(2, Math.min(8, Math.ceil(wordCount / 85) + 1));
    const id = makeSlugId(spec.sourceId, spec.region, inferredTopic, headline, i);

    results.push({
      id,
      slug: id,
      topic: inferredTopic,
      topicLabel: TOPIC_LABELS[inferredTopic],
      tier: 'dispatch',
      headline,
      deck: deck.length > 220 ? `${deck.slice(0, 217)}...` : deck,
      byline: byline.length > 60 ? `${byline.slice(0, 57)}...` : byline,
      dateline: `${spec.regionLabel.toUpperCase()} · ${spec.sourceName.toUpperCase()}`,
      publishedAt,
      publishedTimestamp: timestamp,
      readTimeMinutes,
      image,
      imageAlt: headline,
      briefingSummary: deck.length > 170 ? `${deck.slice(0, 167)}...` : deck,
      pullQuote: {
        quote: deck.length > 180 ? `${deck.slice(0, 177)}...` : deck,
        attribution: `${spec.sourceName} · ${publishedAt}`,
      },
      sections: [{ paragraphs: [deck] }],
      keyMetrics: [
        {
          label: 'Edition Region',
          value: spec.regionLabel,
          context: spec.sourceName,
        },
        {
          label: 'Published Date',
          value: publishedAt,
          context: TOPIC_LABELS[inferredTopic],
        },
      ],
      marginNotes: [
        {
          index: 'Wire 01',
          title: `${spec.regionLabel} Desk`,
          body: `Retrieved directly from ${spec.sourceName} via server-side feed aggregation.`,
        },
      ],
      citations: [spec.sourceName],
      sourceId: spec.sourceId,
      sourceName: spec.sourceName,
      externalUrl,
      region: spec.region,
      regionLabel: spec.regionLabel,
      isLive: true,
    });
  }

  return results;
}

async function fetchSpaceflightJson(
  spec: FeedSpec,
  limitOverride?: number,
  windowRange?: { startIso: string; endIso: string }
): Promise<LiveArticlePayload[]> {
  const url = new URL(spec.url);
  if (limitOverride) {
    url.searchParams.set('limit', String(limitOverride));
  }
  if (windowRange) {
    url.searchParams.set('published_at_gte', windowRange.startIso);
    url.searchParams.set('published_at_lt', windowRange.endIso);
  }
  const response = await fetch(url.toString(), {
    signal: AbortSignal.timeout(5000),
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) return [];
  const data = (await response.json()) as {
    results?: {
      id: number;
      title: string;
      url: string;
      image_url?: string;
      news_site?: string;
      summary?: string;
      published_at?: string;
    }[];
  };

  const results: LiveArticlePayload[] = [];
  for (const item of data.results ?? []) {
    const externalUrl = safeHttpUrl(item.url);
    const headline = (item.title ?? '').trim();
    if (!headline || !externalUrl) continue;

    const summary =
      (item.summary ?? '').trim() || 'Live aerospace and orbital science dispatch.';
    const sourceDisplay = item.news_site
      ? `${item.news_site} (Spaceflight News)`
      : spec.sourceName;
    const { label: publishedAt, timestamp } = formatShortDate(item.published_at ?? '');
    const image = safeHttpUrl(item.image_url);

    results.push({
      id: `live-spaceflight-${item.id}`,
      slug: `live-spaceflight-${item.id}`,
      topic: 'science',
      topicLabel: TOPIC_LABELS.science,
      tier: 'dispatch',
      headline,
      deck: summary.length > 220 ? `${summary.slice(0, 217)}...` : summary,
      byline: item.news_site || spec.sourceName,
      dateline: 'INTERNATIONAL · SPACE WIRE',
      publishedAt,
      publishedTimestamp: timestamp,
      readTimeMinutes: 4,
      image,
      imageAlt: headline,
      figCaption: image ? `Photography courtesy of ${item.news_site || spec.sourceName}` : undefined,
      briefingSummary: summary.length > 170 ? `${summary.slice(0, 167)}...` : summary,
      pullQuote: {
        quote: summary.length > 180 ? `${summary.slice(0, 177)}...` : summary,
        attribution: `${sourceDisplay} · ${publishedAt}`,
      },
      sections: [
        {
          paragraphs: [summary],
        },
      ],
      keyMetrics: [
        { label: 'Reporting Outlet', value: item.news_site || spec.sourceName, context: 'Spaceflight News API v4' },
        { label: 'Published', value: publishedAt, context: 'International Science' },
      ],
      marginNotes: [],
      citations: [item.news_site || spec.sourceName],
      sourceId: 'spaceflight',
      sourceName: spec.sourceName,
      externalUrl,
      region: 'international',
      regionLabel: REGION_LABELS.international,
      isLive: true,
    });
  }
  return results;
}

async function fetchHuggingFacePapersJson(
  spec: FeedSpec,
  limit: number,
  dateStr?: string
): Promise<LiveArticlePayload[]> {
  const url = new URL(spec.url);
  if (dateStr) {
    url.searchParams.set('date', dateStr);
  }
  const response = await fetch(url.toString(), {
    signal: AbortSignal.timeout(5000),
    headers: { Accept: 'application/json', 'User-Agent': 'OnyxNewsAggregator/1.0' },
  });
  if (!response.ok) return [];
  const data = (await response.json()) as {
    title?: string;
    publishedAt?: string;
    thumbnail?: string;
    paper?: {
      id?: string;
      summary?: string;
      upvotes?: number;
      authors?: { name?: string }[];
      publishedAt?: string;
    };
  }[];

  if (!Array.isArray(data)) return [];
  const results: LiveArticlePayload[] = [];

  for (let i = 0; i < Math.min(data.length, limit); i++) {
    const item = data[i];
    const paperId = (item.paper?.id ?? '').trim();
    const headline = stripTagsToPlainText(item.title ?? '');
    const externalUrl = paperId
      ? safeHttpUrl(`https://huggingface.co/papers/${encodeURIComponent(paperId)}`)
      : undefined;
    if (!headline || !externalUrl) continue;

    const summary =
      stripTagsToPlainText(item.paper?.summary ?? '') ||
      'Daily trending AI research paper indexed via Hugging Face Papers API.';
    const authors = (item.paper?.authors ?? [])
      .map((a) => (a.name ?? '').trim())
      .filter(Boolean)
      .slice(0, 3)
      .join(', ');
    const { label: publishedAt, timestamp } = formatShortDate(
      item.paper?.publishedAt ?? item.publishedAt ?? ''
    );
    const image = safeHttpUrl(item.thumbnail);
    const upvotes = item.paper?.upvotes ?? 0;

    results.push({
      id: `live-hf-${paperId.replace(/[^a-z0-9]/gi, '-')}`,
      slug: `live-hf-${paperId.replace(/[^a-z0-9]/gi, '-')}`,
      topic: 'technology',
      topicLabel: TOPIC_LABELS.technology,
      tier: 'dispatch',
      headline,
      deck: summary.length > 220 ? `${summary.slice(0, 217)}...` : summary,
      byline: authors || 'Hugging Face Research',
      dateline: 'AI RESEARCH · HUGGING FACE API',
      publishedAt,
      publishedTimestamp: timestamp,
      readTimeMinutes: 5,
      image,
      imageAlt: headline,
      figCaption: image ? `Research figure preview · arXiv:${paperId}` : undefined,
      briefingSummary: summary.length > 170 ? `${summary.slice(0, 167)}...` : summary,
      pullQuote: {
        quote: summary.length > 180 ? `${summary.slice(0, 177)}...` : summary,
        attribution: `${authors || 'AI Research Paper'} · Hugging Face`,
      },
      sections: [
        {
          paragraphs: [summary],
        },
      ],
      keyMetrics: [
        { label: 'Source', value: 'Hugging Face', context: 'Daily Papers JSON API' },
        { label: 'Upvotes', value: String(upvotes), context: `arXiv:${paperId}` },
      ],
      marginNotes: [],
      citations: ['Hugging Face AI'],
      sourceId: 'huggingface',
      sourceName: spec.sourceName,
      externalUrl,
      region: 'international',
      regionLabel: REGION_LABELS.international,
      isLive: true,
    });
  }

  return results;
}

const PAYWALLED_HOST_RE =
  /(^|\.)(nytimes\.com|wsj\.com|ft\.com|bloomberg\.com|economist\.com|washingtonpost\.com|newyorker\.com|theatlantic\.com|barrons\.com)$/i;

function isPaywalledDomain(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return PAYWALLED_HOST_RE.test(host);
  } catch {
    return false;
  }
}

async function fetchHackerNewsAiJson(
  spec: FeedSpec,
  limit: number
): Promise<LiveArticlePayload[]> {
  const response = await fetch(spec.url, {
    signal: AbortSignal.timeout(5000),
    headers: { Accept: 'application/json', 'User-Agent': 'OnyxNewsAggregator/1.0' },
  });
  if (!response.ok) return [];
  const data = (await response.json()) as {
    hits?: {
      objectID: string;
      title?: string;
      url?: string;
      author?: string;
      points?: number;
      num_comments?: number;
      created_at?: string;
    }[];
  };

  const results: LiveArticlePayload[] = [];
  for (const hit of data.hits ?? []) {
    if (results.length >= limit) break;
    const headline = stripTagsToPlainText(hit.title ?? '');
    const externalUrl =
      safeHttpUrl(hit.url) ||
      safeHttpUrl(`https://news.ycombinator.com/item?id=${encodeURIComponent(hit.objectID)}`);
    if (!headline || !externalUrl || isPaywalledDomain(externalUrl)) continue;

    let domainLabel = 'Hacker News';
    try {
      domainLabel = new URL(externalUrl).hostname.replace(/^www\./, '');
    } catch {
      // ignore
    }

    const { label: publishedAt, timestamp } = formatShortDate(hit.created_at ?? '');
    const points = hit.points ?? 0;
    const comments = hit.num_comments ?? 0;
    const summary = `Trending AI discussion via ${domainLabel} — ${points} points and ${comments} developer comments on Hacker News.`;

    results.push({
      id: `live-hn-${hit.objectID}`,
      slug: `live-hn-${hit.objectID}`,
      topic: 'technology',
      topicLabel: TOPIC_LABELS.technology,
      tier: 'dispatch',
      headline,
      deck: summary,
      byline: `${domainLabel}${hit.author ? ` · via ${hit.author}` : ''}`,
      dateline: 'AI WIRE · HACKER NEWS API',
      publishedAt,
      publishedTimestamp: timestamp,
      readTimeMinutes: 4,
      briefingSummary: summary,
      pullQuote: {
        quote: summary,
        attribution: `Hacker News Algolia AI API · ${publishedAt}`,
      },
      sections: [
        {
          paragraphs: [summary],
        },
      ],
      keyMetrics: [
        { label: 'Origin', value: domainLabel, context: 'HN Algolia AI API' },
        { label: 'Signal', value: `${points} pts`, context: `${comments} comments` },
      ],
      marginNotes: [],
      citations: [domainLabel || 'Hacker News AI'],
      sourceId: 'hackernews',
      sourceName: spec.sourceName,
      externalUrl,
      region: 'international',
      regionLabel: REGION_LABELS.international,
      isLive: true,
    });
  }

  return results;
}

// Optional keyed API: NewsData.io (supports country-level news for 200+ countries when NEWSDATA_API_KEY is set)
async function fetchNewsDataKeyedApi(
  region: RegionId,
  country: string,
  topic: string
): Promise<LiveArticlePayload[]> {
  const apiKey = process.env.NEWSDATA_API_KEY?.trim();
  if (!apiKey) return [];

  const regionDefaultCountries: Record<RegionId, string> = {
    all: '',
    international: '',
    'east-africa': 'ke,tz,ug,rw,et',
    africa: 'ke,ng,za,gh,eg',
    europe: 'gb,de,fr,es,it',
    asia: 'sg,in,jp,au,kr',
    americas: 'us,ca,br,mx',
    'middle-east': 'ae,sa,qa,eg',
  };

  const topicCategoryMap: Record<string, string> = {
    world: 'world',
    technology: 'technology',
    science: 'science',
    economy: 'business',
    culture: 'entertainment',
    health: 'health',
    sports: 'sports',
    opinion: 'politics',
  };

  const url = new URL('https://newsdata.io/api/1/latest');
  url.searchParams.set('apikey', apiKey);
  url.searchParams.set('language', 'en');
  if (country !== 'all') {
    url.searchParams.set('country', country);
  } else if (regionDefaultCountries[region]) {
    url.searchParams.set('country', regionDefaultCountries[region]);
  }
  if (topic !== 'all' && topicCategoryMap[topic]) {
    url.searchParams.set('category', topicCategoryMap[topic]);
  }

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(5000) });
  if (!res.ok) return [];
  const json = (await res.json()) as {
    results?: {
      article_id?: string;
      title?: string;
      link?: string;
      description?: string;
      image_url?: string;
      pubDate?: string;
      source_name?: string;
      creator?: string[];
    }[];
  };

  const targetTopic: DeskTopic = topic !== 'all' ? (topic as DeskTopic) : 'world';
  const results: LiveArticlePayload[] = [];
  for (let i = 0; i < Math.min(json.results?.length ?? 0, 8); i++) {
    const item = json.results![i];
    const externalUrl = safeHttpUrl(item.link);
    const headline = (item.title ?? '').trim();
    if (!headline || !externalUrl || isPaywalledDomain(externalUrl)) continue;
    const sourceName = item.source_name || 'NewsData Wire';
    const deck = stripTagsToPlainText(item.description ?? '') || headline;
    const { label: publishedAt, timestamp } = formatShortDate(item.pubDate ?? '');

    const candidateImage = safeHttpUrl(item.image_url);
    const image =
      candidateImage && !isLikelyTrackingOrTinyImage(candidateImage)
        ? candidateImage
        : undefined;

    results.push({
      id: makeSlugId('bbc', region, targetTopic, headline, i + 400),
      slug: makeSlugId('bbc', region, targetTopic, headline, i + 400),
      topic: targetTopic,
      topicLabel: TOPIC_LABELS[targetTopic],
      tier: 'dispatch',
      headline,
      deck: deck.length > 220 ? `${deck.slice(0, 217)}...` : deck,
      byline: item.creator?.[0] || sourceName,
      dateline: `${REGION_LABELS[region].toUpperCase()} · ${sourceName.toUpperCase()}`,
      publishedAt,
      publishedTimestamp: timestamp,
      readTimeMinutes: 4,
      image,
      imageAlt: headline,
      briefingSummary: deck.length > 170 ? `${deck.slice(0, 167)}...` : deck,
      pullQuote: { quote: deck, attribution: sourceName },
      sections: [{ paragraphs: [deck] }],
      keyMetrics: [
        { label: 'Region', value: REGION_LABELS[region], context: sourceName },
        { label: 'Published', value: publishedAt, context: 'NewsData.io API' },
      ],
      marginNotes: [],
      citations: [sourceName],
      sourceId: 'bbc',
      sourceName,
      externalUrl,
      region,
      regionLabel: REGION_LABELS[region],
      isLive: true,
    });
  }
  return results;
}

// Optional keyed API: GNews (supports country filtering when GNEWS_API_KEY is configured in .env)
async function fetchGNewsKeyedApi(
  region: RegionId,
  country: string,
  topic: string
): Promise<LiveArticlePayload[]> {
  const apiKey = process.env.GNEWS_API_KEY?.trim();
  if (!apiKey) return [];

  const gnewsTopicMap: Record<string, string> = {
    world: 'world',
    technology: 'technology',
    science: 'science',
    economy: 'business',
    culture: 'entertainment',
    health: 'health',
    sports: 'sports',
    opinion: 'nation',
  };

  const url = new URL('https://gnews.io/api/v4/top-headlines');
  url.searchParams.set('apikey', apiKey);
  url.searchParams.set('lang', 'en');
  url.searchParams.set('max', '6');
  url.searchParams.set('category', topic !== 'all' ? gnewsTopicMap[topic] ?? 'general' : 'general');
  if (country !== 'all') {
    url.searchParams.set('country', country);
  }

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(5000) });
  if (!res.ok) return [];
  const json = (await res.json()) as {
    articles?: {
      title: string;
      description?: string;
      url: string;
      image?: string;
      publishedAt?: string;
      source?: { name?: string };
    }[];
  };

  const targetTopic: DeskTopic = topic !== 'all' ? (topic as DeskTopic) : 'world';
  const results: LiveArticlePayload[] = [];
  for (let i = 0; i < (json.articles?.length ?? 0); i++) {
    const item = json.articles![i];
    const externalUrl = safeHttpUrl(item.url);
    if (!externalUrl || !item.title || isPaywalledDomain(externalUrl)) continue;
    const sourceName = item.source?.name || 'GNews Wire';
    const headline = stripTagsToPlainText(item.title) || item.title;
    const deck = stripTagsToPlainText(item.description ?? '') || headline;
    const { label: publishedAt, timestamp } = formatShortDate(item.publishedAt ?? '');
    const candidateImage = safeHttpUrl(item.image);
    const image =
      candidateImage && !isLikelyTrackingOrTinyImage(candidateImage)
        ? candidateImage
        : undefined;
    results.push({
      id: makeSlugId('bbc', region, targetTopic, headline, i + 200),
      slug: makeSlugId('bbc', region, targetTopic, headline, i + 200),
      topic: targetTopic,
      topicLabel: TOPIC_LABELS[targetTopic],
      tier: 'dispatch',
      headline,
      deck,
      byline: sourceName,
      dateline: `${REGION_LABELS[region].toUpperCase()} · ${sourceName.toUpperCase()}`,
      publishedAt,
      publishedTimestamp: timestamp,
      readTimeMinutes: 4,
      image,
      imageAlt: item.title,
      briefingSummary: deck,
      pullQuote: { quote: deck, attribution: sourceName },
      sections: [{ paragraphs: [deck] }],
      keyMetrics: [{ label: 'Source', value: sourceName, context: 'GNews API' }],
      marginNotes: [],
      citations: [sourceName],
      sourceId: 'bbc',
      sourceName,
      externalUrl,
      region,
      regionLabel: REGION_LABELS[region],
      isLive: true,
    });
  }
  return results;
}

// Optional keyed API: The Guardian Open Platform
async function fetchGuardianKeyedApi(
  region: RegionId,
  topic: string,
  options?: { fromDate?: string; toDate?: string; pageSize?: number }
): Promise<LiveArticlePayload[]> {
  const apiKey = process.env.GUARDIAN_API_KEY?.trim();
  if (!apiKey) return [];

  const sectionMap: Record<string, string> = {
    world: 'world',
    technology: 'technology',
    science: 'science',
    economy: 'business',
    culture: 'culture',
    health: 'society',
    sports: 'sport',
    opinion: 'commentisfree',
  };

  const url = new URL('https://content.guardianapis.com/search');
  url.searchParams.set('api-key', apiKey);
  url.searchParams.set('show-fields', 'trailText,byline,thumbnail,body');
  url.searchParams.set('page-size', String(options?.pageSize ?? 6));
  if (options?.fromDate) {
    url.searchParams.set('from-date', options.fromDate);
  }
  if (options?.toDate) {
    url.searchParams.set('to-date', options.toDate);
  }
  if (topic !== 'all' && sectionMap[topic]) {
    url.searchParams.set('section', sectionMap[topic]);
  }
  if (region !== 'international' && region !== 'all') {
    url.searchParams.set('q', REGION_LABELS[region]);
  }

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(5000) });
  if (!res.ok) return [];
  const json = (await res.json()) as {
    response?: {
      results?: {
        id: string;
        sectionId?: string;
        webTitle: string;
        webUrl: string;
        webPublicationDate: string;
        fields?: { trailText?: string; byline?: string; thumbnail?: string; body?: string };
      }[];
    };
  };

  const results: LiveArticlePayload[] = [];
  for (const item of json.response?.results ?? []) {
    const externalUrl = safeHttpUrl(item.webUrl);
    if (!externalUrl || !item.webTitle) continue;
    const mappedTopic: DeskTopic =
      (Object.entries(sectionMap).find(([, sec]) => sec === item.sectionId)?.[0] as DeskTopic) ??
      (topic !== 'all' ? (topic as DeskTopic) : 'world');
    const headline = stripTagsToPlainText(item.webTitle) || item.webTitle;
    const deck = stripTagsToPlainText(item.fields?.trailText ?? '') || headline;
    const { label: publishedAt, timestamp } = formatShortDate(item.webPublicationDate);
    const bodySections = item.fields?.body ? parseHtmlToArticleSections(item.fields.body) : [];
    const sections =
      bodySections.length > 0 ? bodySections : [{ paragraphs: [deck] }];
    const totalWords = sections
      .flatMap((s) => s.paragraphs)
      .join(' ')
      .split(/\s+/)
      .filter(Boolean).length;
    const readTimeMinutes = Math.max(2, Math.min(18, Math.round(totalWords / 220) || 4));

    const candidateImage = safeHttpUrl(item.fields?.thumbnail);
    const image =
      candidateImage && !isLikelyTrackingOrTinyImage(candidateImage)
        ? candidateImage
        : undefined;

    results.push({
      id: `live-guardian-api-${item.id.replace(/[^a-z0-9]/gi, '-').slice(-40)}`,
      slug: item.id,
      topic: mappedTopic,
      topicLabel: TOPIC_LABELS[mappedTopic],
      tier: 'dispatch',
      headline,
      deck,
      byline: item.fields?.byline || 'The Guardian Staff',
      dateline: `${REGION_LABELS[region].toUpperCase()} · THE GUARDIAN`,
      publishedAt,
      publishedTimestamp: timestamp,
      readTimeMinutes,
      image,
      imageAlt: headline,
      briefingSummary: deck,
      pullQuote: { quote: deck, attribution: 'The Guardian Open Platform' },
      sections,
      keyMetrics: [{ label: 'Source', value: 'The Guardian', context: 'Open Platform API' }],
      marginNotes: [],
      citations: ['The Guardian'],
      sourceId: 'guardian',
      sourceName: 'The Guardian',
      externalUrl,
      region,
      regionLabel: REGION_LABELS[region],
      isLive: true,
    });
  }
  return results;
}

async function fetchLiveFeeds(
  region: RegionId,
  country: string,
  topic: string,
  source: SourceId,
  priorityRegion?: RegionId,
  priorityCountry?: string
): Promise<{
  articles: LiveArticlePayload[];
  activeProviders: string[];
}> {
  const effectivePriorityRegion: RegionId | null =
    region !== 'international' && region !== 'all'
      ? region
      : priorityRegion && priorityRegion !== 'international' && priorityRegion !== 'all'
        ? priorityRegion
        : null;
  const effectivePriorityCountry =
    country !== 'all'
      ? country
      : priorityCountry && priorityCountry !== 'all'
        ? priorityCountry
        : 'all';

  let matchingSpecs: FeedSpec[] = [];

  if (source !== 'all') {
    const regionMatched = FEED_CATALOG.filter((spec) => {
      const sourceOk = spec.sourceId === source;
      const regionOk = region === 'all' || spec.region === region;
      const topicOk = topic === 'all' || spec.topic === topic;
      return sourceOk && regionOk && topicOk;
    });

    if (regionMatched.length > 0) {
      matchingSpecs = regionMatched;
    } else {
      const anyRegionTopicMatched = FEED_CATALOG.filter(
        (spec) => spec.sourceId === source && (topic === 'all' || spec.topic === topic)
      );
      matchingSpecs =
        anyRegionTopicMatched.length > 0
          ? anyRegionTopicMatched
          : FEED_CATALOG.filter((spec) => spec.sourceId === source);
    }
  } else if (region === 'all') {
    const allAreaFeeds = FEED_CATALOG.filter((spec) => {
      const topicOk =
        topic === 'all'
          ? true
          : spec.topic === topic || (topic === 'world' && spec.topic === 'world');
      return topicOk;
    });
    const perRegionPick: FeedSpec[] = [];
    const byRegion = new Map<RegionId, number>();
    // Pick feeds from prioritized region first
    const orderedFeeds = effectivePriorityRegion
      ? [
          ...allAreaFeeds.filter((s) => s.region === effectivePriorityRegion),
          ...allAreaFeeds.filter((s) => s.region !== effectivePriorityRegion),
        ]
      : allAreaFeeds;

    for (const spec of orderedFeeds) {
      const count = byRegion.get(spec.region) ?? 0;
      const maxPerRegion =
        effectivePriorityRegion && spec.region === effectivePriorityRegion
          ? 5
          : topic !== 'all' && spec.region === 'international'
            ? 10
            : topic === 'all'
              ? 2
              : 3;
      if (count < maxPerRegion) {
        perRegionPick.push(spec);
        byRegion.set(spec.region, count + 1);
      }
    }
    matchingSpecs = perRegionPick.slice(0, 18);
  } else if (region === 'international') {
    matchingSpecs = FEED_CATALOG.filter((spec) => {
      const regionOk = spec.region === 'international';
      const topicOk = topic === 'all' || spec.topic === topic;
      return regionOk && topicOk;
    });

    if (topic === 'all') {
      matchingSpecs = [
        FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'guardian' && f.topic === 'world'),
        FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'npr' && f.topic === 'world'),
        FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'bbc' && f.topic === 'technology'),
        FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'huggingface' && f.topic === 'technology'),
        FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'arstechnica' && f.topic === 'technology'),
        FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'spaceflight' && f.topic === 'science'),
        FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'bbc' && f.topic === 'science'),
        FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'cnbc' && f.topic === 'economy'),
        FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'guardian' && f.topic === 'culture'),
        FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'bbc' && f.topic === 'health'),
        FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'bbc' && f.topic === 'sports'),
        FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'guardian' && f.topic === 'opinion'),
        FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'aljazeera' && f.topic === 'world'),
      ].filter((f): f is FeedSpec => Boolean(f));
    }

    // Prioritize feeds from the user's detected region when browsing International
    if (effectivePriorityRegion) {
      const priorityFeeds = FEED_CATALOG.filter(
        (spec) =>
          spec.region === effectivePriorityRegion &&
          (topic === 'all' || spec.topic === topic || spec.topic === 'world')
      ).slice(0, 5);
      matchingSpecs = [...priorityFeeds, ...matchingSpecs];
    }
  } else {
    // Regional edition: prioritize region-specific feeds, plus topic & global feeds ranked secondary
    const regionalFeeds = FEED_CATALOG.filter(
      (spec) =>
        spec.region === region &&
        (topic === 'all' || spec.topic === topic || spec.topic === 'world')
    );
    const topicFeeds =
      topic !== 'all' && topic !== 'world'
        ? FEED_CATALOG.filter(
            (spec) =>
              spec.region === 'international' &&
              spec.topic === topic
          ).slice(0, topic === 'technology' ? 6 : 3)
        : topic === 'all'
          ? [
              FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'guardian' && f.topic === 'world'),
              FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'bbc' && f.topic === 'technology'),
              FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'cnbc' && f.topic === 'economy'),
              FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'bbc' && f.topic === 'sports'),
            ].filter((f): f is FeedSpec => Boolean(f))
          : [];
    matchingSpecs = [...regionalFeeds, ...topicFeeds];
  }

  const limitPerFeed =
    region === 'all' || (region === 'international' && topic === 'all' && source === 'all')
      ? 3
      : 7;

  const settled = await Promise.allSettled(
    matchingSpecs.map(async (spec) => {
      if (spec.format === 'spaceflight_json') {
        return fetchSpaceflightJson(spec);
      }
      if (spec.format === 'hf_papers_json') {
        return fetchHuggingFacePapersJson(spec, limitPerFeed);
      }
      if (spec.format === 'hn_ai_json') {
        return fetchHackerNewsAiJson(spec, limitPerFeed);
      }
      const res = await fetch(spec.url, {
        signal: AbortSignal.timeout(5500),
        headers: {
          'User-Agent': 'OnyxNewsAggregator/1.0 (+https://onyxnews.local)',
          Accept: 'application/rss+xml, application/rdf+xml, application/xml, text/xml;q=0.9',
        },
      });
      if (!res.ok) {
        throw new Error(`Feed returned HTTP ${res.status}`);
      }
      const xml = await res.text();
      return parseRssFeed(xml, spec, limitPerFeed);
    })
  );

  // Query optional keyed APIs & ESPN JSON sports news
  const extraPromises: Promise<LiveArticlePayload[]>[] = [];
  if (source === 'all') {
    extraPromises.push(fetchNewsDataKeyedApi(region, country, topic).catch(() => []));
    extraPromises.push(fetchGNewsKeyedApi(region, country, topic).catch(() => []));
  }
  if (source === 'all' || source === 'guardian') {
    extraPromises.push(fetchGuardianKeyedApi(region, topic).catch(() => []));
  }
  if ((topic === 'sports' || source === 'espn') && (source === 'all' || source === 'espn')) {
    extraPromises.push(fetchEspnSportsNews().catch(() => []));
  }
  const extraResults = await Promise.all(extraPromises);

  const rawCombined: LiveArticlePayload[] = [];
  for (const r of settled) {
    if (r.status === 'fulfilled') {
      rawCombined.push(...r.value);
    }
  }
  for (const list of extraResults) {
    rawCombined.push(...list);
  }

  if (
    rawCombined.length === 0 &&
    settled.length > 0 &&
    settled.every((r) => r.status === 'rejected')
  ) {
    throw new Error('Unable to reach upstream news feeds right now.');
  }

  // Deduplicate by normalized headline (prefer official Guardian API over RSS) & sort newest first
  const seenIndex = new Map<string, number>();
  let deduped: LiveArticlePayload[] = [];
  for (const item of rawCombined.sort((a, b) => b.publishedTimestamp - a.publishedTimestamp)) {
    const key = item.headline.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 64);
    if (!key) continue;
    const existingIdx = seenIndex.get(key);
    if (existingIdx === undefined) {
      seenIndex.set(key, deduped.length);
      deduped.push(item);
    } else if (
      item.id.startsWith('live-guardian-api-') &&
      !deduped[existingIdx].id.startsWith('live-guardian-api-')
    ) {
      deduped[existingIdx] = item;
    }
  }

  // Filter by topic if specific desk requested in regional view
  if (topic !== 'all') {
    const topicMatched = deduped.filter((a) => a.topic === topic);
    if (topicMatched.length > 0) {
      deduped = topicMatched;
    }
  }

  // Boost or filter by country keywords if a specific country is selected
  if (country !== 'all') {
    const countryMeta = COUNTRY_OPTIONS.find((c) => c.code === country);
    if (countryMeta && countryMeta.keywords.length > 0) {
      const countryMatches = deduped.filter((item) => {
        const text = `${item.headline} ${item.deck} ${item.sourceName} ${item.dateline}`.toLowerCase();
        return countryMeta.keywords.some((kw) => text.includes(kw));
      });
      if (countryMatches.length > 0) {
        deduped = countryMatches;
      }
    }
  }

  // Prioritize fresh articles matching the user's region and country at the top of the feed
  if (effectivePriorityRegion || effectivePriorityCountry !== 'all') {
    const priorityCountryMeta =
      effectivePriorityCountry !== 'all'
        ? COUNTRY_OPTIONS.find((c) => c.code === effectivePriorityCountry)
        : undefined;
    const priorityRegionMeta = effectivePriorityRegion
      ? REGION_OPTIONS.find((r) => r.id === effectivePriorityRegion)
      : undefined;
    const sevenDaysAgo = Date.now() - 7 * 86_400_000;

    const getLocationPriorityScore = (item: LiveArticlePayload): number => {
      if (item.publishedTimestamp < sevenDaysAgo) return 0;
      const haystack = `${item.headline} ${item.deck} ${item.sourceName} ${item.dateline}`.toLowerCase();
      if (
        priorityCountryMeta &&
        priorityCountryMeta.keywords.length > 0 &&
        priorityCountryMeta.keywords.some((kw) => haystack.includes(kw))
      ) {
        return 3;
      }
      if (effectivePriorityRegion && item.region === effectivePriorityRegion) {
        return 2;
      }
      if (
        priorityRegionMeta &&
        haystack.includes(priorityRegionMeta.label.toLowerCase())
      ) {
        return 1;
      }
      return 0;
    };

    deduped.sort((a, b) => {
      const scoreDiff = getLocationPriorityScore(b) - getLocationPriorityScore(a);
      if (scoreDiff !== 0) return scoreDiff;
      return b.publishedTimestamp - a.publishedTimestamp;
    });
  }

  // Assign editorial salience tiers cleanly: 1 lead (preferring item with image), 3 features, rest dispatches
  const articles = deduped.slice(0, 24);
  const leadIdx = articles.findIndex((a) => Boolean(a.image));
  if (leadIdx > 0) {
    const [lead] = articles.splice(leadIdx, 1);
    articles.unshift(lead);
  }

  let featureCount = 0;
  for (let i = 0; i < articles.length; i++) {
    if (i === 0) {
      articles[i].tier = 'lead';
    } else if (featureCount < 3 && articles[i].image) {
      articles[i].tier = 'feature';
      featureCount++;
    } else if (
      articles[i].topic === 'culture' &&
      articles[i].image &&
      !articles.some((a) => a.tier === 'culture')
    ) {
      articles[i].tier = 'culture';
    } else {
      articles[i].tier = 'dispatch';
    }
  }

  const activeProviders = Array.from(new Set(articles.map((a) => a.sourceName)));
  return { articles, activeProviders };
}

const pastWeekCache = new Map<
  string,
  { expiresAt: number; fetchedAt: string; articles: (LiveArticlePayload & { archiveDateKey: string })[] }
>();

function toDateKeyWithOffset(timestamp: number, tzOffsetMinutes: number): string {
  const shifted = new Date(timestamp - tzOffsetMinutes * 60_000);
  if (!Number.isFinite(shifted.getTime())) return '';
  return shifted.toISOString().slice(0, 10);
}

async function fetchPastWeekNews(
  todayDateStr: string,
  tzOffsetMinutes: number,
  region: RegionId,
  focusDateStr?: string
): Promise<{ articles: (LiveArticlePayload & { archiveDateKey: string })[] }> {
  const [y, m, d] = todayDateStr.split('-').map(Number);
  const todayStartMs = Date.UTC(y, m - 1, d, 0, 0, 0) + tzOffsetMinutes * 60_000;
  const weekStartMs = todayStartMs - 7 * 86_400_000;

  let windowStartMs = weekStartMs;
  let windowEndMs = todayStartMs;
  if (focusDateStr && /^\d{4}-\d{2}-\d{2}$/.test(focusDateStr)) {
    const [fy, fm, fd] = focusDateStr.split('-').map(Number);
    windowStartMs = Date.UTC(fy, fm - 1, fd, 0, 0, 0) + tzOffsetMinutes * 60_000;
    windowEndMs = windowStartMs + 86_400_000;
  }

  const fromDateParam = new Date(windowStartMs).toISOString().slice(0, 10);
  const toDateParam = new Date(windowEndMs - 1000).toISOString().slice(0, 10);
  const yesterdayKey = toDateKeyWithOffset(todayStartMs - 43_200_000, tzOffsetMinutes);
  const twoDaysAgoKey = toDateKeyWithOffset(todayStartMs - 86_400_000 - 43_200_000, tzOffsetMinutes);

  const targetRegion: RegionId = region === 'all' ? 'international' : region;
  const regionalSpecs = FEED_CATALOG.filter((f) => f.region === targetRegion).slice(0, 8);
  const extraSpecs = [
    FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'bbc' && f.topic === 'world'),
    FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'guardian' && f.topic === 'world'),
    FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'npr' && f.topic === 'world'),
    FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'aljazeera' && f.topic === 'world'),
    FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'arstechnica' && f.topic === 'technology'),
    FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'huggingface' && f.topic === 'technology'),
    FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'spaceflight' && f.topic === 'science'),
    FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'bbc' && f.topic === 'sports'),
    FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'cnbc' && f.topic === 'economy'),
    FEED_CATALOG.find((f) => f.region === 'international' && f.sourceId === 'guardian' && f.topic === 'culture'),
  ].filter((f): f is FeedSpec => Boolean(f));

  const specSet = new Map<string, FeedSpec>();
  for (const s of [...regionalSpecs, ...extraSpecs]) {
    specSet.set(`${s.sourceId}:${s.url}`, s);
  }
  const specs = Array.from(specSet.values());

  const settled = await Promise.allSettled([
    ...specs.map(async (spec) => {
      if (spec.format === 'spaceflight_json') {
        return fetchSpaceflightJson(spec, 45, {
          startIso: new Date(windowStartMs).toISOString(),
          endIso: new Date(windowEndMs).toISOString(),
        });
      }
      if (spec.format === 'hf_papers_json') {
        const hfDates = focusDateStr ? [focusDateStr] : [yesterdayKey, twoDaysAgoKey].filter(Boolean);
        const hfChunks = await Promise.all(
          hfDates.map((dKey) => fetchHuggingFacePapersJson(spec, 6, dKey).catch(() => []))
        );
        return hfChunks.flat();
      }
      if (spec.format === 'hn_ai_json') {
        return fetchHackerNewsAiJson(spec, 15);
      }
      const res = await fetch(spec.url, {
        signal: AbortSignal.timeout(5500),
        headers: {
          'User-Agent': 'OnyxNewsAggregator/1.0 (+https://onyxnews.local)',
          Accept: 'application/rss+xml, application/rdf+xml, application/xml, text/xml;q=0.9',
        },
      });
      if (!res.ok) return [];
      const xml = await res.text();
      return parseRssFeed(xml, spec, 40);
    }),
    fetchGuardianKeyedApi(targetRegion, 'all', {
      fromDate: fromDateParam,
      toDate: toDateParam,
      pageSize: 35,
    }).catch(() => []),
  ]);

  const rawCombined: LiveArticlePayload[] = [];
  for (const r of settled) {
    if (r.status === 'fulfilled') {
      rawCombined.push(...r.value);
    }
  }

  const seen = new Set<string>();
  const deduped: LiveArticlePayload[] = [];
  for (const item of rawCombined.sort((a, b) => b.publishedTimestamp - a.publishedTimestamp)) {
    const key = item.headline.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 64);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    deduped.push(item);
  }

  const inWindow = deduped.filter(
    (a) => a.publishedTimestamp >= windowStartMs && a.publishedTimestamp < windowEndMs
  );

  // Balance across available days in the past week (up to 6 per day first, then fill up to 42)
  const dayBuckets = new Map<string, LiveArticlePayload[]>();
  for (const item of inWindow) {
    const dKey = toDateKeyWithOffset(item.publishedTimestamp, tzOffsetMinutes);
    if (!dKey) continue;
    const arr = dayBuckets.get(dKey) ?? [];
    arr.push(item);
    dayBuckets.set(dKey, arr);
  }

  const balanced: LiveArticlePayload[] = [];
  const usedIds = new Set<string>();
  for (const items of dayBuckets.values()) {
    for (const item of items.slice(0, 6)) {
      balanced.push(item);
      usedIds.add(item.id);
    }
  }
  for (const item of inWindow) {
    if (balanced.length >= 42) break;
    if (!usedIds.has(item.id)) {
      balanced.push(item);
      usedIds.add(item.id);
    }
  }

  balanced.sort((a, b) => b.publishedTimestamp - a.publishedTimestamp);

  const articles = balanced.slice(0, 42).map((a) => {
    const shifted = new Date(a.publishedTimestamp - tzOffsetMinutes * 60_000);
    const localPublishedAt = Number.isFinite(shifted.getTime())
      ? shifted.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          timeZone: 'UTC',
        })
      : a.publishedAt;
    const archiveDateKey = toDateKeyWithOffset(a.publishedTimestamp, tzOffsetMinutes);
    return {
      ...a,
      publishedAt: localPublishedAt,
      archiveDateKey,
      tier: 'dispatch' as const,
    };
  });

  return { articles };
}

function detectVisitorRegionFromHeaders(req: Request): {
  detectedRegion: RegionId;
  detectedCountry: string;
  method: 'geo-header' | 'accept-language' | 'default';
} {
  const headerCandidates = [
    req.headers['cf-ipcountry'],
    req.headers['x-appengine-country'],
    req.headers['x-vercel-ip-country'],
    req.headers['x-country-code'],
  ];

  for (const raw of headerCandidates) {
    if (typeof raw === 'string') {
      const code = raw.trim().toUpperCase();
      if (code && code !== 'XX' && code !== 'ZZ' && COUNTRY_CODE_TO_REGION[code]) {
        return {
          detectedRegion: COUNTRY_CODE_TO_REGION[code],
          detectedCountry: code.toLowerCase(),
          method: 'geo-header',
        };
      }
    }
  }

  const acceptLang = typeof req.headers['accept-language'] === 'string'
    ? req.headers['accept-language']
    : '';
  const regionTagMatch = acceptLang.match(/[a-z]{2}-([A-Z]{2})/);
  if (regionTagMatch) {
    const code = regionTagMatch[1].toUpperCase();
    if (COUNTRY_CODE_TO_REGION[code]) {
      return {
        detectedRegion: COUNTRY_CODE_TO_REGION[code],
        detectedCountry: code.toLowerCase(),
        method: 'accept-language',
      };
    }
  }

  return {
    detectedRegion: 'international',
    detectedCountry: 'all',
    method: 'default',
  };
}

const geolocateCache = new Map<
  string,
  {
    expiresAt: number;
    payload: {
      detectedRegion: RegionId;
      detectedCountry: string;
      countryName: string;
      localityLabel: string;
      regionLabel: string;
      method: 'device-gps';
    };
  }
>();

const COUNTRY_GEO_BOXES: {
  code: string;
  name: string;
  region: RegionId;
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}[] = [
  { code: 'ke', name: 'Kenya', region: 'east-africa', minLat: -4.8, maxLat: 5.2, minLng: 33.8, maxLng: 41.9 },
  { code: 'ug', name: 'Uganda', region: 'east-africa', minLat: -1.5, maxLat: 4.3, minLng: 29.5, maxLng: 35.1 },
  { code: 'rw', name: 'Rwanda', region: 'east-africa', minLat: -2.9, maxLat: -1.0, minLng: 28.8, maxLng: 30.9 },
  { code: 'tz', name: 'Tanzania', region: 'east-africa', minLat: -11.8, maxLat: -0.9, minLng: 29.3, maxLng: 40.5 },
  { code: 'et', name: 'Ethiopia', region: 'east-africa', minLat: 3.3, maxLat: 14.9, minLng: 32.9, maxLng: 48.0 },
  { code: 'ng', name: 'Nigeria', region: 'africa', minLat: 4.2, maxLat: 13.9, minLng: 2.6, maxLng: 14.7 },
  { code: 'gh', name: 'Ghana', region: 'africa', minLat: 4.7, maxLat: 11.2, minLng: -3.3, maxLng: 1.3 },
  { code: 'za', name: 'South Africa', region: 'africa', minLat: -35.0, maxLat: -22.0, minLng: 16.3, maxLng: 33.0 },
  { code: 'eg', name: 'Egypt', region: 'africa', minLat: 22.0, maxLat: 31.7, minLng: 24.7, maxLng: 36.9 },
  { code: 'gb', name: 'United Kingdom', region: 'europe', minLat: 49.8, maxLat: 60.9, minLng: -8.7, maxLng: 1.8 },
  { code: 'de', name: 'Germany', region: 'europe', minLat: 47.2, maxLat: 55.1, minLng: 5.8, maxLng: 15.1 },
  { code: 'fr', name: 'France', region: 'europe', minLat: 41.3, maxLat: 51.2, minLng: -5.2, maxLng: 9.7 },
  { code: 'ua', name: 'Ukraine', region: 'europe', minLat: 44.3, maxLat: 52.4, minLng: 22.1, maxLng: 40.3 },
  { code: 'ae', name: 'UAE', region: 'middle-east', minLat: 22.6, maxLat: 26.2, minLng: 51.5, maxLng: 56.4 },
  { code: 'sa', name: 'Saudi Arabia', region: 'middle-east', minLat: 16.3, maxLat: 32.2, minLng: 34.5, maxLng: 55.7 },
  { code: 'sg', name: 'Singapore', region: 'asia', minLat: 1.15, maxLat: 1.48, minLng: 103.6, maxLng: 104.1 },
  { code: 'in', name: 'India', region: 'asia', minLat: 6.7, maxLat: 35.6, minLng: 68.1, maxLng: 97.4 },
  { code: 'jp', name: 'Japan', region: 'asia', minLat: 24.0, maxLat: 45.6, minLng: 122.9, maxLng: 146.0 },
  { code: 'au', name: 'Australia', region: 'asia', minLat: -43.8, maxLat: -10.5, minLng: 112.9, maxLng: 154.0 },
  { code: 'us', name: 'United States', region: 'americas', minLat: 24.3, maxLat: 49.5, minLng: -125.0, maxLng: -66.8 },
  { code: 'ca', name: 'Canada', region: 'americas', minLat: 41.7, maxLat: 83.2, minLng: -141.0, maxLng: -52.6 },
  { code: 'br', name: 'Brazil', region: 'americas', minLat: -33.8, maxLat: 5.3, minLng: -74.0, maxLng: -34.7 },
];

function fallbackRegionFromCoordinates(lat: number, lng: number): {
  detectedRegion: RegionId;
  detectedCountry: string;
  countryName: string;
} {
  for (const box of COUNTRY_GEO_BOXES) {
    if (lat >= box.minLat && lat <= box.maxLat && lng >= box.minLng && lng <= box.maxLng) {
      return {
        detectedRegion: box.region,
        detectedCountry: box.code,
        countryName: box.name,
      };
    }
  }

  // Broad regional bounding boxes
  if (lat >= -12 && lat <= 15 && lng >= 28 && lng <= 52) {
    return { detectedRegion: 'east-africa', detectedCountry: 'all', countryName: 'East Africa' };
  }
  if (lat >= 12 && lat <= 42 && lng >= 32 && lng <= 63) {
    return { detectedRegion: 'middle-east', detectedCountry: 'all', countryName: 'Middle East' };
  }
  if (lat >= -36 && lat <= 37 && lng >= -18 && lng <= 52) {
    return { detectedRegion: 'africa', detectedCountry: 'all', countryName: 'Africa' };
  }
  if (lat >= 35 && lat <= 72 && lng >= -25 && lng <= 45) {
    return { detectedRegion: 'europe', detectedCountry: 'all', countryName: 'Europe' };
  }
  if (lat >= -48 && lat <= 55 && lng >= 60 && lng <= 180) {
    return { detectedRegion: 'asia', detectedCountry: 'all', countryName: 'Asia-Pacific' };
  }
  if (lat >= -56 && lat <= 84 && lng >= -170 && lng <= -34) {
    return { detectedRegion: 'americas', detectedCountry: 'all', countryName: 'Americas' };
  }

  return { detectedRegion: 'international', detectedCountry: 'all', countryName: 'International' };
}

let lastNominatimRequestMs = 0;
let nominatimQueue: Promise<void> = Promise.resolve();

function scheduleNominatimSlot(): Promise<void> {
  const slot = nominatimQueue.then(async () => {
    const waitMs = Math.max(0, 1000 - (Date.now() - lastNominatimRequestMs));
    if (waitMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    lastNominatimRequestMs = Date.now();
  });
  nominatimQueue = slot.catch(() => {});
  return slot;
}

async function resolveCoordinatesToRegion(lat: number, lng: number) {
  const cacheKey = `${lat.toFixed(1)},${lng.toFixed(1)}`;
  const cached = geolocateCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  const fallback = fallbackRegionFromCoordinates(lat, lng);
  let detectedRegion: RegionId = fallback.detectedRegion;
  let detectedCountry: string = fallback.detectedCountry;
  let countryName: string = fallback.countryName;
  let localityLabel = fallback.countryName;

  const contactEmail = process.env.CONTACT_EMAIL?.trim();
  if (contactEmail) {
    try {
      await scheduleNominatimSlot();
      const revUrl = new URL('https://nominatim.openstreetmap.org/reverse');
      revUrl.searchParams.set('format', 'jsonv2');
      revUrl.searchParams.set('lat', String(lat));
      revUrl.searchParams.set('lon', String(lng));
      revUrl.searchParams.set('zoom', '8');
      revUrl.searchParams.set('accept-language', 'en');

      const res = await fetch(revUrl.toString(), {
        signal: AbortSignal.timeout(4000),
        headers: {
          'User-Agent': `OnyxNews/1.0 (${contactEmail})`,
          Accept: 'application/json',
        },
      });
    if (res.ok) {
      const json = (await res.json()) as {
        address?: {
          country_code?: string;
          country?: string;
          city?: string;
          town?: string;
          state?: string;
          region?: string;
        };
      };
      const rawCode = json.address?.country_code?.trim().toUpperCase();
      if (rawCode) {
        const mappedRegion = COUNTRY_CODE_TO_REGION[rawCode];
        if (mappedRegion) {
          detectedRegion = mappedRegion;
        }
        const lowerCode = rawCode.toLowerCase();
        detectedCountry = ALLOWED_COUNTRIES.has(lowerCode) ? lowerCode : 'all';
      }
      if (json.address?.country) {
        countryName = json.address.country;
      }
      const place =
        json.address?.city || json.address?.town || json.address?.state || json.address?.region;
      localityLabel = place && countryName ? `${place}, ${countryName}` : countryName;
    }
    } catch {
      // Keep coordinate bounding-box fallback cleanly
    }
  }

  const payload = {
    detectedRegion,
    detectedCountry,
    countryName,
    localityLabel,
    regionLabel: REGION_LABELS[detectedRegion],
    method: 'device-gps' as const,
  };
  setBoundedCacheEntry(geolocateCache, cacheKey, {
    expiresAt: Date.now() + 6 * 60 * 60_000,
    payload,
  });
  return payload;
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(
    helmet({
      xFrameOptions: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: isProd ? ["'self'"] : ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'", 'https:', 'ws:', 'wss:'],
          workerSrc: ["'self'"],
          manifestSrc: ["'self'"],
          frameAncestors: null,
          upgradeInsecureRequests: isProd ? [] : null,
        },
      },
    })
  );
  app.use(express.json({ limit: '1mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again shortly.' },
  });
  app.use('/api', apiLimiter);

  await initDatabase();

  app.get('/api/region', (req: Request, res: Response) => {
    const detection = detectVisitorRegionFromHeaders(req);
    res.json({
      ...detection,
      regions: REGION_OPTIONS,
      countries: COUNTRY_OPTIONS,
    });
  });

  app.get('/api/region/geolocate', async (req: Request, res: Response) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({ error: 'Invalid latitude or longitude coordinates.' });
      return;
    }

    const resolved = await resolveCoordinatesToRegion(lat, lng);
    res.json(resolved);
  });

  app.get('/api/sources', (_req: Request, res: Response) => {
    res.json({
      sources: SOURCE_METADATA,
      regions: REGION_OPTIONS,
      countries: COUNTRY_OPTIONS,
      contactEmail: process.env.CONTACT_EMAIL?.trim() || '',
      organizationName: process.env.ORGANIZATION_NAME?.trim() || 'Onyx News',
    });
  });

  app.get('/api/sports/scoreboard', async (req: Request, res: Response) => {
    const rawLeague = typeof req.query.league === 'string' ? req.query.league.toUpperCase() : 'PL';
    const forceRefresh = req.query.refresh === '1';

    if (!['PL', 'CL', 'PD', 'NBA'].includes(rawLeague)) {
      res.status(400).json({ error: 'Invalid league parameter.' });
      return;
    }

    const cacheKey = `scoreboard:${rawLeague}`;
    const cached = scoreboardCache.get(cacheKey);
    if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    try {
      const payload = await fetchSportsScoreboard(rawLeague as 'PL' | 'CL' | 'PD' | 'NBA');
      setBoundedCacheEntry(scoreboardCache, cacheKey, {
        expiresAt: Date.now() + 90 * 1000,
        payload,
      });
      res.json(payload);
    } catch {
      res.status(502).json({
        error: 'Unable to reach sports scoreboard feed.',
        matches: [],
        standings: [],
        provider: '',
      });
    }
  });

  app.get('/api/news', async (req: Request, res: Response) => {
    const rawRegion = typeof req.query.region === 'string' ? req.query.region : 'international';
    const rawCountry = typeof req.query.country === 'string' ? req.query.country.toLowerCase() : 'all';
    const rawTopic = typeof req.query.topic === 'string' ? req.query.topic : 'all';
    const rawSource = typeof req.query.source === 'string' ? req.query.source : 'all';
    const rawPriorityRegion =
      typeof req.query.priorityRegion === 'string' ? req.query.priorityRegion : '';
    const rawPriorityCountry =
      typeof req.query.priorityCountry === 'string' ? req.query.priorityCountry.toLowerCase() : 'all';
    const forceRefresh = req.query.refresh === '1';

    if (
      !ALLOWED_REGIONS.has(rawRegion) ||
      !ALLOWED_COUNTRIES.has(rawCountry) ||
      !ALLOWED_TOPICS.has(rawTopic) ||
      !ALLOWED_SOURCES.has(rawSource)
    ) {
      res.status(400).json({ error: 'Invalid region, country, topic, or source parameter.' });
      return;
    }

    const region = rawRegion as RegionId;
    const source = rawSource as SourceId;
    const priorityRegion = ALLOWED_REGIONS.has(rawPriorityRegion)
      ? (rawPriorityRegion as RegionId)
      : undefined;
    const priorityCountry = ALLOWED_COUNTRIES.has(rawPriorityCountry)
      ? rawPriorityCountry
      : 'all';

    const cacheKey = `${region}:${rawCountry}:${rawTopic}:${source}:${priorityRegion ?? ''}:${priorityCountry}`;
    const cached = responseCache.get(cacheKey);

    if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
      res.json({
        articles: cached.articles,
        fetchedAt: cached.fetchedAt,
        activeProviders: cached.activeProviders,
        region,
        regionLabel: REGION_LABELS[region],
        cached: true,
      });
      return;
    }

    try {
      const { articles, activeProviders } = await fetchLiveFeeds(
        region,
        rawCountry,
        rawTopic,
        source,
        priorityRegion,
        priorityCountry
      );
      const fetchedAt = new Date().toISOString();
      setBoundedCacheEntry(responseCache, cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        fetchedAt,
        articles,
        activeProviders,
      });
      void persistLiveArticlesBatch(articles as unknown as Article[]).catch(() => {});

      res.json({
        articles,
        fetchedAt,
        activeProviders,
        region,
        regionLabel: REGION_LABELS[region],
        cached: false,
      });
    } catch {
      res.status(502).json({
        error: 'Unable to reach external news feeds right now.',
        articles: [],
        activeProviders: [],
      });
    }
  });

  const handleArchiveRequest = async (req: Request, res: Response, forceSingleYesterday = false) => {
    const rawRegion = typeof req.query.region === 'string' ? req.query.region : 'international';
    if (!ALLOWED_REGIONS.has(rawRegion)) {
      res.status(400).json({ error: 'Invalid region parameter.', articles: [] });
      return;
    }

    const rawOffset = typeof req.query.tzOffset === 'string' ? Number(req.query.tzOffset) : 0;
    const tzOffsetMinutes =
      Number.isFinite(rawOffset) && rawOffset >= -840 && rawOffset <= 840
        ? Math.round(rawOffset)
        : 0;

    const rawToday = typeof req.query.today === 'string' ? req.query.today.trim() : '';
    const todayDateStr = /^\d{4}-\d{2}-\d{2}$/.test(rawToday)
      ? rawToday
      : new Date(Date.now() - tzOffsetMinutes * 60_000).toISOString().slice(0, 10);

    const rawFocusDate = typeof req.query.date === 'string' ? req.query.date.trim() : '';
    const focusDateStr = /^\d{4}-\d{2}-\d{2}$/.test(rawFocusDate)
      ? rawFocusDate
      : forceSingleYesterday
        ? new Date(Date.now() - tzOffsetMinutes * 60_000 - 86_400_000).toISOString().slice(0, 10)
        : undefined;

    const region = rawRegion as RegionId;
    const cacheKey = `${region}:${todayDateStr}:${focusDateStr ?? 'week'}:${tzOffsetMinutes}`;
    const cached = pastWeekCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({
        articles: cached.articles,
        today: todayDateStr,
        date: focusDateStr ?? null,
        fetchedAt: cached.fetchedAt,
        cached: true,
      });
      return;
    }

    try {
      const { articles } = await fetchPastWeekNews(
        todayDateStr,
        tzOffsetMinutes,
        region,
        focusDateStr
      );
      const fetchedAt = new Date().toISOString();
      setBoundedCacheEntry(pastWeekCache, cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS * 3,
        fetchedAt,
        articles,
      });
      res.json({
        articles,
        today: todayDateStr,
        date: focusDateStr ?? null,
        fetchedAt,
        cached: false,
      });
    } catch {
      res.status(502).json({
        error: 'Unable to load past week archive right now.',
        articles: [],
      });
    }
  };

  app.get('/api/news/past-week', (req: Request, res: Response) => handleArchiveRequest(req, res, false));
  app.get('/api/news/yesterday', (req: Request, res: Response) => handleArchiveRequest(req, res, true));

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    console.error('[server] Unhandled error:', err);
    const statusCode =
      typeof (err as { status?: number })?.status === 'number'
        ? (err as { status: number }).status
        : typeof (err as { statusCode?: number })?.statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 500;
    const message =
      statusCode < 500 && err instanceof Error
        ? err.message
        : 'An unexpected server error occurred.';
    if (req.path.startsWith('/api')) {
      res.status(statusCode).json({ error: message });
    } else {
      res.status(statusCode).type('text/plain').send(message);
    }
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`Onyx News server listening on http://0.0.0.0:${port}`);
  });
}

interface ScoreboardMatchPayload {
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

interface ScoreboardStandingPayload {
  position: number;
  team: string;
  played: number;
  points: number;
  goalDifference: number;
}

interface ScoreboardResponsePayload {
  matches: ScoreboardMatchPayload[];
  standings: ScoreboardStandingPayload[];
  provider: string;
}

const scoreboardCache = new Map<
  string,
  { expiresAt: number; payload: ScoreboardResponsePayload }
>();

const ESPN_NEWS_ENDPOINTS = [
  { url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/news', label: 'ESPN Football' },
  { url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/news', label: 'ESPN NBA' },
];

async function fetchEspnSportsNews(): Promise<LiveArticlePayload[]> {
  const settled = await Promise.allSettled(
    ESPN_NEWS_ENDPOINTS.map(async (ep) => {
      const res = await fetch(ep.url, {
        signal: AbortSignal.timeout(5000),
        headers: {
          'User-Agent': 'OnyxNewsAggregator/1.0',
          Accept: 'application/json',
        },
      });
      if (!res.ok) return [];
      const data = (await res.json()) as {
        articles?: {
          id?: number;
          headline?: string;
          description?: string;
          published?: string;
          byline?: string;
          links?: { web?: { href?: string } };
          images?: { url?: string }[];
        }[];
      };
      const items: LiveArticlePayload[] = [];
      for (let i = 0; i < Math.min(data.articles?.length ?? 0, 5); i++) {
        const a = data.articles![i];
        const headline = (a.headline ?? '').trim();
        const externalUrl = safeHttpUrl(a.links?.web?.href);
        if (!headline || !externalUrl) continue;
        const deck = (a.description ?? '').trim() || headline;
        const { label: publishedAt, timestamp } = formatShortDate(a.published ?? '');
        const candidateImage = safeHttpUrl(a.images?.[0]?.url);
        const image =
          candidateImage && !isLikelyTrackingOrTinyImage(candidateImage)
            ? candidateImage
            : undefined;
        const id = makeSlugId('espn', 'international', 'sports', headline, i);

        items.push({
          id,
          slug: id,
          topic: 'sports',
          topicLabel: TOPIC_LABELS.sports,
          tier: 'dispatch',
          headline,
          deck,
          byline: (a.byline ?? '').trim() || ep.label,
          dateline: `SPORTS · ${ep.label.toUpperCase()}`,
          publishedAt,
          publishedTimestamp: timestamp,
          readTimeMinutes: 4,
          image,
          imageAlt: headline,
          figCaption: image ? `Editorial photo via ${ep.label}` : undefined,
          briefingSummary: deck,
          pullQuote: { quote: deck, attribution: `${ep.label} · ${publishedAt}` },
          sections: [
            {
              paragraphs: [deck],
            },
          ],
          keyMetrics: [
            { label: 'Desk', value: 'Sports', context: ep.label },
            { label: 'Published', value: publishedAt, context: 'ESPN Sports API' },
          ],
          marginNotes: [],
          citations: [ep.label],
              sourceId: 'espn',
          sourceName: 'ESPN',
          externalUrl,
          region: 'international',
          regionLabel: REGION_LABELS.international,
          isLive: true,
        });
      }
      return items;
    })
  );

  const combined: LiveArticlePayload[] = [];
  for (const r of settled) {
    if (r.status === 'fulfilled') combined.push(...r.value);
  }
  return combined;
}

function hasApiSportsErrors(errors: unknown): boolean {
  if (Array.isArray(errors)) return errors.length > 0;
  if (errors && typeof errors === 'object') return Object.keys(errors).length > 0;
  return false;
}

function formatScoreboardKickoffUtc(dt: Date): string {
  return `${dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })} · ${dt.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  })} UTC`;
}

async function fetchApiSportsScoreboard(
  league: 'PL' | 'CL' | 'PD' | 'NBA',
  apiKey: string
): Promise<ScoreboardResponsePayload | null> {
  const now = Date.now();
  const nowDate = new Date(now);
  const seasonYear =
    nowDate.getUTCMonth() >= 6 ? nowDate.getUTCFullYear() : nowDate.getUTCFullYear() - 1;
  const fromDate = new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const toDate = new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  if (league === 'NBA') {
    const nbaSeason = `${seasonYear}-${seasonYear + 1}`;
    const gamesUrl = `https://v1.basketball.api-sports.io/games?league=12&season=${encodeURIComponent(nbaSeason)}`;
    const res = await fetch(gamesUrl, {
      signal: AbortSignal.timeout(5500),
      headers: { 'x-apisports-key': apiKey, Accept: 'application/json' },
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      errors?: unknown;
      response?: {
        id: number;
        date?: string;
        status?: { short?: string; timer?: string | null };
        league?: { name?: string };
        teams?: {
          home?: { name?: string };
          away?: { name?: string };
        };
        scores?: {
          home?: { total?: number | null };
          away?: { total?: number | null };
        };
      }[];
    };
    if (hasApiSportsErrors(json.errors) || !Array.isArray(json.response) || json.response.length === 0) {
      return null;
    }

    const windowGames = json.response.filter((g) => {
      const ts = g.date ? Date.parse(g.date) : NaN;
      return Number.isFinite(ts) && ts >= now - 4 * 86400_000 && ts <= now + 8 * 86400_000;
    });
    const sourceGames = windowGames.length > 0 ? windowGames : json.response;
    const sorted = [...sourceGames].sort(
      (a, b) => Math.abs(Date.parse(a.date ?? '') - now) - Math.abs(Date.parse(b.date ?? '') - now)
    );

    const liveShorts = new Set(['Q1', 'Q2', 'Q3', 'Q4', 'OT', 'BT', 'HT', 'LIVE']);
    const postShorts = new Set(['FT', 'AOT']);

    const matches: ScoreboardMatchPayload[] = sorted.slice(0, 8).map((g) => {
      const dt = new Date(g.date ?? '');
      const hasValidDate = Number.isFinite(dt.getTime());
      const short = (g.status?.short ?? 'NS').toUpperCase();
      const state: 'pre' | 'in' | 'post' = liveShorts.has(short)
        ? 'in'
        : postShorts.has(short)
          ? 'post'
          : 'pre';
      const statusLabel =
        state === 'in'
          ? g.status?.timer
            ? `${short} ${g.status.timer}`
            : short
          : state === 'post'
            ? short
            : short === 'PST' || short === 'CANC'
              ? short
              : 'Scheduled';

      return {
        id: `apisports-nba-${g.id}`,
        league: g.league?.name || 'NBA',
        homeTeam: g.teams?.home?.name || 'Home',
        awayTeam: g.teams?.away?.name || 'Away',
        homeScore:
          g.scores?.home?.total !== null && g.scores?.home?.total !== undefined
            ? String(g.scores.home.total)
            : '0',
        awayScore:
          g.scores?.away?.total !== null && g.scores?.away?.total !== undefined
            ? String(g.scores.away.total)
            : '0',
        statusLabel,
        state,
        kickoffLabel: hasValidDate ? formatScoreboardKickoffUtc(dt) : '',
        kickoffIso: hasValidDate ? dt.toISOString() : undefined,
      };
    });

    if (matches.length === 0) return null;
    return { matches, standings: [], provider: 'API-Sports' };
  }

  const leagueIdMap: Record<'PL' | 'CL' | 'PD', number> = {
    PL: 39,
    CL: 2,
    PD: 140,
  };
  const leagueId = leagueIdMap[league];
  const headers = { 'x-apisports-key': apiKey, Accept: 'application/json' };

  const [fixturesRes, standingsRes] = await Promise.all([
    fetch(
      `https://v3.football.api-sports.io/fixtures?league=${leagueId}&season=${seasonYear}&from=${fromDate}&to=${toDate}`,
      { signal: AbortSignal.timeout(5500), headers }
    ),
    fetch(
      `https://v3.football.api-sports.io/standings?league=${leagueId}&season=${seasonYear}`,
      { signal: AbortSignal.timeout(5500), headers }
    ).catch(() => null),
  ]);

  if (!fixturesRes.ok) return null;

  const fJson = (await fixturesRes.json()) as {
    errors?: unknown;
    response?: {
      fixture?: {
        id?: number;
        date?: string;
        status?: { short?: string; elapsed?: number | null };
      };
      league?: { name?: string };
      teams?: {
        home?: { name?: string };
        away?: { name?: string };
      };
      goals?: { home?: number | null; away?: number | null };
    }[];
  };

  if (hasApiSportsErrors(fJson.errors)) {
    return null;
  }

  const rawFixtures = Array.isArray(fJson.response) ? fJson.response : [];
  const sortedFixtures = [...rawFixtures].sort(
    (a, b) =>
      Math.abs(Date.parse(a.fixture?.date ?? '') - now) -
      Math.abs(Date.parse(b.fixture?.date ?? '') - now)
  );

  const liveShorts = new Set(['1H', 'HT', '2H', 'ET', 'BT', 'P', 'SUSP', 'INT', 'LIVE']);
  const postShorts = new Set(['FT', 'AET', 'PEN']);

  const matches: ScoreboardMatchPayload[] = sortedFixtures.slice(0, 8).map((item, idx) => {
    const dt = new Date(item.fixture?.date ?? '');
    const hasValidDate = Number.isFinite(dt.getTime());
    const short = (item.fixture?.status?.short ?? 'NS').toUpperCase();
    const state: 'pre' | 'in' | 'post' = liveShorts.has(short)
      ? 'in'
      : postShorts.has(short)
        ? 'post'
        : 'pre';
    const elapsed = item.fixture?.status?.elapsed;
    const statusLabel =
      state === 'in'
        ? short === 'HT'
          ? 'HT'
          : elapsed
            ? `${elapsed}'`
            : 'Live'
        : state === 'post'
          ? short
          : short === 'PST' || short === 'CANC' || short === 'ABD'
            ? short
            : 'Scheduled';

    return {
      id: `apisports-${item.fixture?.id ?? idx}`,
      league: item.league?.name || league,
      homeTeam: item.teams?.home?.name || 'Home',
      awayTeam: item.teams?.away?.name || 'Away',
      homeScore:
        item.goals?.home !== null && item.goals?.home !== undefined
          ? String(item.goals.home)
          : '0',
      awayScore:
        item.goals?.away !== null && item.goals?.away !== undefined
          ? String(item.goals.away)
          : '0',
      statusLabel,
      state,
      kickoffLabel: hasValidDate ? formatScoreboardKickoffUtc(dt) : '',
      kickoffIso: hasValidDate ? dt.toISOString() : undefined,
    };
  });

  let standings: ScoreboardStandingPayload[] = [];
  if (standingsRes && standingsRes.ok) {
    const sJson = (await standingsRes.json()) as {
      errors?: unknown;
      response?: {
        league?: {
          standings?: {
            rank: number;
            team?: { name?: string };
            points: number;
            goalsDiff: number;
            all?: { played?: number };
          }[][];
        };
      }[];
    };
    if (!hasApiSportsErrors(sJson.errors)) {
      const table = sJson.response?.[0]?.league?.standings?.[0] ?? [];
      standings = table.slice(0, 10).map((row) => ({
        position: row.rank,
        team: row.team?.name || '',
        played: row.all?.played ?? 0,
        points: row.points,
        goalDifference: row.goalsDiff,
      }));
    }
  }

  if (matches.length === 0 && standings.length === 0) {
    return null;
  }

  return { matches, standings, provider: 'API-Sports' };
}

async function fetchSportsScoreboard(
  league: 'PL' | 'CL' | 'PD' | 'NBA'
): Promise<ScoreboardResponsePayload> {
  const apiSportsKey =
    process.env.API_SPORTS_KEY?.trim() || process.env.API_FOOTBALL_KEY?.trim();
  if (apiSportsKey) {
    try {
      const apiSportsData = await fetchApiSportsScoreboard(league, apiSportsKey);
      if (apiSportsData) {
        return apiSportsData;
      }
    } catch {
      // Fall through to secondary sports providers cleanly
    }
  }

  const fdToken = process.env.FOOTBALL_DATA_API_KEY?.trim();

  // Use Football-Data.org v4 when FOOTBALL_DATA_API_KEY is configured and league is football
  if (fdToken && league !== 'NBA') {
    const [matchesRes, standingsRes] = await Promise.all([
      fetch(`https://api.football-data.org/v4/competitions/${league}/matches`, {
        signal: AbortSignal.timeout(5500),
        headers: { 'X-Auth-Token': fdToken, Accept: 'application/json' },
      }),
      fetch(`https://api.football-data.org/v4/competitions/${league}/standings`, {
        signal: AbortSignal.timeout(5500),
        headers: { 'X-Auth-Token': fdToken, Accept: 'application/json' },
      }).catch(() => null),
    ]);

    if (matchesRes.ok) {
      const mJson = (await matchesRes.json()) as {
        competition?: { name?: string };
        matches?: {
          id: number;
          utcDate: string;
          status: string;
          homeTeam?: { shortName?: string; name?: string };
          awayTeam?: { shortName?: string; name?: string };
          score?: { fullTime?: { home?: number | null; away?: number | null } };
        }[];
      };

      const rawMatches = mJson.matches ?? [];
      // Pick live/recent/upcoming slice centered around today
      const now = Date.now();
      const sorted = [...rawMatches].sort(
        (a, b) => Math.abs(Date.parse(a.utcDate) - now) - Math.abs(Date.parse(b.utcDate) - now)
      );

      const matches: ScoreboardMatchPayload[] = sorted.slice(0, 8).map((m) => {
        const dt = new Date(m.utcDate);
        const hasValidDate = Number.isFinite(dt.getTime());
        const kickoffLabel = hasValidDate
          ? `${dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })} · ${dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })} UTC`
          : '';
        const isLive = m.status === 'IN_PLAY' || m.status === 'PAUSED' || m.status === 'LIVE';
        const isPost = m.status === 'FINISHED';
        const state: 'pre' | 'in' | 'post' = isLive ? 'in' : isPost ? 'post' : 'pre';
        const homeScore = m.score?.fullTime?.home;
        const awayScore = m.score?.fullTime?.away;

        return {
          id: `fd-${m.id}`,
          league: mJson.competition?.name ?? league,
          homeTeam: m.homeTeam?.shortName || m.homeTeam?.name || 'Home',
          awayTeam: m.awayTeam?.shortName || m.awayTeam?.name || 'Away',
          homeScore: homeScore !== null && homeScore !== undefined ? String(homeScore) : '0',
          awayScore: awayScore !== null && awayScore !== undefined ? String(awayScore) : '0',
          statusLabel: isLive ? 'Live' : isPost ? 'Final' : 'Scheduled',
          state,
          kickoffLabel,
          kickoffIso: hasValidDate ? dt.toISOString() : undefined,
        };
      });

      let standings: ScoreboardStandingPayload[] = [];
      if (standingsRes && standingsRes.ok) {
        const sJson = (await standingsRes.json()) as {
          standings?: {
            type?: string;
            table?: {
              position: number;
              team?: { shortName?: string; name?: string };
              playedGames: number;
              points: number;
              goalDifference: number;
            }[];
          }[];
        };
        const totalTable =
          sJson.standings?.find((s) => s.type === 'TOTAL')?.table ??
          sJson.standings?.[0]?.table ??
          [];
        standings = totalTable.slice(0, 10).map((row) => ({
          position: row.position,
          team: row.team?.shortName || row.team?.name || '',
          played: row.playedGames,
          points: row.points,
          goalDifference: row.goalDifference,
        }));
      }

      if (matches.length > 0 || standings.length > 0) {
        return { matches, standings, provider: 'Football-Data.org' };
      }
    }
  }

  // Fallback / NBA live scoreboard via ESPN public JSON endpoint
  const espnMap: Record<'PL' | 'CL' | 'PD' | 'NBA', string> = {
    PL: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard',
    CL: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard',
    PD: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard',
    NBA: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard',
  };

  const espnRes = await fetch(espnMap[league], {
    signal: AbortSignal.timeout(5000),
    headers: {
      'User-Agent': 'OnyxNewsAggregator/1.0',
      Accept: 'application/json',
    },
  });
  if (!espnRes.ok) {
    return { matches: [], standings: [], provider: '' };
  }

  const espnJson = (await espnRes.json()) as {
    leagues?: { name?: string }[];
    events?: {
      id: string;
      date: string;
      status?: { type?: { state?: string; shortDetail?: string } };
      competitions?: {
        competitors?: {
          homeAway?: string;
          score?: string;
          team?: { shortDisplayName?: string; displayName?: string };
        }[];
      }[];
    }[];
  };

  const leagueName = espnJson.leagues?.[0]?.name ?? league;
  const matches: ScoreboardMatchPayload[] = (espnJson.events ?? []).slice(0, 8).map((ev) => {
    const competitors = ev.competitions?.[0]?.competitors ?? [];
    const home = competitors.find((c) => c.homeAway === 'home') ?? competitors[0];
    const away = competitors.find((c) => c.homeAway === 'away') ?? competitors[1];
    const rawState = ev.status?.type?.state;
    const state: 'pre' | 'in' | 'post' =
      rawState === 'in' ? 'in' : rawState === 'post' ? 'post' : 'pre';
    const dt = new Date(ev.date);
    const hasValidDate = Number.isFinite(dt.getTime());
    const kickoffLabel = hasValidDate
      ? `${dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })} · ${dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })} UTC`
      : '';
    const rawDetail = ev.status?.type?.shortDetail ?? 'Scheduled';
    const statusLabel =
      state === 'pre' && /\d{1,2}:\d{2}/.test(rawDetail) ? 'Scheduled' : rawDetail;

    return {
      id: `espn-${ev.id}`,
      league: leagueName,
      homeTeam: home?.team?.shortDisplayName || home?.team?.displayName || 'Home',
      awayTeam: away?.team?.shortDisplayName || away?.team?.displayName || 'Away',
      homeScore: home?.score ?? '0',
      awayScore: away?.score ?? '0',
      statusLabel,
      state,
      kickoffLabel,
      kickoffIso: hasValidDate ? dt.toISOString() : undefined,
    };
  });

  return { matches, standings: [], provider: 'ESPN' };
}

interface FullArticleSection {
  subheading?: string;
  paragraphs: string[];
}

const BOILERPLATE_RE =
  /^(cookie|cookies|privacy policy|terms of (use|service)|subscribe|sign up|newsletter|advertisement|all rights reserved|copyright|related (articles|stories|topics)|follow us|share this|more from|read more:?$|skip to (main )?content|javascript is (required|disabled))/i;

const MAX_EXTRACTED_PARAGRAPHS = 250;

function extractSectionsFromHtmlScope(scope: string): FullArticleSection[] {
  const sections: FullArticleSection[] = [];
  let currentSubheading: string | undefined;
  let currentParagraphs: string[] = [];
  let totalParagraphs = 0;
  const seenParagraphs = new Set<string>();

  const blockRegex = /<(h2|h3|p)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(scope)) !== null) {
    const tag = match[1].toLowerCase();
    const text = stripTagsToPlainText(match[2]).replace(/\n+/g, ' ').trim();
    if (!text) continue;

    if (tag === 'h2' || tag === 'h3') {
      if (text.length >= 4 && text.length <= 140 && !BOILERPLATE_RE.test(text)) {
        if (currentParagraphs.length > 0) {
          sections.push({
            subheading: currentSubheading,
            paragraphs: currentParagraphs,
          });
          currentParagraphs = [];
        }
        currentSubheading = text;
      }
      continue;
    }

    if (text.length < 22) continue;
    if (BOILERPLATE_RE.test(text)) continue;

    const norm = text.toLowerCase().slice(0, 80);
    if (seenParagraphs.has(norm)) continue;
    seenParagraphs.add(norm);
    currentParagraphs.push(text);
    totalParagraphs += 1;
    if (totalParagraphs >= MAX_EXTRACTED_PARAGRAPHS) break;
  }

  if (currentParagraphs.length > 0) {
    sections.push({
      subheading: currentSubheading,
      paragraphs: currentParagraphs,
    });
  }

  return sections;
}

function countSectionChars(sections: FullArticleSection[]): number {
  return sections.flatMap((s) => s.paragraphs).join(' ').length;
}

function parseHtmlToArticleSections(html: string): FullArticleSection[] {
  const cleaned = html
    .replace(
      /<(script|style|noscript|svg|nav|header|footer|aside|form|button|template|dialog|figcaption)\b[^>]*>[\s\S]*?<\/\1>/gi,
      ' '
    )
    .replace(/<!--[\s\S]*?-->/g, ' ');

  const articleMatch = cleaned.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
  const mainMatch = cleaned.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);

  const articleSections =
    articleMatch && articleMatch[1].length > 250
      ? extractSectionsFromHtmlScope(articleMatch[1])
      : [];
  const mainSections =
    mainMatch && mainMatch[1].length > 250
      ? extractSectionsFromHtmlScope(mainMatch[1])
      : [];

  const articleParaCount = articleSections.reduce((acc, s) => acc + s.paragraphs.length, 0);
  const articleChars = countSectionChars(articleSections);
  const mainParaCount = mainSections.reduce((acc, s) => acc + s.paragraphs.length, 0);
  const mainChars = countSectionChars(mainSections);

  // Prefer <article> when it contains substantial body text to avoid footer/sidebar noise
  if (articleParaCount >= 2 && articleChars >= 450 && articleChars >= mainChars * 0.65) {
    return articleSections;
  }
  if (mainParaCount >= 2 && mainChars >= 450) {
    return mainChars >= articleChars ? mainSections : articleSections;
  }

  const fullSections = extractSectionsFromHtmlScope(cleaned);
  const fullChars = countSectionChars(fullSections);

  if (articleChars >= mainChars && articleChars >= fullChars && articleChars > 0) {
    return articleSections;
  }
  if (mainChars >= fullChars && mainChars > 0) {
    return mainSections;
  }
  return fullSections;
}

startServer();
