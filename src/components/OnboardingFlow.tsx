import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  Bookmark,
  Calendar,
  ChevronLeft,
  ExternalLink,
  Globe,
  Newspaper,
  Search,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { OnyxLogo } from './OnyxLogo';

interface OnboardingFlowProps {
  currentStep: number;
  onSelectStep: (step: number) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
  onComplete: () => void;
}

const TOTAL_STEPS = 4;

interface SlideContent {
  eyebrow: string;
  title: string;
  description: string;
  note?: string;
}

const SLIDES: SlideContent[] = [
  {
    eyebrow: 'Trusted Wires',
    title: 'Headlines from trusted sources',
    description:
      'News from publishers like BBC, The Guardian, Al Jazeera and Capital FM, brought together in one feed. Every story links to the original publisher.',
  },
  {
    eyebrow: 'Tailored Coverage',
    title: 'Your region, your edition',
    description:
      'Choose your region or country, and browse topic desks like World, Tech, Sport and Culture.',
  },
  {
    eyebrow: 'Built for Catch-Up',
    title: 'Search, save and catch up',
    description:
      'Search stories, save them to read later, and see the Past Week archive.',
  },
  {
    eyebrow: 'Stay Updated',
    title: 'Breaking alerts and live scores',
    description:
      'Optional breaking-news alerts and a sports scoreboard.',
    note: 'Location is optional. You can use it to pick your edition, and you will be asked first.',
  },
];

function SlideIllustration({ step }: { step: number }) {
  if (step === 0) {
    return (
      <div
        aria-hidden="true"
        className="w-full rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
            <Newspaper className="w-4 h-4" />
            <span>Global &amp; Regional Feed</span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {['BBC News', 'The Guardian', 'Al Jazeera', 'Capital FM'].map((name) => (
            <div
              key={name}
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between gap-1.5"
            >
              <span className="truncate">{name}</span>
              <ExternalLink className="w-3 h-3 shrink-0 text-[#2563EB] dark:text-[#60A5FA]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (step === 1) {
    return (
      <div
        aria-hidden="true"
        className="w-full rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
          <Globe className="w-4 h-4" />
          <span>Regions &amp; Topic Desks</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['East Africa', 'International', 'Europe', 'Americas'].map((region, idx) => (
            <span
              key={region}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                idx === 0
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
              }`}
            >
              {region}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-800">
          {['World', 'Tech', 'Sport', 'Culture'].map((desk) => (
            <span
              key={desk}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800"
            >
              {desk}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div
        aria-hidden="true"
        className="w-full rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-4 sm:p-5 space-y-2.5"
      >
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          <Search className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
          <span>Search headlines, sources, or desks…</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="px-3 py-2.5 rounded-xl bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Saved Stories
            </span>
          </div>
          <div className="px-3 py-2.5 rounded-xl bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Past Week
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="w-full rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-4 sm:p-5 space-y-2.5"
    >
      <div className="grid grid-cols-2 gap-2">
        <div className="px-3 py-2.5 rounded-xl bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
          <BellRing className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Breaking Alerts
          </span>
        </div>
        <div className="px-3 py-2.5 rounded-xl bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Live Scoreboard
          </span>
        </div>
      </div>
      <div className="px-3 py-2 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/60 flex items-center gap-2 text-[11px] font-medium text-slate-700 dark:text-slate-200">
        <ShieldCheck className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
        <span>Permissions are always optional and asked first</span>
      </div>
    </div>
  );
}

export function OnboardingFlow({
  currentStep,
  onSelectStep,
  onNext,
  onBack,
  onSkip,
  onComplete,
}: OnboardingFlowProps) {
  const safeStep = Math.max(0, Math.min(TOTAL_STEPS - 1, currentStep));
  const slide = SLIDES[safeStep];
  const isLast = safeStep === TOTAL_STEPS - 1;

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (!isLast) onNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (safeStep > 0) onBack();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLast, onBack, onNext, onSkip, safeStep]);

  useEffect(() => {
    setDragOffsetX(0);
  }, [safeStep]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) {
      setDragOffsetX(Math.max(-48, Math.min(48, dx * 0.35)));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    setDragOffsetX(0);
    if (!start) return;

    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0 && !isLast) {
        onNext();
      } else if (dx > 0 && safeStep > 0) {
        onBack();
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6 bg-[#F8FAFC] dark:bg-[#0B0F17] text-[#0F172A] dark:text-[#F8FAFC] overflow-y-auto"
    >
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={
          dragOffsetX !== 0
            ? { transform: `translateX(${dragOffsetX}px)` }
            : undefined
        }
        className="w-full max-w-md my-auto bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden transition-transform duration-150 ease-out"
      >
        {/* Top Bar */}
        <div className="px-5 pt-4 pb-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <OnyxLogo size="sm" className="!w-8 !h-8 !rounded-lg" />
            <span className="font-serif text-base font-bold tracking-tight text-slate-950 dark:text-white truncate">
              Onyx News
            </span>
          </div>

          <button
            type="button"
            onClick={onSkip}
            className="px-3 py-1.5 text-xs font-semibold rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#60A5FA]"
          >
            Skip
          </button>
        </div>

        {/* Slide Content */}
        <div className="px-5 sm:px-6 pt-3 pb-5 space-y-4">
          <SlideIllustration step={safeStep} />

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#2563EB] dark:text-[#60A5FA]">
              {slide.eyebrow}
            </p>
            <h2
              id="onboarding-title"
              className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-white leading-snug"
            >
              {slide.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {slide.description}
            </p>
            {slide.note && (
              <p className="pt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {slide.note}
              </p>
            )}
          </div>
        </div>

        {/* Progress Dots & Actions */}
        <div className="px-5 sm:px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {safeStep > 0 && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Previous onboarding screen"
                className="p-2 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            )}

            <div
              role="tablist"
              aria-label="Onboarding steps"
              className="flex items-center gap-1.5"
            >
              {SLIDES.map((s, idx) => {
                const isActive = idx === safeStep;
                return (
                  <button
                    key={s.title}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Step ${idx + 1} of ${TOTAL_STEPS}: ${s.title}`}
                    onClick={() => onSelectStep(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                      isActive
                        ? 'w-6 bg-[#2563EB] dark:bg-[#3B82F6]'
                        : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-600'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={isLast ? onComplete : onNext}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-offset-[#0B0F17]"
          >
            <span>{isLast ? 'Get started' : 'Next'}</span>
            {!isLast && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
  );
}
