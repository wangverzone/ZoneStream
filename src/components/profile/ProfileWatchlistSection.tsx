import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Film,
  Heart,
  History,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { MediaCard, resolveFallbackPosterUrl } from '../MediaCard';
import { HISTORY_UPDATED_EVENT, useAuth } from '../../context/AuthContext';
import { isAdPassActive } from '../../utils/adPass';
import {
  LIBRARY_STATUS_UPDATED_EVENT,
  getWatchlistStatusMap,
  setWatchlistItemStatus,
  type WatchlistStatus,
} from '../../utils/libraryCollections';
import type { UserProfile } from '../../types';

interface ProfileWatchlistSectionProps {
  user: UserProfile;
  isPremium: boolean;
  isFounder: boolean;
  cardClass: string;
  onOpenCheckout: () => void;
  /** Render both tabs together, only Watchlist statuses, or only Watch History */
  mode?: 'all' | 'watchlist' | 'history';
}

type CategoryTab = 'watching' | 'completed' | 'planned' | 'favorite' | 'history';

function HistoryPosterThumb({
  poster,
  title,
  id,
  type,
}: {
  poster?: string;
  title: string;
  id: string;
  type: string;
}) {
  const [stage, setStage] = useState(0);
  const src = resolveFallbackPosterUrl(poster, stage, title, id, type);
  if (!src) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#1C1F2B] to-[#0E1017] flex items-center justify-center">
        <Film className="w-5 h-5 text-[#2E90FA]" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={title}
      referrerPolicy="no-referrer"
      onError={() => {
        if (stage < 2) setStage((s) => s + 1);
        else setStage(3);
      }}
      className="w-full h-full object-cover"
    />
  );
}

