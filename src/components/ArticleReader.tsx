import { useEffect, useState } from 'react';
import { ArrowLeft, Check, ExternalLink, Flag, Share2 } from 'lucide-react';
import type { Article, TopicId } from '../types/news';
import { cleanArticleParagraphs, cleanArticleText } from '../utils/cleanText';
import { EditorialImage } from './EditorialImage';

function getSafeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    if (parsed.protocol === 'http:') {
      if (parsed.port && parsed.port !== '80') {
        return null;
      }
      parsed.protocol = 'https:';
      parsed.port = '';
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

interface ArticleReaderProps {
  article: Article;
  relatedArticles: Article[];
  contactEmail?: string;
  onBack: () => void;
  onSelectArticle: (articleId: string) => void;
  onSelectTopic: (topic: TopicId) => void;
}

export function ArticleReader({
  article,
  relatedArticles,
  contactEmail = '',
  onBack,
  onSelectArticle,
  onSelectTopic,
}: ArticleReaderProps) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied'>('idle');

  const safeExternalUrl = getSafeExternalUrl(article.externalUrl);
  const sourceLabel = article.sourceName || 'Publisher';
  const safeContactEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())
    ? contactEmail.trim()
    : '';
  const reportSubject = `Problem report: ${article.headline}`;
  const reportBody = `Article: ${article.headline}\nSource: ${sourceLabel}\nURL: ${safeExternalUrl || (typeof window !== 'undefined' ? window.location.href : '')}\n\nPlease describe the issue:\n`;
  const reportMailtoHref = `mailto:${safeContactEmail}?subject=${encodeURIComponent(reportSubject)}&body=${encodeURIComponent(reportBody)}`;
  const isGuardianApiArticle =
    article.id.startsWith('live-guardian-api-') &&
    article.sections.flatMap((s) => s.paragraphs).length > 1;
  const summaryText = cleanArticleText(article.deck || article.briefingSummary);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setShareStatus('idle');
  }, [article.id]);

  const handleShare = async () => {
    const shareUrl =
      safeExternalUrl || (typeof window !== 'undefined' ? window.location.href : '');
    const shareTitle = cleanArticleText(article.headline);
    const shareText = `${shareTitle} — ${sourceLabel}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    if (!shareUrl) return;
    let copied = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = shareUrl;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setShareStatus('copied');
      window.setTimeout(() => {
        setShareStatus('idle');
      }, 2500);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(1, Math.max(0, scrollTop / docHeight)));
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [article.id]);

  let renderedFirstParagraph = false;

  return (
    <article className="relative bg-[#F8FAFC] dark:bg-[#0B0F17]">
      {/* Thin Compositor-Only Reading Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[3px] z-40 bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-[#2563EB] dark:bg-[#3B82F6] origin-left transition-transform duration-75"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-8 sm:py-8">
        {/* Top Navigation & Article Metadata Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800/80 mb-6">
          <div className="min-w-0 flex-1 flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800 rounded-full hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back</span>
            </button>

            <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={() => {
                  onSelectTopic(article.topic);
                }}
                className="font-semibold uppercase tracking-widest text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                {article.topicLabel}
              </button>
              <span aria-hidden="true">·</span>
              <span>{article.publishedAt}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">

            <button
              type="button"
              onClick={() => void handleShare()}
              aria-label="Share article"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800 rounded-full hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              {shareStatus === 'copied' ? (
                <>
                  <Check
                    className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>Link copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Share</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Article Masthead */}
        <header className="max-w-3xl mb-8">
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[46px] font-bold text-slate-950 dark:text-white leading-[1.14] tracking-tight mb-4 headline-balance">
            {cleanArticleText(article.headline)}
          </h1>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400 pt-4 border-t border-slate-200/80 dark:border-slate-800/80">
            {article.sourceName && (
              <>
                <span className="font-semibold text-slate-950 dark:text-white">
                  {article.sourceName}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>
              By <strong className="font-semibold text-slate-950 dark:text-white">{article.byline}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>{article.publishedAt}</span>
          </div>
        </header>

        {/* Lead Figure */}
        <figure className="mb-10">
          <EditorialImage
            src={article.image}
            alt={article.imageAlt ?? article.headline}
            sourceName={article.sourceName}
            topic={article.topic}
            aspectClass="aspect-[16/9]"
            className="rounded-2xl"
            priority
          />
          {article.figCaption &&
            !article.figCaption.startsWith('Syndicated editorial image') && (
              <figcaption className="text-xs italic text-slate-500 dark:text-slate-400 mt-2.5">
                {article.figCaption}
              </figcaption>
            )}
        </figure>

        {/* Asymmetric 70/30 Reading Canvas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-4">
          {/* Main Prose Column (70%) */}
          <div className="lg:col-span-8">
            <div className="max-w-prose">
              {isGuardianApiArticle ? (
                article.sections.map((section, sIndex) => (
                  <section key={sIndex} className="mb-7">
                    {section.subheading && (
                      <h2 className="text-2xl font-bold text-slate-950 dark:text-white mt-8 mb-3 headline-balance">
                        {cleanArticleText(section.subheading)}
                      </h2>
                    )}

                    {cleanArticleParagraphs(section.paragraphs).map((paragraph, pIndex) => {
                      const isOpening = !renderedFirstParagraph;
                      if (isOpening) renderedFirstParagraph = true;

                      return (
                        <p
                          key={pIndex}
                          className={`text-slate-800 dark:text-slate-200 leading-[1.8] mb-5 text-[16px] ${
                            isOpening ? 'drop-cap' : ''
                          }`}
                        >
                          {paragraph}
                        </p>
                      );
                    })}
                  </section>
                ))
              ) : (
                <p className="text-slate-800 dark:text-slate-200 leading-[1.8] mb-6 text-[17px]">
                  {summaryText}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                {safeExternalUrl && (
                  <a
                    href={safeExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 py-3 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-xl shadow-sm transition-colors"
                  >
                    <span>Read full story on {sourceLabel}</span>
                    <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                )}

                {safeContactEmail && (
                  <a
                    href={reportMailtoHref}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-3 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131924] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-xl transition-colors"
                  >
                    <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Report a problem</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Right Margin Rail (30%) */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="p-5 bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-100 dark:border-slate-800 mb-3">
                Continue Reading
              </h3>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {relatedArticles.map((rel) => (
                  <li key={rel.id} className="py-3 first:pt-1 last:pb-1">
                    <span className="block text-[11px] uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA] font-semibold mb-1">
                      {rel.topicLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectArticle(rel.id)}
                      className="text-left text-sm font-bold text-slate-950 dark:text-white hover:text-[#2563EB] dark:hover:text-[#60A5FA] leading-snug transition-colors cursor-pointer"
                    >
                      {rel.headline}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

          </aside>
        </div>

      </div>
    </article>
  );
}
