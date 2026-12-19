import { Award, Bookmark, Clock, Crown, Flame, Film, Sparkles, Tv } from 'lucide-react';
import type { WatchHistoryItem } from '../types';

interface ProfileAchievementsCardProps {
  cardClass: string;
  history: WatchHistoryItem[];
  bookmarksCount: number;
  totalEpisodesWatched: number;
  totalWatchMinutes?: number;
  watchStreak: number;
  isPremium: boolean;
  isFounder: boolean;
  level: number;
}

interface MilestoneItem {
  id: string;
  title: string;
  subtitle: string;
  progress: number;
  target: number;
  unlocked: boolean;
}

export function ProfileAchievementsCard({
  cardClass,
  history,
  bookmarksCount,
  totalEpisodesWatched,
  totalWatchMinutes,
  watchStreak,
  isPremium,
  isFounder,
  level,
}: ProfileAchievementsCardProps) {
  const effectiveMinutes = Math.max(
    Number(totalWatchMinutes) || 0,
    Math.max(totalEpisodesWatched, history.length) * 24
  );
  const watchHours = (effectiveMinutes / 60).toFixed(1);

  const typeCounts = history.reduce(
    (acc, item) => {
      if (item.type === 'donghua') acc.donghua += 1;
      else if (item.type === 'movie') acc.movie += 1;
      else acc.anime += 1;
      return acc;
    },
    { donghua: 0, anime: 0, movie: 0 }
  );
  const totalHist = Math.max(1, typeCounts.donghua + typeCounts.anime + typeCounts.movie);
  const donghuaPct = Math.round((typeCounts.donghua / totalHist) * 100);
  const animePct = Math.round((typeCounts.anime / totalHist) * 100);
  const moviePct = Math.max(0, 100 - donghuaPct - animePct);

  const milestones: MilestoneItem[] = [
    {
      id: 'starter',
      title: 'Penonton Perdana',
      subtitle: 'Tonton minimal 1 episode',
      progress: Math.min(1, totalEpisodesWatched),
      target: 1,
      unlocked: totalEpisodesWatched >= 1,
    },
    {
      id: 'marathon',
      title: 'Maratoner',
      subtitle: 'Tonton 10 episode',
      progress: Math.min(10, totalEpisodesWatched),
      target: 10,
      unlocked: totalEpisodesWatched >= 10,
    },
    {
      id: 'collector',
      title: 'Kolektor Watchlist',
      subtitle: 'Simpan 5 judul favorit',
      progress: Math.min(5, bookmarksCount),
      target: 5,
      unlocked: bookmarksCount >= 5,
    },
    {
      id: 'streak',
      title: 'Pejuang Streak',
      subtitle: 'Capai 3 hari watch streak',
      progress: Math.min(3, watchStreak),
      target: 3,
      unlocked: watchStreak >= 3,
    },
    {
      id: 'level10',
      title: 'Kultivator Naik Tingkat',
      subtitle: 'Capai Level 10',
      progress: Math.min(10, level),
      target: 10,
      unlocked: level >= 10 || isFounder,
    },
    {
      id: 'vip',
      title: 'Anggota Istimewa',
      subtitle: 'Aktifkan VIP atau Founder',
      progress: isPremium || isFounder ? 1 : 0,
      target: 1,
      unlocked: isPremium || isFounder,
    },
  ];

  const unlockedCount = milestones.filter((m) => m.unlocked).length;

  return (
    <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${cardClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-[#E84A18]" />
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Statistik Nonton &amp; Pencapaian
          </h3>
        </div>
        <span className="text-xs font-bold text-slate-500 dark:text-gray-400 font-mono-tabular">
          {unlockedCount}/{milestones.length} Terbuka
        </span>
      </div>

      {/* Watch Stats Summary Row */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-gray-400">
            <Clock className="w-3.5 h-3.5 text-[#E84A18]" />
            <span>Total Jam</span>
          </div>
          <p className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white font-mono-tabular mt-1">
            {watchHours}j
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-gray-400">
            <Tv className="w-3.5 h-3.5 text-sky-400" />
            <span>Episode</span>
          </div>
          <p className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white font-mono-tabular mt-1">
            {totalEpisodesWatched}
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-gray-400">
            <Bookmark className="w-3.5 h-3.5 text-emerald-400" />
            <span>Koleksi</span>
          </div>
          <p className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white font-mono-tabular mt-1">
            {bookmarksCount}
          </p>
        </div>
      </div>

      {/* Category Distribution Bar */}
      {history.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-gray-400">
            <span className="inline-flex items-center gap-1">
              <Film className="w-3.5 h-3.5 text-[#E84A18]" />
              Distribusi Riwayat Tontonan
            </span>
            <span className="font-mono-tabular">
              Donghua {donghuaPct}% · Anime {animePct}% · Film {moviePct}%
            </span>
          </div>
          <div className="h-2 rounded-full overflow-hidden flex bg-slate-200 dark:bg-white/10">
            {donghuaPct > 0 && (
              <div className="bg-emerald-500 h-full" style={{ width: `${donghuaPct}%` }} />
            )}
            {animePct > 0 && (
              <div className="bg-[#2E90FA] h-full" style={{ width: `${animePct}%` }} />
            )}
            {moviePct > 0 && (
              <div className="bg-amber-400 h-full" style={{ width: `${moviePct}%` }} />
            )}
          </div>
        </div>
      )}

      {/* Achievement Milestones Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {milestones.map((m) => {
          const pct = Math.round((m.progress / m.target) * 100);
          return (
            <div
              key={m.id}
              className={`rounded-xl border p-3 transition-colors ${
                m.unlocked
                  ? 'bg-[#E84A18]/8 border-[#E84A18]/35'
                  : 'bg-slate-50/70 dark:bg-white/[0.02] border-slate-200/80 dark:border-white/[0.06]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                  {m.title}
                </p>
                {m.unlocked ? (
                  m.id === 'vip' ? (
                    <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  ) : m.id === 'streak' ? (
                    <Flame className="w-3.5 h-3.5 text-[#E84A18] shrink-0" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )
                ) : (
                  <span className="text-[10px] font-bold text-slate-400 font-mono-tabular shrink-0">
                    {m.progress}/{m.target}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-gray-400 mt-0.5 truncate">
                {m.subtitle}
              </p>
              <div className="mt-2 h-1 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    m.unlocked ? 'bg-[#E84A18]' : 'bg-slate-400 dark:bg-white/30'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
