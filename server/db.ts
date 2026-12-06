import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import type { Article } from '../src/types/news.ts';

interface SqliteStatementLike {
  all: (...params: unknown[]) => unknown[];
  run: (...params: unknown[]) => { changes?: number };
}

interface SqliteDatabaseLike {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatementLike;
  close: () => void;
}

interface SqlAdapter {
  dialect: 'mysql' | 'sqlite';
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<void>;
  close(): Promise<void>;
}

let adapterInstance: SqlAdapter | null = null;
let initPromise: Promise<SqlAdapter> | null = null;

function hasMysqlConfig(): boolean {
  return Boolean(
    process.env.MYSQL_HOST?.trim() &&
      process.env.MYSQL_USER?.trim() &&
      process.env.MYSQL_DATABASE?.trim()
  );
}

async function createMysqlAdapter(): Promise<SqlAdapter> {
  const host = process.env.MYSQL_HOST!.trim();
  const port = Number(process.env.MYSQL_PORT) || 3306;
  const user = process.env.MYSQL_USER!.trim();
  const password = process.env.MYSQL_PASSWORD ?? '';
  const database = process.env.MYSQL_DATABASE!.trim();
  const useSsl = process.env.MYSQL_SSL === 'true';

  const pool = mysql.createPool({
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 10,
    charset: 'utf8mb4',
    ...(useSsl ? { ssl: { rejectUnauthorized: true } } : {}),
  });

  await pool.query('SELECT 1');

  return {
    dialect: 'mysql',
    async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
      const [rows] = await pool.query(sql, params);
      return rows as T[];
    },
    async execute(sql: string, params: unknown[] = []): Promise<void> {
      await pool.query(sql, params);
    },
    async close(): Promise<void> {
      await pool.end();
    },
  };
}

async function createSqliteAdapter(): Promise<SqlAdapter> {
  const dataDir = path.resolve(process.cwd(), 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'onyx-news.db');

  const sqliteMod = (await import('node:sqlite')) as unknown as {
    DatabaseSync: new (filename: string) => SqliteDatabaseLike;
  };
  const db = new sqliteMod.DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  return {
    dialect: 'sqlite',
    async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
      const stmt = db.prepare(sql);
      return stmt.all(...params) as T[];
    },
    async execute(sql: string, params: unknown[] = []): Promise<void> {
      const stmt = db.prepare(sql);
      stmt.run(...params);
    },
    async close(): Promise<void> {
      db.close();
    },
  };
}