export function ProfileWatchlistSection({
  user,
  isPremium,
  isFounder,
  cardClass,
  onOpenCheckout,
  mode = 'all',
}: ProfileWatchlistSectionProps) {
  const {
    getLocalBookmarks,
    getLocalHistory,
    toggleBookmark,
    removeLocalHistoryItem,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<CategoryTab>(
    mode === 'history' ? 'history' : 'watching'
  );
  const [statusMap, setStatusMap] = useState<Record<string, WatchlistStatus>>(() =>
    getWatchlistStatusMap()
  );
  const [historyRevision, setHistoryRevision] = useState(0);

  useEffect(() => {
    if (mode === 'history') setActiveTab('history');
    else if (mode === 'watchlist' && activeTab === 'history') setActiveTab('watching');
  }, [mode, activeTab]);

  useEffect(() => {
    const syncStatus = () => setStatusMap(getWatchlistStatusMap());
    const syncHistory = () => setHistoryRevision((r) => r + 1);
    window.addEventListener(LIBRARY_STATUS_UPDATED_EVENT, syncStatus);
    window.addEventListener(HISTORY_UPDATED_EVENT, syncHistory);
    return () => {
      window.removeEventListener(LIBRARY_STATUS_UPDATED_EVENT, syncStatus);
      window.removeEventListener(HISTORY_UPDATED_EVENT, syncHistory);
    };
  }, []);

  const bookmarks = getLocalBookmarks();
  const history = useMemo(() => getLocalHistory(), [getLocalHistory, historyRevision]);

  const grouped = useMemo(() => {
    const watching: typeof bookmarks = [];
    const completed: typeof bookmarks = [];
    const planned: typeof bookmarks = [];
    const favorite: typeof bookmarks = [];
    for (const item of bookmarks) {
      const status: WatchlistStatus = statusMap[`${item.type}:${item.id}`] || 'watching';
      if (status === 'completed') completed.push(item);
      else if (status === 'planned') planned.push(item);
      else if (status === 'favorite') favorite.push(item);
      else watching.push(item);
    }
    return { watching, completed, planned, favorite };
  }, [bookmarks, statusMap]);

  const totalEpisodesWatched = Math.max(
    history.length,
    Number(user.totalEpisodesWatched) || 0
  );
  const totalWatchHours = useMemo(() => {
    const mins = Number(user.totalWatchMinutes) || totalEpisodesWatched * 22;
    if (mins < 60) return `${mins} mnt`;
    return `${(mins / 60).toFixed(1)} jam`;
  }, [user.totalWatchMinutes, totalEpisodesWatched]);

  const coins = Math.max(0, Math.floor(Number(user.coins ?? 0)));

  const watchlistTabs: Array<{
    id: CategoryTab;
    label: string;
    count: number;
    icon: typeof Play;
  }> = [
    { id: 'watching', label: 'Sedang Ditonton', count: grouped.watching.length, icon: Play },
    { id: 'completed', label: 'Selesai', count: grouped.completed.length, icon: CheckCircle2 },
    { id: 'planned', label: 'Rencana Tonton', count: grouped.planned.length, icon: Bookmark },
    { id: 'favorite', label: 'Favorit', count: grouped.favorite.length, icon: Heart },
  ];

  const tabs =
    mode === 'watchlist'
      ? watchlistTabs
      : mode === 'history'
      ? [{ id: 'history' as CategoryTab, label: 'Riwayat Tontonan', count: history.length, icon: History }]
      : [
          ...watchlistTabs,
          { id: 'history' as CategoryTab, label: 'Riwayat Tontonan', count: history.length, icon: History },
        ];

  const effectiveTab: CategoryTab = mode === 'history' ? 'history' : activeTab;

  const activeList =
    effectiveTab === 'watching'
      ? grouped.watching
      : effectiveTab === 'completed'
      ? grouped.completed
      : effectiveTab === 'favorite'
      ? grouped.favorite
      : grouped.planned;

  return (
    <div className="space-y-4">
      {/* Compact VIP Status & Coin Balance Strip */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${cardClass}`}
      >
        <div className="grid grid-cols-3 gap-4 flex-1 min-w-0">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-[#9CA3AF]">
              Total Episode
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
              {totalEpisodesWatched.toLocaleString('id-ID')}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-[#9CA3AF]">
              Total Judul
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
              {bookmarks.length.toLocaleString('id-ID')}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-[#9CA3AF]">
              Waktu Nonton
            </p>
            <p className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
              {totalWatchHours}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 sm:border-l border-slate-200 dark:border-white/10 sm:pl-5 shrink-0">
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-amber-600 dark:text-amber-400">
              <Crown className="w-4 h-4" />
              <span>{isFounder ? 'VIP Founder' : isPremium ? 'VIP Aktif' : 'Non-VIP'}</span>
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-white/20">·</span>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-extrabold text-slate-900 dark:text-white">
              <Coins className="w-4 h-4 text-amber-500" />
              <span>{coins.toLocaleString('id-ID')} Koin</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenCheckout}
            className="min-h-[40px] px-4 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Top Up</span>
          </button>
        </div>
      </div>

      {/* Category Tabs & Content */}
      <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-white/[0.07]">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = effectiveTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E84A18] text-white shadow-sm'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.05] dark:hover:bg-white/[0.09] text-slate-700 dark:text-gray-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  <span className="font-mono tabular-nums opacity-80">({tab.count})</span>
                </button>
              );
            })}
          </div>

          <Link
            to={effectiveTab === 'history' ? '/library?tab=history' : '/library'}
            className="text-xs font-bold text-[#E84A18] hover:underline whitespace-nowrap shrink-0"
          >
            Kelola Semua →
          </Link>
        </div>

        {/* Tab Content */}
        {effectiveTab === 'history' ? (
          history.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Clock className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-700 dark:text-gray-200">
                Belum ada riwayat tontonan
              </p>
              <p className="text-xs text-slate-500 dark:text-gray-400">
                Episode yang kamu tonton akan tercatat otomatis di sini.
              </p>
              <Link
                to="/catalog"
                className="inline-flex min-h-[40px] items-center px-4 rounded-xl bg-[#E84A18] text-white text-xs font-bold mt-2"
              >
                Jelajahi Katalog
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {history.slice(0, 18).map((h) => {
                const watchPath = `/watch/${h.type}/${encodeURIComponent(h.episodeId)}`;
                const linkState = {
                  backTo: '/profile?tab=history',
                  adUnlocked: isPremium || isAdPassActive(),
                  poster: h.poster,
                  seriesTitle: h.title,
                };
                const progressPct = Math.min(100, Math.max(5, Math.round(h.progress || 0)));
                return (
                  <div
                    key={`${h.type}:${h.id}:${h.episodeId}`}
                    className="flex flex-col gap-3 p-3 rounded-2xl bg-slate-50 hover:bg-slate-100/90 dark:bg-white/[0.04] dark:hover:bg-white/[0.07] border border-slate-200/70 dark:border-white/[0.07] transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <Link
                        to={watchPath}
                        state={linkState}
                        className="relative w-28 aspect-video rounded-xl overflow-hidden bg-slate-800 shrink-0"
                      >
                        <HistoryPosterThumb
                          poster={h.poster}
                          title={h.title}
                          id={h.id}
                          type={h.type}
                        />
                        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
                          <div
                            className="h-full bg-[#E84A18]"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </Link>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[11px] font-bold text-[#E84A18]">
                            {h.type === 'movie'
                              ? 'Film Full HD'
                              : `Episode ${h.episodeNumber || '1'}`}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeLocalHistoryItem(h.id, h.type)}
                            aria-label={`Hapus riwayat ${h.title}`}
                            className="min-h-[28px] min-w-[28px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white line-clamp-1">
                          {h.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-gray-400 font-mono tabular-nums">
                          Progres {progressPct}%
                        </p>
                      </div>
                    </div>

                    <Link
                      to={watchPath}
                      state={linkState}
                      className="min-h-[40px] w-full px-3.5 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Lanjut Nonton</span>
                    </Link>
                  </div>
                );
              })}
            </div>
          )
        ) : activeList.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            {effectiveTab === 'favorite' ? (
              <Heart className="w-8 h-8 text-slate-400 mx-auto" />
            ) : (
              <Bookmark className="w-8 h-8 text-slate-400 mx-auto" />
            )}
            <p className="text-sm font-bold text-slate-700 dark:text-gray-200">
              Belum ada judul di kategori ini
            </p>
            <p className="text-xs text-slate-500 dark:text-gray-400">
              Tambahkan anime atau donghua dari halaman Beranda atau Info, lalu atur statusnya menjadi Sedang Ditonton, Selesai, Rencana Tonton, atau Favorit.
            </p>
            <Link
              to="/catalog"
              className="inline-flex min-h-[40px] items-center px-4 rounded-xl bg-[#E84A18] text-white text-xs font-bold mt-2"
            >
              Cari Judul
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {activeList.map((b) => {
              const currentStatus: WatchlistStatus =
                statusMap[`${b.type}:${b.id}`] || 'watching';
              return (
                <div key={`${b.type}:${b.id}`} className="flex flex-col gap-1.5 relative group">
                  <MediaCard
                    item={{
                      id: b.id,
                      type: b.type,
                      title: b.title,
                      poster: b.poster,
                      rating: b.rating,
                      status: b.status,
                      episodeLabel:
                        b.type === 'donghua'
                          ? 'Donghua'
                          : b.type === 'movie'
                          ? 'Film'
                          : 'Anime',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void toggleBookmark({
                        id: b.id,
                        type: b.type,
                        title: b.title,
                        poster: b.poster,
                        rating: b.rating,
                        status: b.status,
                      })
                    }
                    aria-label={`Hapus ${b.title} dari daftar`}
                    className="absolute top-1.5 right-1.5 z-20 w-7 h-7 rounded-lg bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <select
                    aria-label={`Ubah status ${b.title}`}
                    value={currentStatus}
                    onChange={(e) => {
                      const next = e.target.value as WatchlistStatus;
                      setStatusMap(setWatchlistItemStatus(b.type, b.id, next));
                    }}
                    className="h-8 w-full px-2 rounded-lg bg-slate-50 dark:bg-[#14161D] border border-slate-200 dark:border-white/10 text-[11px] font-semibold text-slate-700 dark:text-gray-200 focus:outline-none focus:border-[#E84A18]"
                  >
                    <option value="watching">Sedang Ditonton</option>
                    <option value="completed">Selesai</option>
                    <option value="planned">Rencana Tonton</option>
                    <option value="favorite">Favorit</option>
                  </select>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
