import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Clock,
  Download,
  Film,
  HardDrive,
  Play,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { MediaCard, resolveFallbackPosterUrl } from '../components/MediaCard';
import { HISTORY_UPDATED_EVENT, useAuth } from '../context/AuthContext';
import { isAdPassActive } from '../utils/adPass';
import {
  OFFLINE_LIBRARY_UPDATED_EVENT,
  clearAllOfflineEpisodes,
  estimateCacheStorageMb,
  getOfflineEpisodes,
  removeOfflineEpisode,
  type OfflineEpisodeEntry,
} from '../utils/offlineLibrary';
import {
  LIBRARY_STATUS_UPDATED_EVENT,
  WATCHLIST_STATUS_OPTIONS,
  getWatchlistStatusMap,
  setWatchlistItemStatus,
  type WatchlistStatus,
} from '../utils/libraryCollections';

function LibraryThumb({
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
      key={`${type}:${id}:${src}`}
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

export function LibraryPage() {
  const [searchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const initialTab =
    rawTab === 'history'
      ? 'history'
      : rawTab === 'bookmarks'
      ? 'bookmarks'
      : rawTab === 'offline'
      ? 'offline'
      : 'series';
  const [tab, setTab] = useState<'series' | 'bookmarks' | 'history' | 'offline'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | WatchlistStatus>('all');
  const [statusMap, setStatusMap] = useState<Record<string, WatchlistStatus>>(() =>
    getWatchlistStatusMap()
  );
  const [historyRevision, setHistoryRevision] = useState(0);
  const [typeFilter, setTypeFilter] = useState<'all' | 'donghua' | 'anime' | 'movie'>('all');
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);

  const {
    isPremium,
    getLocalBookmarks,
    getLocalHistory,
    getLocalEpisodeBookmarks,
    toggleBookmark,
    toggleEpisodeBookmark,
    removeLocalHistoryItem,
    clearLocalHistory,
  } = useAuth();
  const [offlineEpisodes, setOfflineEpisodes] = useState<OfflineEpisodeEntry[]>(() =>
    getOfflineEpisodes()
  );
  const [storageMb, setStorageMb] = useState<number | null>(null);

  useEffect(() => {
    const syncOffline = () => {
      setOfflineEpisodes(getOfflineEpisodes());
      void estimateCacheStorageMb().then(setStorageMb);
    };
    const syncStatus = () => setStatusMap(getWatchlistStatusMap());
    const syncHistory = () => setHistoryRevision((r) => r + 1);

    syncOffline();
    window.addEventListener(OFFLINE_LIBRARY_UPDATED_EVENT, syncOffline);
    window.addEventListener(LIBRARY_STATUS_UPDATED_EVENT, syncStatus);
    window.addEventListener(HISTORY_UPDATED_EVENT, syncHistory);
    return () => {
      window.removeEventListener(OFFLINE_LIBRARY_UPDATED_EVENT, syncOffline);
      window.removeEventListener(LIBRARY_STATUS_UPDATED_EVENT, syncStatus);
      window.removeEventListener(HISTORY_UPDATED_EVENT, syncHistory);
    };
  }, []);

  const bookmarks = getLocalBookmarks();
  const episodeBookmarks = getLocalEpisodeBookmarks();
  const history = useMemo(() => getLocalHistory(), [getLocalHistory, historyRevision]);

  const queryLower = searchQuery.trim().toLowerCase();

  const filteredBookmarks = useMemo(() => {
    return bookmarks.filter((b) => {
      const currentStatus: WatchlistStatus = statusMap[`${b.type}:${b.id}`] || 'watching';
      if (statusFilter !== 'all' && currentStatus !== statusFilter) return false;
      if (typeFilter !== 'all' && b.type !== typeFilter) return false;
      if (queryLower && !b.title.toLowerCase().includes(queryLower)) return false;
      return true;
    });
  }, [bookmarks, statusMap, statusFilter, typeFilter, queryLower]);

  const filteredEpisodeBookmarks = useMemo(() => {
    return episodeBookmarks.filter((eb) => {
      if (typeFilter !== 'all' && eb.type !== typeFilter) return false;
      if (
        queryLower &&
        !eb.title.toLowerCase().includes(queryLower) &&
        !eb.episodeTitle.toLowerCase().includes(queryLower)
      ) {
        return false;
      }
      return true;
    });
  }, [episodeBookmarks, typeFilter, queryLower]);

  const filteredHistory = useMemo(() => {
    return history.filter((h) => {
      if (typeFilter !== 'all' && h.type !== typeFilter) return false;
      if (
        queryLower &&
        !h.title.toLowerCase().includes(queryLower) &&
        !(h.episodeTitle || '').toLowerCase().includes(queryLower)
      ) {
        return false;
      }
      return true;
    });
  }, [history, typeFilter, queryLower]);

  const filteredOffline = useMemo(() => {
    return offlineEpisodes.filter((e) => {
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      if (queryLower && !e.seriesTitle.toLowerCase().includes(queryLower)) return false;
      return true;
    });
  }, [offlineEpisodes, typeFilter, queryLower]);

  const statusCounts = useMemo(() => {
    const counts = { all: bookmarks.length, watching: 0, planned: 0, completed: 0, favorite: 0 };
    for (const b of bookmarks) {
      const st: WatchlistStatus = statusMap[`${b.type}:${b.id}`] || 'watching';
      counts[st] += 1;
    }
    return counts;
  }, [bookmarks, statusMap]);

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8 pt-5 pb-10 space-y-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">Library Saya</h1>

          <div className="flex items-center gap-1 bg-white dark:bg-[#14161D] p-1 rounded-xl border border-slate-200 dark:border-white/5 shadow-sm dark:shadow-none overflow-x-auto no-scrollbar max-w-full">
            <button
              type="button"
              onClick={() => setTab('series')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                tab === 'series'
                  ? 'bg-[#E84A18] text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Watchlist ({bookmarks.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('bookmarks')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                tab === 'bookmarks'
                  ? 'bg-[#E84A18] text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5 fill-current" />
              <span>Bookmarks ({episodeBookmarks.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                tab === 'history'
                  ? 'bg-[#E84A18] text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>History ({history.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('offline')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                tab === 'offline'
                  ? 'bg-[#E84A18] text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Offline ({offlineEpisodes.length})</span>
            </button>
          </div>
        </div>

        {/* Search & Watchlist Status Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari di library..."
              className="h-10 w-full pl-8 pr-8 rounded-xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#E84A18]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'donghua', label: 'Donghua' },
                { id: 'anime', label: 'Anime' },
                { id: 'movie', label: 'Film' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTypeFilter(opt.id)}
                className={`min-h-[34px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 border transition-colors ${
                  typeFilter === opt.id
                    ? 'bg-[#2E90FA] border-[#2E90FA] text-white'
                    : 'bg-white dark:bg-[#14161D] border-slate-200 dark:border-white/10 text-slate-600 dark:text-gray-300'
                }`}
              >
                {opt.label}
              </button>
            ))}

            {tab === 'history' && history.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearHistory(true)}
                className="min-h-[34px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-600 dark:text-rose-300 inline-flex items-center gap-1 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Semua</span>
              </button>
            )}
          </div>

          {tab === 'series' && bookmarks.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {WATCHLIST_STATUS_OPTIONS.map((opt) => {
                const active = statusFilter === opt.id;
                const count = statusCounts[opt.id];
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStatusFilter(opt.id)}
                    className={`min-h-[34px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 border transition-colors ${
                      active
                        ? 'bg-[#E84A18]/15 border-[#E84A18] text-[#E84A18]'
                        : 'bg-white dark:bg-[#14161D] border-slate-200 dark:border-white/10 text-slate-600 dark:text-gray-300'
                    }`}
                  >
                    {opt.label} <span className="font-mono-tabular opacity-75">({count})</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {tab === 'series' ? (
          filteredBookmarks.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/5 p-8 text-center">
              <p className="text-sm text-slate-800 dark:text-gray-300 font-semibold mb-1">
                {bookmarks.length === 0
                  ? 'Watchlist masih kosong'
                  : 'Tidak ada judul cocok dengan filter ini'}
              </p>
              <p className="text-xs text-slate-500 dark:text-[#9CA3AF] mb-4">
                {bookmarks.length === 0
                  ? 'Simpan Anime atau Donghua favoritmu dari halaman Detail agar mudah ditemukan.'
                  : 'Ubah kata kunci pencarian atau pilih status lain.'}
              </p>
              <Link
                to="/catalog"
                className="inline-flex min-h-[42px] items-center px-4 py-2 rounded-xl bg-[#E84A18] text-white text-xs font-bold"
              >
                Jelajahi Katalog
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
              {filteredBookmarks.map((b) => {
                const currentStatus: WatchlistStatus =
                  statusMap[`${b.type}:${b.id}`] || 'watching';
                return (
                  <div key={`${b.type}-${b.id}`} className="relative flex flex-col gap-1.5 group">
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

                    {/* Remove from Watchlist */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        void toggleBookmark({
                          id: b.id,
                          type: b.type,
                          title: b.title,
                          poster: b.poster,
                          rating: b.rating,
                          status: b.status,
                        });
                      }}
                      aria-label={`Hapus ${b.title} dari watchlist`}
                      title="Hapus dari Watchlist"
                      className="absolute top-1.5 right-1.5 z-20 w-8 h-8 rounded-lg bg-black/65 hover:bg-rose-600 border border-white/15 text-white flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Status Selector */}
                    <select
                      aria-label={`Status tontonan ${b.title}`}
                      value={currentStatus}
                      onChange={(e) => {
                        const next = e.target.value as WatchlistStatus;
                        setStatusMap(setWatchlistItemStatus(b.type, b.id, next));
                      }}
                      className="h-8 w-full px-2 rounded-lg bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 text-[11px] font-semibold text-slate-700 dark:text-gray-200 focus:outline-none focus:border-[#E84A18]"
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
          )
        ) : tab === 'bookmarks' ? (
          filteredEpisodeBookmarks.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/5 p-8 text-center">
              <p className="text-sm text-slate-800 dark:text-gray-300 font-semibold mb-1">
                {episodeBookmarks.length === 0
                  ? 'Belum ada Episode Bookmarks (Watch Later)'
                  : 'Episode tidak ditemukan'}
              </p>
              <p className="text-xs text-slate-500 dark:text-[#9CA3AF] mb-4">
                Klik tombol &ldquo;Watch Later&rdquo; saat menonton episode untuk menyimpannya di sini.
              </p>
              <Link
                to="/"
                className="inline-flex min-h-[42px] items-center px-4 py-2 rounded-xl bg-[#E84A18] text-white text-xs font-bold"
              >
                Jelajahi Beranda
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredEpisodeBookmarks.map((eb) => (
                <div
                  key={eb.episodeId}
                  className="group flex items-center gap-3 p-2.5 rounded-2xl bg-white hover:bg-slate-50 dark:bg-[#14161D] dark:hover:bg-[#1B1E26] border border-slate-200 dark:border-white/5 transition-colors shadow-sm dark:shadow-none"
                >
                  <Link
                    to={`/watch/${eb.type}/${encodeURIComponent(eb.episodeId)}`}
                    state={{
                      backTo: '/library?tab=bookmarks',
                      adUnlocked: isPremium || isAdPassActive(),
                      poster: eb.poster,
                      seriesTitle: eb.title,
                    }}
                    className="relative w-28 aspect-video rounded-xl overflow-hidden bg-slate-200 dark:bg-[#1D202A] shrink-0"
                  >
                    <LibraryThumb
                      poster={eb.poster}
                      title={eb.title}
                      id={eb.episodeId}
                      type={eb.type}
                    />
                    <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                      <Play className="w-5 h-5 text-white fill-current" />
                    </div>
                  </Link>
                  <Link
                    to={`/watch/${eb.type}/${encodeURIComponent(eb.episodeId)}`}
                    state={{
                      backTo: '/library?tab=bookmarks',
                      adUnlocked: isPremium || isAdPassActive(),
                      poster: eb.poster,
                      seriesTitle: eb.title,
                    }}
                    className="min-w-0 flex-1"
                  >
                    <p className="text-xs font-bold text-[#E84A18] mb-0.5">
                      Episode {eb.episodeNumber}
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {eb.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-[#9CA3AF] truncate mt-0.5">
                      {eb.episodeTitle}
                    </p>
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      void toggleEpisodeBookmark({
                        id: eb.id,
                        type: eb.type,
                        title: eb.title,
                        poster: eb.poster,
                        episodeId: eb.episodeId,
                        episodeNumber: eb.episodeNumber,
                        episodeTitle: eb.episodeTitle,
                      })
                    }
                    aria-label={`Hapus bookmark ${eb.title}`}
                    className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )
        ) : tab === 'offline' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/5 text-xs">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-semibold">
                <HardDrive className="w-4 h-4 text-[#E84A18]" />
                <span>
                  {offlineEpisodes.length} Episode Tersimpan
                  {storageMb !== null ? (
                    <>
                      {' '}
                      · <span className="font-mono-tabular">{storageMb} MB</span> terpakai
                    </>
                  ) : null}
                </span>
              </div>
              {offlineEpisodes.length > 0 && (
                <button
                  type="button"
                  onClick={() => void clearAllOfflineEpisodes()}
                  className="min-h-[36px] px-3 rounded-xl bg-rose-500/12 hover:bg-rose-500/20 text-rose-500 font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Bersihkan Semua</span>
                </button>
              )}
            </div>

            {filteredOffline.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/5 p-8 text-center">
                <p className="text-sm text-slate-800 dark:text-gray-300 font-semibold mb-1">
                  {offlineEpisodes.length === 0
                    ? 'Belum ada episode offline tersimpan'
                    : 'Episode offline tidak ditemukan'}
                </p>
                <p className="text-xs text-slate-500 dark:text-[#9CA3AF] mb-4 max-w-md mx-auto">
                  Saat memutar video HLS di halaman Nonton, tekan tombol &ldquo;Simpan Offline&rdquo; agar manifes dan segmen video dapat diputar saat sinyal lemah atau offline.
                </p>
                <Link
                  to="/"
                  className="inline-flex min-h-[42px] items-center px-4 py-2 rounded-xl bg-[#E84A18] text-white text-xs font-bold"
                >
                  Jelajahi Episode
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredOffline.map((entry) => (
                  <div
                    key={entry.episodeId}
                    className="flex items-center gap-3 p-2.5 rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/5 shadow-sm dark:shadow-none"
                  >
                    <Link
                      to={`/watch/${entry.type}/${encodeURIComponent(entry.episodeId)}`}
                      state={{
                        backTo: '/library?tab=offline',
                        adUnlocked: isPremium || isAdPassActive(),
                        poster: entry.poster,
                        seriesTitle: entry.seriesTitle,
                      }}
                      className="relative w-28 aspect-video rounded-xl overflow-hidden bg-slate-200 dark:bg-[#1D202A] shrink-0"
                    >
                      <LibraryThumb
                        poster={entry.poster}
                        title={entry.seriesTitle}
                        id={entry.seriesId || entry.episodeId}
                        type={entry.type}
                      />
                      <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                        <Play className="w-5 h-5 text-white fill-current" />
                      </div>
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/watch/${entry.type}/${encodeURIComponent(entry.episodeId)}`}
                        state={{
                          backTo: '/library?tab=offline',
                          adUnlocked: isPremium || isAdPassActive(),
                          poster: entry.poster,
                          seriesTitle: entry.seriesTitle,
                        }}
                        className="block min-w-0"
                      >
                        <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          {entry.type === 'movie'
                            ? 'Full Movie'
                            : `Ep ${entry.episodeNumber}`}{' '}
                          · {entry.cachedSegments > 0 ? `${entry.cachedSegments} segmen` : 'Manifes siap'}
                        </p>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                          {entry.seriesTitle}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-[#9CA3AF] truncate">
                          {entry.qualityLabel || entry.serverName || 'Cache Lokal'}
                        </p>
                      </Link>
                    </div>

                    <button
                      type="button"
                      onClick={() => void removeOfflineEpisode(entry.episodeId)}
                      aria-label={`Hapus cache ${entry.seriesTitle}`}
                      className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/5 p-8 text-center">
            <p className="text-sm text-slate-800 dark:text-gray-300 font-semibold mb-1">
              {history.length === 0
                ? 'Belum ada riwayat tontonan'
                : 'Riwayat tidak ditemukan'}
            </p>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF] mb-4">
              Episode yang kamu tonton akan otomatis tercatat di sini.
            </p>
            <Link
              to="/"
              className="inline-flex min-h-[42px] items-center px-4 py-2 rounded-xl bg-[#E84A18] text-white text-xs font-bold"
            >
              Ke Beranda
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredHistory.map((h) => (
              <div
                key={`${h.type}-${h.id}-${h.episodeId}`}
                className="group flex items-center gap-3 p-2.5 rounded-2xl bg-white hover:bg-slate-50 dark:bg-[#14161D] dark:hover:bg-[#1B1E26] border border-slate-200 dark:border-white/5 transition-colors shadow-sm dark:shadow-none"
              >
                <Link
                  to={`/watch/${h.type}/${encodeURIComponent(h.episodeId)}`}
                  state={{
                    backTo: '/library?tab=history',
                    adUnlocked: isPremium || isAdPassActive(),
                    poster: h.poster,
                    seriesTitle: h.title,
                  }}
                  className="relative w-28 aspect-video rounded-xl overflow-hidden bg-slate-200 dark:bg-[#1D202A] shrink-0"
                >
                  <LibraryThumb
                    poster={h.poster}
                    title={h.title}
                    id={h.id || h.episodeId}
                    type={h.type}
                  />
                  <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                    <Play className="w-5 h-5 text-white fill-current" />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                    <div
                      className="h-full bg-[#E84A18]"
                      style={{ width: `${h.progress || 40}%` }}
                    />
                  </div>
                </Link>
                <Link
                  to={`/watch/${h.type}/${encodeURIComponent(h.episodeId)}`}
                  state={{
                    backTo: '/library?tab=history',
                    adUnlocked: isPremium || isAdPassActive(),
                    poster: h.poster,
                    seriesTitle: h.title,
                  }}
                  className="min-w-0 flex-1"
                >
                  <p className="text-xs font-bold text-[#E84A18] mb-0.5">
                    {h.type === 'movie' ? 'Full Movie HD' : `Episode ${h.episodeNumber}`}
                  </p>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {h.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-[#9CA3AF] truncate mt-0.5">
                    {h.type === 'donghua'
                      ? 'Donghua'
                      : h.type === 'movie'
                      ? 'Film'
                      : 'Anime'}
                    {' '}· <span className="font-mono-tabular">{Math.round(h.progress || 40)}%</span>
                  </p>
                </Link>
                <button
                  type="button"
                  onClick={() => removeLocalHistoryItem(h.id, h.type)}
                  aria-label={`Hapus riwayat ${h.title}`}
                  title="Hapus dari riwayat"
                  className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {confirmClearHistory && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmClearHistory(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Hapus Semua Riwayat?
            </h3>
            <p className="text-xs text-slate-600 dark:text-gray-300 leading-relaxed">
              Seluruh {history.length} catatan riwayat tontonan lokal akan dibersihkan. Watchlist dan koin kamu tetap aman.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearHistory(false)}
                className="min-h-[38px] px-4 rounded-xl bg-slate-100 dark:bg-white/10 text-xs font-bold text-slate-700 dark:text-gray-200"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  clearLocalHistory();
                  setConfirmClearHistory(false);
                }}
                className="min-h-[38px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
              >
                Ya, Hapus Semua
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
