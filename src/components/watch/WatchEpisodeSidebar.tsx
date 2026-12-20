import { useMemo, useState } from 'react';
import { ArrowUpDown, Check, Crown, Search, X } from 'lucide-react';
import type { EpisodeItem } from '../../types';

interface WatchEpisodeSidebarProps {
  episodes: EpisodeItem[];
  currentEpisodeId: string;
  watchedSet: Set<string>;
  onSelectEpisode: (episodeId: string) => void;
  showVipBadge?: boolean;
}

export function WatchEpisodeSidebar({
  episodes,
  currentEpisodeId,
  watchedSet,
  onSelectEpisode,
  showVipBadge = false,
}: WatchEpisodeSidebarProps) {
  const [query, setQuery] = useState('');
  const [sortAsc, setSortAsc] = useState(false);

  const filtered = useMemo(() => {
    const ordered = sortAsc ? [...episodes].reverse() : episodes;
    const q = query.trim().toLowerCase();
    if (!q) return ordered;
    return ordered.filter(
      (ep) =>
        ep.title.toLowerCase().includes(q) ||
        String(ep.episodeNumber || '').toLowerCase().includes(q)
    );
  }, [episodes, query, sortAsc]);

  const latestEpId = episodes[0]?.episodeId;

  if (episodes.length === 0) return null;

  return (
    <div className="rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/5 p-3.5 sm:p-4 shadow-sm dark:shadow-none">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
            Daftar Episode ({episodes.length})
          </h2>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
            {episodes.filter((ep) => watchedSet.has(ep.episodeId)).length} ditonton
          </span>
          {episodes.length > 1 && (
            <button
              type="button"
              onClick={() => setSortAsc((prev) => !prev)}
              title={sortAsc ? 'Urutan: Ep 1 ke Terbaru' : 'Urutan: Terbaru ke Ep 1'}
              aria-label="Ubah urutan episode"
              className="h-7 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-700 dark:text-gray-200 text-[10px] font-bold inline-flex items-center gap-1 transition-colors"
            >
              <ArrowUpDown className="w-3 h-3 text-[#E84A18]" />
              <span>{sortAsc ? '1→N' : 'N→1'}</span>
            </button>
          )}
        </div>
      </div>

      {episodes.length > 6 && (
        <div className="relative mb-2.5">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nomor / judul episode..."
            className="w-full h-9 pl-8 pr-7 rounded-xl bg-slate-100 dark:bg-[#1B1E26] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#E84A18]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Hapus pencarian episode"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">Episode tidak ditemukan.</p>
        ) : (
          filtered.map((ep, idx) => {
            const current = ep.episodeId === currentEpisodeId;
            const watched = watchedSet.has(ep.episodeId);
            const isVipEp = showVipBadge && ep.episodeId === latestEpId;
            return (
              <button
                key={`${ep.episodeId}-${idx}`}
                type="button"
                onClick={() => onSelectEpisode(ep.episodeId)}
                className={`w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                  current
                    ? 'bg-[#E84A18] text-white'
                    : watched
                      ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-[#1B1E26] dark:hover:bg-[#242834] dark:text-gray-300'
                }`}
              >
                <span className="truncate flex items-center gap-1.5 min-w-0">
                  {watched && !current && <Check className="w-3.5 h-3.5 shrink-0" />}
                  {isVipEp && (
                    <span
                      className={`inline-flex items-center gap-0.5 text-[10px] font-extrabold shrink-0 ${
                        current ? 'text-amber-200' : 'text-amber-500 dark:text-amber-400'
                      }`}
                    >
                      <Crown className="w-3 h-3" />
                      VIP
                    </span>
                  )}
                  <span className="truncate">{ep.title}</span>
                </span>
                <span className="ml-2 shrink-0 font-mono-tabular">
                  Ep {ep.episodeNumber}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