async function applySchema(adapter: SqlAdapter): Promise<void> {
  if (adapter.dialect === 'mysql') {
    await adapter.execute(`
      CREATE TABLE IF NOT EXISTS articles (
        id VARCHAR(160) NOT NULL PRIMARY KEY,
        slug VARCHAR(160) NOT NULL,
        origin VARCHAR(24) NOT NULL DEFAULT 'live',
        status VARCHAR(24) NOT NULL DEFAULT 'published',
        topic VARCHAR(40) NOT NULL,
        topic_label VARCHAR(80) NOT NULL,
        tier VARCHAR(24) NOT NULL DEFAULT 'dispatch',
        headline VARCHAR(512) NOT NULL,
        deck TEXT NOT NULL,
        byline VARCHAR(180) NOT NULL,
        dateline VARCHAR(180) NOT NULL,
        published_at VARCHAR(64) NOT NULL,
        published_timestamp BIGINT NOT NULL,
        read_time_minutes INT NOT NULL DEFAULT 4,
        image TEXT NULL,
        image_alt VARCHAR(512) NULL,
        fig_caption VARCHAR(512) NULL,
        briefing_summary TEXT NOT NULL,
        pull_quote_json TEXT NOT NULL,
        sections_json LONGTEXT NOT NULL,
        key_metrics_json TEXT NOT NULL,
        margin_notes_json TEXT NOT NULL,
        citations_json TEXT NOT NULL,
        source_id VARCHAR(48) NULL,
        source_name VARCHAR(120) NULL,
        external_url TEXT NULL,
        region VARCHAR(40) NULL,
        region_label VARCHAR(80) NULL,
        is_live TINYINT(1) NOT NULL DEFAULT 0,
        created_at BIGINT NOT NULL,
        updated_at BIGINT NOT NULL,
        INDEX idx_articles_origin_status (origin, status),
        INDEX idx_articles_topic_region (topic, region),
        INDEX idx_articles_published_ts (published_timestamp)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    return;
  }

  await adapter.execute(`
    CREATE TABLE IF NOT EXISTS articles (
      id TEXT NOT NULL PRIMARY KEY,
      slug TEXT NOT NULL,
      origin TEXT NOT NULL DEFAULT 'live',
      status TEXT NOT NULL DEFAULT 'published',
      topic TEXT NOT NULL,
      topic_label TEXT NOT NULL,
      tier TEXT NOT NULL DEFAULT 'dispatch',
      headline TEXT NOT NULL,
      deck TEXT NOT NULL,
      byline TEXT NOT NULL,
      dateline TEXT NOT NULL,
      published_at TEXT NOT NULL,
      published_timestamp INTEGER NOT NULL,
      read_time_minutes INTEGER NOT NULL DEFAULT 4,
      image TEXT NULL,
      image_alt TEXT NULL,
      fig_caption TEXT NULL,
      briefing_summary TEXT NOT NULL,
      pull_quote_json TEXT NOT NULL,
      sections_json TEXT NOT NULL,
      key_metrics_json TEXT NOT NULL,
      margin_notes_json TEXT NOT NULL,
      citations_json TEXT NOT NULL,
      source_id TEXT NULL,
      source_name TEXT NULL,
      external_url TEXT NULL,
      region TEXT NULL,
      region_label TEXT NULL,
      is_live INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `);
  await adapter.execute(`CREATE INDEX IF NOT EXISTS idx_articles_origin_status ON articles(origin, status)`);
  await adapter.execute(`CREATE INDEX IF NOT EXISTS idx_articles_topic_region ON articles(topic, region)`);
  await adapter.execute(`CREATE INDEX IF NOT EXISTS idx_articles_published_ts ON articles(published_timestamp)`);
}

export async function getDb(): Promise<SqlAdapter> {
  if (adapterInstance) return adapterInstance;
  if (!initPromise) {
    initPromise = (async () => {
      const adapter = hasMysqlConfig()
        ? await createMysqlAdapter()
        : await createSqliteAdapter();
      await applySchema(adapter);
      adapterInstance = adapter;
      return adapter;
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export async function initDatabase(): Promise<void> {
  try {
    await getDb();
  } catch (err) {
    const mode = hasMysqlConfig() ? 'MySQL' : 'SQLite';
    console.error(`[db] ${mode} initialization deferred:`, err instanceof Error ? err.message : 'unknown error');
  }
}

function buildArticleInsertParams(article: Article): unknown[] {
  const now = Date.now();
  const parsedAt = Date.parse(article.publishedAt);
  const publishedTs =
    typeof article.publishedTimestamp === 'number' && Number.isFinite(article.publishedTimestamp)
      ? article.publishedTimestamp
      : Number.isFinite(parsedAt)
        ? parsedAt
        : 0;

  return [
    article.id.slice(0, 160),
    (article.slug || article.id).slice(0, 160),
    'live',
    'published',
    article.topic,
    article.topicLabel,
    article.tier,
    article.headline.slice(0, 512),
    article.deck,
    article.byline.slice(0, 180),
    article.dateline.slice(0, 180),
    article.publishedAt.slice(0, 64),
    publishedTs,
    Math.max(1, Math.min(60, Math.round(article.readTimeMinutes || 4))),
    article.image ?? null,
    article.imageAlt ? article.imageAlt.slice(0, 512) : null,
    article.figCaption ? article.figCaption.slice(0, 512) : null,
    article.briefingSummary || article.deck,
    JSON.stringify(article.pullQuote ?? { quote: article.deck, attribution: article.byline }),
    JSON.stringify(article.sections ?? []),
    JSON.stringify(article.keyMetrics ?? []),
    JSON.stringify(article.marginNotes ?? []),
    JSON.stringify(article.citations ?? []),
    article.sourceId ?? null,
    article.sourceName ?? null,
    article.externalUrl ?? null,
    article.region ?? null,
    article.regionLabel ?? null,
    article.isLive ? 1 : 0,
    now,
    now,
  ];
}

async function insertArticleIfMissing(adapter: SqlAdapter, article: Article): Promise<void> {
  const verb = adapter.dialect === 'mysql' ? 'INSERT IGNORE INTO' : 'INSERT OR IGNORE INTO';
  const params = buildArticleInsertParams(article);
  await adapter.execute(
    `${verb} articles (
      id, slug, origin, status, topic, topic_label, tier,
      headline, deck, byline, dateline, published_at, published_timestamp, read_time_minutes,
      image, image_alt, fig_caption, briefing_summary, pull_quote_json, sections_json,
      key_metrics_json, margin_notes_json, citations_json, source_id, source_name,
      external_url, region, region_label, is_live, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    params
  );
}

export async function persistLiveArticlesBatch(articles: Article[]): Promise<void> {
  if (articles.length === 0) return;
  const adapter = await getDb();
  for (const article of articles.slice(0, 45)) {
    await insertArticleIfMissing(adapter, article);
  }
}
