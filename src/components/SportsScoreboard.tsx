import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type {
  SportsLeagueId,
  SportsMatch,
  SportsStandingRow,
} from '../types/news';

const LEAGUES: { id: SportsLeagueId; label: string }[] = [
  { id: 'PL', label: 'Premier League' },
  { id: 'CL', label: 'Champions League' },
  { id: 'PD', label: 'La Liga' },
  { id: 'NBA', label: 'NBA' },
];

function formatMatchKickoff(match: SportsMatch): string {
  if (match.kickoffIso) {
    const dt = new Date(match.kickoffIso);
    if (Number.isFinite(dt.getTime())) {
      const datePart = dt.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      const timePart = dt.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      });
      return `${datePart} · ${timePart}`;
    }
  }
  return match.kickoffLabel;
}

export function SportsScoreboard() {
  const [league, setLeague] = useState<SportsLeagueId>('PL');
  const [matches, setMatches] = useState<SportsMatch[]>([]);
  const [standings, setStandings] = useState<SportsStandingRow[]>([]);
  const [providerLabel, setProviderLabel] = useState<string>('');
  const [viewMode, setViewMode] = useState<'matches' | 'standings'>('matches');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchScoreboard = async (targetLeague: SportsLeagueId, refresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ league: targetLeague });
      if (refresh) params.set('refresh', '1');
      const res = await fetch(`/api/sports/scoreboard?${params.toString()}`);
      if (!res.ok) {
        throw new Error(`Scoreboard unavailable (${res.status})`);
      }
      const data = (await res.json()) as {
        matches?: SportsMatch[];
        standings?: SportsStandingRow[];
        provider?: string;
      };
      setMatches(data.matches ?? []);
      setStandings(data.standings ?? []);
      setProviderLabel(data.provider ?? '');
      if ((data.standings?.length ?? 0) === 0 && viewMode === 'standings') {
        setViewMode('matches');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load scoreboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchScoreboard(league, false);
  }, [league]);

  return (
    <section
      aria-label="Live sports scores and standings"
      className="mb-8 p-5 sm:p-6 bg-white dark:bg-[#131924] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80 mb-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-[#2563EB] dark:text-[#60A5FA] font-semibold">
            Scoreboard &amp; Fixtures
          </p>
          <h2 className="text-xl font-bold text-slate-950 dark:text-white">
            Match Wire{providerLabel ? ` · ${providerLabel}` : ''}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Select league"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar"
          >
            {LEAGUES.map((item) => {
              const isSelected = league === item.id;
              return (
                <button
                  key={item.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => setLeague(item.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-[#0B0F17] hover:bg-slate-200/80 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {standings.length > 0 && (
            <div
              role="group"
              aria-label="Scoreboard view"
              className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-[#0B0F17] border border-slate-200/80 dark:border-slate-800 rounded-full"
            >
              <button
                type="button"
                onClick={() => setViewMode('matches')}
                aria-pressed={viewMode === 'matches'}
                className={`px-3 py-1 text-xs font-semibold rounded-full cursor-pointer ${
                  viewMode === 'matches'
                    ? 'bg-[#2563EB] text-white dark:bg-[#3B82F6]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Matches
              </button>
              <button
                type="button"
                onClick={() => setViewMode('standings')}
                aria-pressed={viewMode === 'standings'}
                className={`px-3 py-1 text-xs font-semibold rounded-full cursor-pointer ${
                  viewMode === 'standings'
                    ? 'bg-[#2563EB] text-white dark:bg-[#3B82F6]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Table
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => void fetchScoreboard(league, true)}
            disabled={loading}
            aria-label="Refresh scoreboard"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] rounded-full text-slate-700 dark:text-slate-200 hover:border-slate-300 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {loading && matches.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
          Loading latest {LEAGUES.find((l) => l.id === league)?.label} fixtures…
        </p>
      ) : error ? (
        <p className="text-xs text-slate-600 dark:text-slate-400 py-4">{error}</p>
      ) : viewMode === 'standings' && standings.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-3 font-semibold">#</th>
                <th className="py-2 pr-4 font-semibold">Club</th>
                <th className="py-2 px-3 font-semibold text-right">Played</th>
                <th className="py-2 px-3 font-semibold text-right">GD</th>
                <th className="py-2 pl-3 font-semibold text-right">Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {standings.slice(0, 10).map((row) => (
                <tr key={row.team} className="text-slate-800 dark:text-slate-200">
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-500">{row.position}</td>
                  <td className="py-2.5 pr-4 font-semibold">{row.team}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right">{row.played}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right">
                    {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                  </td>
                  <td className="py-2.5 pl-3 font-mono tabular-nums font-bold text-right">{row.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : matches.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
          No scheduled matches returned for this competition today.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {matches.slice(0, 8).map((match) => (
            <div
              key={match.id}
              className="p-3.5 bg-slate-50 dark:bg-[#0B0F17] border border-slate-200/70 dark:border-slate-800/80 rounded-xl flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="truncate tabular-nums">{formatMatchKickoff(match)}</span>
                <span
                  className={`font-semibold shrink-0 ${
                    match.state === 'in'
                      ? 'text-[#2563EB] dark:text-[#60A5FA]'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {match.statusLabel}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {match.homeTeam}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-slate-950 dark:text-white shrink-0">
                    {match.state === 'pre' ? '–' : match.homeScore}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {match.awayTeam}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-slate-950 dark:text-white shrink-0">
                    {match.state === 'pre' ? '–' : match.awayScore}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
