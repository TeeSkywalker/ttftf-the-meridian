import type { NewsSourceOption, SourceId } from '../types/news';

interface NewsChannelStripProps {
  sources: NewsSourceOption[];
  activeSource: SourceId;
  onSelectSource: (source: SourceId) => void;
}

function getSourceInitials(id: SourceId, name: string): string {
  switch (id) {
    case 'all':
      return 'ALL';
    case 'bbc':
      return 'BBC';
    case 'guardian':
      return 'TG';
    case 'npr':
      return 'NPR';
    case 'cnbc':
      return 'CNBC';
    case 'espn':
      return 'ESPN';
    case 'skysports':
      return 'SKY';
    case 'aljazeera':
      return 'AJ';
    case 'arstechnica':
      return 'ARS';
    case 'dw':
      return 'DW';
    case 'cna':
      return 'CNA';
    case 'allafrica':
      return 'AA';
    case 'capitalfm':
      return 'CFM';
    case 'africanews':
      return 'AN';
    case 'spaceflight':
      return 'SFN';
    case 'huggingface':
      return 'HF';
    case 'hackernews':
      return 'HN';
    case 'googleai':
      return 'GAI';
    case 'openai':
      return 'OAI';
    case 'mitai':
      return 'MIT';
    default:
      return name
        .split(/\s+/)
        .map((part) => part[0])
        .join('')
        .slice(0, 3)
        .toUpperCase();
  }
}

export function NewsChannelStrip({
  sources,
  activeSource,
  onSelectSource,
}: NewsChannelStripProps) {
  return (
    <div
      role="tablist"
      aria-label="Filter by connected news site"
      className="flex items-center gap-2 py-3 overflow-x-auto no-scrollbar border-b border-slate-100 dark:border-slate-800/70"
    >
      {sources.map((src) => {
        const isSelected = activeSource === src.id;
        const initials = getSourceInitials(src.id, src.name);

        return (
          <button
            key={src.id}
            role="tab"
            type="button"
            aria-selected={isSelected}
            aria-label={src.name}
            title={src.name}
            onClick={() => {
              if (isSelected && src.id !== 'all') {
                onSelectSource('all');
              } else {
                onSelectSource(src.id);
              }
            }}
            className={`inline-flex items-center gap-2 shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
              isSelected
                ? 'bg-[#2563EB] text-white border-[#2563EB] dark:bg-[#3B82F6] dark:border-[#3B82F6]'
                : 'bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-200 border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase ${
                isSelected
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {initials}
            </span>
            <span className="whitespace-nowrap">
              {src.id === 'all' ? 'All Sites' : src.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
