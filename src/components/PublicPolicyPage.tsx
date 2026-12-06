import { ArrowLeft, Mail, ShieldCheck, Trash2 } from 'lucide-react';
import type { NewsSourceOption } from '../types/news';

export type PublicPageId =
  | 'privacy'
  | 'editorial-policy'
  | 'copyright'
  | 'contact';

interface PublicPolicyPageProps {
  page: PublicPageId;
  sources: NewsSourceOption[];
  contactEmail: string;
  organizationName: string;
  onBack: () => void;
  onNavigatePage: (page: PublicPageId) => void;
  onClearAllLocalData: () => void;
  localDataCleared?: boolean;
}

const PAGE_TABS: { id: PublicPageId; label: string; href: string }[] = [
  { id: 'privacy', label: 'Privacy Policy', href: '/privacy' },
  { id: 'editorial-policy', label: 'Editorial & Sourcing', href: '/editorial-policy' },
  { id: 'copyright', label: 'Copyright & Takedown', href: '/copyright' },
  { id: 'contact', label: 'Contact', href: '/contact' },
];

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function PublicPolicyPage({
  page,
  sources,
  contactEmail,
  organizationName,
  onBack,
  onNavigatePage,
  onClearAllLocalData,
  localDataCleared = false,
}: PublicPolicyPageProps) {
  const safeEmail = isValidEmail(contactEmail) ? contactEmail.trim() : '';
  const orgDisplay = organizationName.trim() || 'Onyx News';
  const listedSources = sources.filter((s) => s.id !== 'all');

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-slate-200/80 dark:border-slate-800/80">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800 rounded-full hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        <nav aria-label="Policy and contact pages" className="flex flex-wrap items-center gap-1.5">
          {PAGE_TABS.map((tab) => {
            const active = page === tab.id;
            return (
              <a
                key={tab.id}
                href={tab.href}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePage(tab.id);
                }}
                aria-current={active ? 'page' : undefined}
                className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors ${
                  active
                    ? 'bg-slate-950 text-white border-slate-950 dark:bg-white dark:text-slate-950 dark:border-white'
                    : 'bg-white dark:bg-[#131924] text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {tab.label}
              </a>
            );
          })}
        </nav>
      </div>

      <article className="bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-6 sm:p-8 space-y-6">
        {page === 'privacy' && (
          <>
            <header className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#2563EB] dark:text-[#60A5FA]">
                {orgDisplay} · Legal &amp; Privacy
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white tracking-tight">
                Privacy Policy
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                How Onyx News handles device preferences, optional location, and external requests.
              </p>
            </header>

            <section className="space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <div>
                <h2 className="text-base font-bold text-slate-950 dark:text-white mb-1">
                  No Accounts &amp; On-Device Storage
                </h2>
                <p>
                  Onyx News does not require or offer user accounts, registration, or login. Your selected regional edition, display theme, notification preferences, and saved bookmarks are stored locally on your device using browser storage (<code className="text-xs px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">localStorage</code>) and are never uploaded to a user profile server.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-950 dark:text-white mb-1">
                  Optional Phone Location
                </h2>
                <p>
                  Onyx News never accesses your device location automatically. If you choose to tap <strong>Use my phone location</strong> in Settings and confirm the disclosure prompt, your coordinates are sent once to OpenStreetMap Nominatim solely to identify your city and country so the app can pick your regional edition. Coordinates are not used for tracking or advertising.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-950 dark:text-white mb-1">
                  No Ads, Analytics, or Tracking SDKs
                </h2>
                <p>
                  Onyx News contains no advertisements, no behavioral profiling, and no third-party analytics or tracking SDKs.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-950 dark:text-white mb-1">
                  Google Fonts
                </h2>
                <p>
                  The application loads typography stylesheets and font files from Google Fonts (Playfair Display, Plus Jakarta Sans, and JetBrains Mono) to render article headings and interface text cleanly. Standard network metadata (such as your IP address and user agent) is processed by Google Fonts when fetching those font files.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F17] border border-slate-200/80 dark:border-slate-800 space-y-3">
                <h2 className="text-base font-bold text-slate-950 dark:text-white">
                  How to Clear Local Data
                </h2>
                <p>
                  You can remove all saved bookmarks, cached stories, region preferences, and alert settings stored on this device at any time by using the <strong>Clear all local data</strong> button in Settings (or below), or by clearing site data in your browser or Android app settings.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onClearAllLocalData}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clear all local data</span>
                  </button>
                  {localDataCleared && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>All local data cleared from this device.</span>
                    </span>
                  )}
                </div>
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-950 dark:text-white mb-1">
                  Privacy Contact
                </h2>
                <p>
                  For privacy questions or requests, contact{' '}
                  {safeEmail ? (
                    <a
                      href={`mailto:${safeEmail}`}
                      className="font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline"
                    >
                      {safeEmail}
                    </a>
                  ) : (
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      the administrator (set CONTACT_EMAIL in server environment)
                    </span>
                  )}
                  .
                </p>
              </div>
            </section>
          </>
        )}

        {page === 'editorial-policy' && (
          <>
            <header className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#2563EB] dark:text-[#60A5FA]">
                {orgDisplay} · Journalism &amp; Attribution
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white tracking-tight">
                Editorial &amp; Sourcing Policy
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                How Onyx News aggregates, attributes, and links to original publishers.
              </p>
            </header>

            <section className="space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <div>
                <h2 className="text-base font-bold text-slate-950 dark:text-white mb-1">
                  Headlines, Summaries &amp; Original Links
                </h2>
                <p>
                  Onyx News is a news discovery and aggregation reader. For every story, we display the headline, publisher name, author (where provided by the publisher feed), publication date, and the publisher&apos;s supplied summary. Every article always includes direct links to read the full story on the original publisher&apos;s website.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-950 dark:text-white mb-1">
                  No Full-Article Reproduction
                </h2>
                <p>
                  We do not scrape or reproduce full copyrighted articles from publisher web pages. Longer article text is displayed only where explicitly licensed or supplied through an official publisher API (such as The Guardian Open Platform when enabled).
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-950 dark:text-white mb-2">
                  Connected News Sources ({listedSources.length})
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {listedSources.map((src) => (
                    <li
                      key={src.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B0F17] border border-slate-200/80 dark:border-slate-800"
                    >
                      <p className="font-semibold text-slate-950 dark:text-white text-sm">
                        {src.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {src.coverage}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </>
        )}

        {page === 'copyright' && (
          <>
            <header className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#2563EB] dark:text-[#60A5FA]">
                {orgDisplay} · Intellectual Property
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white tracking-tight">
                Copyright &amp; Takedown Policy
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Respecting publisher rights and handling content removal requests.
              </p>
            </header>

            <section className="space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <div>
                <h2 className="text-base font-bold text-slate-950 dark:text-white mb-1">
                  Ownership of Content
                </h2>
                <p>
                  All news headlines, summaries, photographs, and publication names referenced in Onyx News belong to their respective publishers and copyright holders. Onyx News displays feed metadata with attribution and links directly to the original publisher&apos;s webpage.
                </p>
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-950 dark:text-white mb-1">
                  How Publishers Can Request Removal
                </h2>
                <p>
                  If you are a publisher or authorized rights holder and want a specific feed, article link, summary, or thumbnail removed from Onyx News, please email us with:
                </p>
                <ul className="list-disc pl-5 mt-2 space-y-1">
                  <li>The exact article headline and URL (or RSS feed URL) to be removed.</li>
                  <li>Your name, publication/organization, and contact information.</li>
                  <li>Confirmation that you are the copyright owner or authorized to act on their behalf.</li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F17] border border-slate-200/80 dark:border-slate-800 space-y-2">
                <p className="font-semibold text-slate-950 dark:text-white">
                  Send Takedown Requests
                </p>
                {safeEmail ? (
                  <a
                    href={`mailto:${safeEmail}?subject=${encodeURIComponent('Onyx News Content Removal Request')}`}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    <span>{safeEmail}</span>
                  </a>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Set <code className="px-1 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800">CONTACT_EMAIL</code> in your server environment to publish your takedown contact address.
                  </p>
                )}
              </div>
            </section>
          </>
        )}

        {page === 'contact' && (
          <>
            <header className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#2563EB] dark:text-[#60A5FA]">
                {orgDisplay} · Get in Touch
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white tracking-tight">
                Contact Us
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Editorial attribution questions, technical problem reports, and publisher inquiries.
              </p>
            </header>

            <section className="space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F17] border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Publisher / Organisation
                  </p>
                  <p className="text-base font-bold text-slate-950 dark:text-white">
                    {orgDisplay}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Nairobi, Kenya
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F17] border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Email
                  </p>
                  {safeEmail ? (
                    <a
                      href={`mailto:${safeEmail}`}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline break-all"
                    >
                      <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{safeEmail}</span>
                    </a>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Set <code className="px-1 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800">CONTACT_EMAIL</code> in your server environment.
                    </p>
                  )}
                </div>
              </div>

              <p>
                You can also report an issue with a specific story directly from any article page using the <strong>Report a problem</strong> button, which pre-fills the article headline and link.
              </p>
            </section>
          </>
        )}
      </article>
    </div>
  );
}
