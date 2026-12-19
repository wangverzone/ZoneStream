import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Bell,
  BellRing,
  Bookmark,
  Check,
  Clock,
  Film,
  Play,
  Search,
  Share2,
  Star,
} from 'lucide-react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { AdsterraBanner300x250 } from '../components/AdsterraAds';
import { MediaCard, resolveFallbackPosterUrl } from '../components/MediaCard';
import { WatchAdsModal } from '../components/WatchAdsModal';
import { CommentSection } from '../components/CommentSection';
import { HISTORY_UPDATED_EVENT, useAuth } from '../context/AuthContext';
import { ensureCatalogLoaded, type CatalogSearchItem } from '../utils/catalogSearch';
import {
  hasReleaseReminder,
  RELEASE_REMINDERS_CHANGED_EVENT,
  toggleReleaseReminder,
} from '../utils/releaseReminders';
import type { EpisodeItem, MediaDetail } from '../types';

export function DetailPage() {
  const { type = 'donghua', id = '' } = useParams();
  const [searchParams] = useSearchParams();
  const epHint = searchParams.get('ep') || '';
  const navigate = useNavigate();
  const location = useLocation();
  const { isPremium, getLocalBookmarks, getLocalHistory, toggleBookmark } = useAuth();

  const navState = (location.state as {
    backTo?: string;
    poster?: string;
    seriesTitle?: string;
  } | null) || null;
  const rawBackTo = navState?.backTo;
  const safeBackTo =
    rawBackTo && !rawBackTo.startsWith('/watch') && !rawBackTo.startsWith('/detail')
      ? rawBackTo
      : '/';

  const [detail, setDetail] = useState<MediaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [sortAsc, setSortAsc] = useState(false);
  const [episodeQuery, setEpisodeQuery] = useState('');
  const [pendingEpisode, setPendingEpisode] = useState<EpisodeItem | null>(null);
  const [posterStage, setPosterStage] = useState(0);
  const [backdropStage, setBackdropStage] = useState(0);
  const [shareFeedback, setShareFeedback] = useState('');
  const [relatedItems, setRelatedItems] = useState<CatalogSearchItem[]>([]);
  const [historyRevision, setHistoryRevision] = useState(0);
  const [reminderActive, setReminderActive] = useState(() => hasReleaseReminder(type, id));

  useEffect(() => {
    setReminderActive(hasReleaseReminder(type, id));
    const onReminderSync = () => setReminderActive(hasReleaseReminder(type, id));
    const onHistorySync = () => setHistoryRevision((r) => r + 1);
    window.addEventListener(RELEASE_REMINDERS_CHANGED_EVENT, onReminderSync);
    window.addEventListener(HISTORY_UPDATED_EVENT, onHistorySync);
    return () => {
      window.removeEventListener(RELEASE_REMINDERS_CHANGED_EVENT, onReminderSync);
      window.removeEventListener(HISTORY_UPDATED_EVENT, onHistorySync);
    };
  }, [type, id]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setPosterStage(0);
    setBackdropStage(0);
    setEpisodeQuery('');
    const epQuery = epHint ? `?ep=${encodeURIComponent(epHint)}` : '';
    fetch(`/api/stream/detail/${type}/${encodeURIComponent(id)}${epQuery}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        if (json.ok && json.detail) {
          const d: MediaDetail = json.detail;
          if (!d.poster && navState?.poster) {
            d.poster = navState.poster;
          }
          if (!d.backdrop && d.poster) {
            d.backdrop = d.poster;
          }
          setDetail(d);
        } else {
          setDetail(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [type, id, epHint]);

  // Load related series recommendations matching type & genre
  useEffect(() => {
    if (!detail) {
      setRelatedItems([]);
      return;
    }
    let active = true;
    ensureCatalogLoaded().then((catalog) => {
      if (!active) return;
      const targetGenres = new Set(detail.genres.map((g) => g.toLowerCase()));
      const candidates = catalog
        .filter((item) => !(item.id === detail.id && item.type === detail.type))
        .map((item) => {
          let score = item.type === detail.type ? 20 : 0;
          const genreMatches = (item.genres || []).filter((g) =>
            targetGenres.has(g.toLowerCase())
          ).length;
          score += genreMatches * 12;
          score += (parseFloat(item.rating || '0') || 0) * 1.5;
          return { item, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 12)
        .map((c) => c.item);
      setRelatedItems(candidates);
    });
    return () => {
      active = false;
    };
  }, [detail]);

  const bookmarks = getLocalBookmarks();
  const isBookmarked = bookmarks.some((b) => b.id === id && b.type === type);

  // Local watch history lookup for Continue CTA & watched episode badges
  const seriesHistory = useMemo(() => {
    const all = getLocalHistory();
    return all.find((h) => h.id === id && h.type === type) || null;
  }, [getLocalHistory, id, type, historyRevision]);

  const lastWatchedEpisode = useMemo(() => {
    if (!detail || !seriesHistory?.episodeId) return null;
    return (
      detail.episodes.find((ep) => ep.episodeId === seriesHistory.episodeId) || null
    );
  }, [detail, seriesHistory]);

  const lastWatchedNumber = useMemo(() => {
    if (lastWatchedEpisode?.episodeNumber) return lastWatchedEpisode.episodeNumber;
    if (seriesHistory?.episodeNumber) return seriesHistory.episodeNumber;
    return 0;
  }, [lastWatchedEpisode, seriesHistory]);

  const handleBack = () => {
    navigate(safeBackTo, { replace: true });
  };

  const effectivePoster = detail?.poster || navState?.poster || '';
  const seriesTitle = detail?.title || navState?.seriesTitle || '';
  const resolvedPosterSrc = resolveFallbackPosterUrl(
    effectivePoster,
    posterStage,
    seriesTitle,
    id,
    type
  );
  const resolvedBackdropSrc =
    resolveFallbackPosterUrl(
      detail?.backdrop || effectivePoster,
      backdropStage,
      seriesTitle,
      id,
      type
    ) || resolvedPosterSrc;

  const handleEpisodeClick = (ep: EpisodeItem) => {
    if (isPremium) {
      navigate(`/watch/${type}/${encodeURIComponent(ep.episodeId)}`, {
        state: {
          adUnlocked: true,
          backTo: safeBackTo,
          poster: effectivePoster,
          seriesTitle: detail?.title || navState?.seriesTitle || '',
        },
      });
    } else {
      setPendingEpisode(ep);
    }
  };

  const handleToggleReminder = () => {
    if (!detail) return;
    const enabled = toggleReleaseReminder({
      id: detail.id,
      type: detail.type,
      title: detail.title,
      poster: effectivePoster,
    });
    setReminderActive(enabled);
    // Ensure bookmarked so NotificationBell favorite_episode alerts fire automatically
    if (enabled && !isBookmarked) {
      toggleBookmark({
        id: detail.id,
        type: detail.type,
        title: detail.title,
        poster: effectivePoster,
        rating: detail.rating,
        status: detail.status,
      });
    }
  };

  const handleShare = async () => {
    if (!detail) return;
    const shareUrl = window.location.href;
    const shareText = `Nonton ${detail.title} di ZoneStream`;
    try {
      if (navigator.share) {
        await navigator.share({ title: detail.title, text: shareText, url: shareUrl });
        return;
      }
    } catch {
      // User cancelled share or unsupported — fallback to clipboard
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareFeedback('Tautan disalin');
    } catch {
      setShareFeedback('Gagal menyalin');
    }
    window.setTimeout(() => setShareFeedback(''), 2200);
  };

  const orderedEpisodes = useMemo(() => {
    if (!detail?.episodes) return [];
    return sortAsc ? [...detail.episodes].reverse() : detail.episodes;
  }, [detail, sortAsc]);

  const filteredEpisodes = useMemo(() => {
    const q = episodeQuery.trim().toLowerCase();
    if (!q) return orderedEpisodes;
    return orderedEpisodes.filter((ep) => {
      const epNum = String(ep.episodeNumber ?? '');
      return epNum.includes(q) || ep.title.toLowerCase().includes(q);
    });
  }, [orderedEpisodes, episodeQuery]);

  const handleJumpEpisode = () => {
    const q = episodeQuery.trim();
    if (!q || !detail) return;
    const numeric = Number(q);
    const match =
      Number.isFinite(numeric) && numeric > 0
        ? detail.episodes.find((ep) => Number(ep.episodeNumber) === numeric)
        : filteredEpisodes[0];
    if (match) {
      handleEpisodeClick(match);
    }
  };

  return (
    <Layout>
      {loading ? (
        <div className="p-4 sm:p-8 space-y-4">
          <div className="h-64 rounded-2xl bg-slate-200 dark:bg-[#16181F] skeleton-shimmer" />
          <div className="h-8 w-2/3 rounded-xl bg-slate-200 dark:bg-[#16181F] skeleton-shimmer" />
          <div className="h-32 rounded-2xl bg-slate-200 dark:bg-[#16181F] skeleton-shimmer" />
        </div>
      ) : !detail ? (
        <div className="p-8 text-center">
          <p className="text-slate-500 dark:text-gray-400 mb-4">Detail judul tidak ditemukan.</p>
          <button
            type="button"
            onClick={handleBack}
            className="px-4 py-2 rounded-xl bg-[#E84A18] text-white text-xs font-bold"
          >
            Kembali
          </button>
        </div>
      ) : (
        <div className="pb-10">
          {/* Backdrop Banner */}
          <div className="relative h-56 sm:h-72 lg:h-80 w-full overflow-hidden bg-slate-900 dark:bg-[#14161D]">
            {resolvedBackdropSrc ? (
              <img
                key={`bd:${type}:${id}:${resolvedBackdropSrc}`}
                src={resolvedBackdropSrc}
                alt={detail.title}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => {
                  if (backdropStage < 2) setBackdropStage((prev) => prev + 1);
                  else setBackdropStage(3);
                }}
                className={`w-full h-full object-cover contrast-[1.05] saturate-[1.06] ${
                  detail.hasWideBanner ? 'opacity-90' : 'opacity-80'
                }`}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#1B2234] via-[#131722] to-[#0B0D14]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#F5F7FB] dark:from-[#090A0E] via-black/45 to-black/30" />

            <button
              type="button"
              onClick={handleBack}
              aria-label="Kembali"
              className="absolute top-4 left-4 min-h-[42px] min-w-[42px] rounded-xl bg-black/50 hover:bg-black/75 backdrop-blur-md text-white flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          </div>

          {/* Info Section */}
          <div className="px-4 sm:px-6 lg:px-8 -mt-24 relative z-10">
            <div className="flex flex-col sm:flex-row gap-5 items-start">
              {resolvedPosterSrc ? (
                <img
                  key={`ps:${type}:${id}:${resolvedPosterSrc}`}
                  src={resolvedPosterSrc}
                  alt={detail.title}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => {
                    if (posterStage < 2) setPosterStage((prev) => prev + 1);
                    else setPosterStage(3);
                  }}
                  className="w-32 sm:w-44 aspect-[3/4] rounded-2xl object-cover shadow-2xl border border-white/20 dark:border-white/10 shrink-0 bg-slate-900 dark:bg-[#16181F]"
                />
              ) : (
                <div className="w-32 sm:w-44 aspect-[3/4] rounded-2xl shadow-2xl border border-white/20 dark:border-white/10 shrink-0 bg-gradient-to-br from-[#1C1F2B] via-[#13151E] to-[#0B0C10] flex flex-col items-center justify-center p-3 text-center">
                  <Film className="w-8 h-8 text-[#2E90FA] mb-2" />
                  <span className="text-xs font-bold text-gray-200 line-clamp-3">{detail.title}</span>
                </div>
              )}

              <div className="flex-1 min-w-0 pt-2">
                <div className="flex items-center flex-wrap gap-2 text-xs mb-2">
                  <span className="px-2 py-0.5 rounded-md bg-[#E84A18] text-white font-bold uppercase text-[10px]">
                    {detail.type === 'donghua'
                      ? 'Donghua'
                      : detail.type === 'movie'
                      ? 'Film'
                      : 'Anime'}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-bold text-[10px]">
                    {detail.status}
                  </span>
                  <span className="flex items-center gap-1 text-amber-500 dark:text-amber-400 font-bold font-mono-tabular">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {detail.rating}
                  </span>
                </div>

                <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
                  {detail.title}
                </h1>
                {detail.altTitle && (
                  <p className="text-xs text-slate-500 dark:text-[#9CA3AF] mt-1">
                    {detail.altTitle}
                  </p>
                )}

                <div className="flex items-center flex-wrap gap-4 text-xs text-slate-600 dark:text-gray-300 mt-3">
                  <span className="flex items-center gap-1.5">
                    <Film className="w-3.5 h-3.5 text-[#E84A18]" />
                    {detail.studio}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#E84A18]" />
                    {detail.duration}
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center flex-wrap gap-2.5 mt-4">
                  {lastWatchedEpisode ? (
                    <button
                      type="button"
                      onClick={() => handleEpisodeClick(lastWatchedEpisode)}
                      className="min-h-[44px] px-5 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-[#E84A18]/25 transition-all"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>
                        {detail.type === 'movie'
                          ? 'Lanjutkan Film'
                          : `Lanjutkan Ep ${lastWatchedEpisode.episodeNumber || lastWatchedNumber || ''}`}
                      </span>
                    </button>
                  ) : detail.episodes.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => handleEpisodeClick(detail.episodes[0])}
                      className="min-h-[44px] px-5 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-[#E84A18]/25 transition-all"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>
                        {detail.type === 'movie' ? 'Tonton Full Movie HD' : 'Tonton Episode Terbaru'}
                      </span>
                    </button>
                  ) : null}

                  {lastWatchedEpisode &&
                    detail.episodes[0] &&
                    detail.episodes[0].episodeId !== lastWatchedEpisode.episodeId && (
                      <button
                        type="button"
                        onClick={() => handleEpisodeClick(detail.episodes[0])}
                        className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#16181F] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-gray-200 hover:bg-slate-50 dark:hover:bg-[#1E212B] text-xs sm:text-sm font-semibold flex items-center gap-1.5"
                      >
                        <span>Terbaru</span>
                      </button>
                    )}

                  <button
                    type="button"
                    onClick={() =>
                      toggleBookmark({
                        id: detail.id,
                        type: detail.type,
                        title: detail.title,
                        poster: effectivePoster,
                        rating: detail.rating,
                        status: detail.status,
                      })
                    }
                    className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 border transition-colors ${
                      isBookmarked
                        ? 'bg-[#E84A18]/15 border-[#E84A18] text-[#E84A18]'
                        : 'bg-white dark:bg-[#16181F] border-slate-200 dark:border-white/10 text-slate-700 dark:text-gray-200 hover:bg-slate-50 dark:hover:bg-[#1E212B]'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                    <span>{isBookmarked ? 'Tersimpan' : 'Simpan'}</span>
                  </button>

                  {detail.type !== 'movie' && (
                    <button
                      type="button"
                      onClick={handleToggleReminder}
                      className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 border transition-colors ${
                        reminderActive
                          ? 'bg-amber-500/15 border-amber-500/60 text-amber-500 dark:text-amber-300'
                          : 'bg-white dark:bg-[#16181F] border-slate-200 dark:border-white/10 text-slate-700 dark:text-gray-200 hover:bg-slate-50 dark:hover:bg-[#1E212B]'
                      }`}
                    >
                      {reminderActive ? (
                        <BellRing className="w-4 h-4" />
                      ) : (
                        <Bell className="w-4 h-4" />
                      )}
                      <span>{reminderActive ? 'Pengingat Aktif' : 'Ingatkan Rilis'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleShare()}
                    aria-label="Bagikan judul"
                    className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#16181F] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-gray-200 hover:bg-slate-50 dark:hover:bg-[#1E212B] text-xs font-semibold flex items-center gap-1.5"
                  >
                    {shareFeedback ? (
                      <Check className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                    <span>{shareFeedback || 'Bagikan'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Genres & Synopsis */}
            <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-5">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
                    Sinopsis
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-gray-300 leading-relaxed whitespace-pre-line">
                    {detail.synopsis}
                  </p>
                </div>

                <div className="flex items-center flex-wrap gap-2">
                  {detail.genres.map((g, idx) => (
                    <span
                      key={`${g}-${idx}`}
                      className="px-3 py-1 rounded-lg bg-white dark:bg-[#16181F] border border-slate-200 dark:border-white/5 text-xs text-slate-700 dark:text-gray-300"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              </div>

              {!isPremium && (
                <div className="flex justify-center lg:justify-end">
                  <AdsterraBanner300x250 />
                </div>
              )}
            </div>

            {/* Related Seasons & Movies Selector */}
            {detail.seasons && detail.seasons.length > 1 && (
              <div className="mt-8">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {detail.type === 'movie'
                      ? `Film Serupa (${detail.seasons.length})`
                      : `Season & Movie Terkait (${detail.seasons.length})`}
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-gray-400">
                    {detail.type === 'movie' ? 'Rekomendasi Film' : 'Pilih Season atau Movie'}
                  </span>
                </div>
                <div className="flex items-center gap-3 overflow-x-auto pb-2 no-scrollbar">
                  {detail.seasons.map((s) => {
                    const isCurrentSeason = s.id === detail.id;
                    return (
                      <button
                        key={`${s.type}:${s.id}`}
                        type="button"
                        onClick={() => {
                          if (!isCurrentSeason) {
                            navigate(`/detail/${s.type}/${encodeURIComponent(s.id)}`, {
                              state: {
                                backTo: safeBackTo,
                                poster: s.poster,
                                seriesTitle: s.title,
                              },
                            });
                          }
                        }}
                        className={`flex items-center gap-2.5 p-2 pr-3.5 rounded-xl border text-left shrink-0 transition-all ${
                          isCurrentSeason
                            ? 'bg-[#E84A18] text-white border-[#E84A18] shadow-lg shadow-[#E84A18]/25'
                            : 'bg-white hover:bg-slate-50 dark:bg-[#14161D] dark:hover:bg-[#1D202A] text-slate-800 dark:text-gray-200 border-slate-200 dark:border-white/10'
                        }`}
                      >
                        {s.poster && (
                          <img
                            key={`rel:${s.type}:${s.id}:${s.poster}`}
                            src={resolveFallbackPosterUrl(s.poster, 0, s.title, s.id, s.type)}
                            alt={s.title}
                            referrerPolicy="no-referrer"
                            className="w-10 h-14 rounded-lg object-cover shrink-0 bg-slate-900"
                          />
                        )}
                        <div className="max-w-[160px] min-w-0">
                          <p className="text-xs font-extrabold truncate">{s.title}</p>
                          <p
                            className={`text-[10px] font-semibold mt-0.5 ${
                              isCurrentSeason ? 'text-white/90' : 'text-[#E84A18]'
                            }`}
                          >
                            {s.episodeLabel || s.status}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Episode List with Search / Jump & Watched Badges */}
            <div className="mt-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {detail.type === 'movie'
                    ? 'Putar Film Full HD'
                    : `Daftar Episode Lengkap (${detail.episodes.length})`}
                </h2>
                {detail.type !== 'movie' && detail.episodes.length > 0 && (
                  <div className="flex items-center flex-wrap gap-2">
                    <div className="relative flex items-center">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
                      <input
                        type="text"
                        value={episodeQuery}
                        onChange={(e) => setEpisodeQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleJumpEpisode();
                        }}
                        placeholder="Cari / no. eps..."
                        className="h-9 w-36 sm:w-44 pl-8 pr-2.5 rounded-lg bg-white dark:bg-[#15171F] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#E84A18]"
                      />
                    </div>
                    {episodeQuery.trim() && (
                      <button
                        type="button"
                        onClick={handleJumpEpisode}
                        className="h-9 px-3 rounded-lg bg-[#E84A18] hover:bg-[#F35B2B] text-white text-xs font-bold shrink-0"
                      >
                        Lompat
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSortAsc((s) => !s)}
                      className="h-9 px-3 rounded-lg bg-white dark:bg-[#15171F] border border-slate-200 dark:border-white/5 text-xs font-semibold text-slate-700 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5"
                    >
                      <ArrowUpDown className="w-3.5 h-3.5 text-[#E84A18]" />
                      <span>{sortAsc ? 'Ep 1 → Baru' : 'Baru → Ep 1'}</span>
                    </button>
                  </div>
                )}
              </div>

              {filteredEpisodes.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/5 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-700 dark:text-gray-200">
                    {episodeQuery.trim() ? 'Episode tidak ditemukan' : 'Episode belum dirilis'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-gray-400">
                    {episodeQuery.trim()
                      ? `Tidak ada episode yang cocok dengan "${episodeQuery}".`
                      : 'Judul ini belum menayangkan episode penuh. Cek kembali jadwal rilis terbaru.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {filteredEpisodes.map((ep, idx) => {
                    const isLastWatched = Boolean(
                      seriesHistory?.episodeId && ep.episodeId === seriesHistory.episodeId
                    );
                    const epNumVal = Number(ep.episodeNumber) || 0;
                    const lastWatchedNumVal = Number(lastWatchedNumber) || 0;
                    const isPreviouslyWatched = Boolean(
                      !isLastWatched &&
                        lastWatchedNumVal > 0 &&
                        epNumVal > 0 &&
                        epNumVal < lastWatchedNumVal
                    );
                    const progressPct = isLastWatched
                      ? Math.min(100, Math.max(5, Math.round(Number(seriesHistory?.progress) || 0)))
                      : isPreviouslyWatched
                      ? 100
                      : 0;

                    return (
                      <button
                        key={`${ep.episodeId}-${idx}`}
                        type="button"
                        onClick={() => handleEpisodeClick(ep)}
                        className={`relative overflow-hidden min-h-[58px] p-3 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors group shadow-sm dark:shadow-none ${
                          isLastWatched
                            ? 'bg-[#E84A18]/10 border-[#E84A18]/60 hover:bg-[#E84A18]/15'
                            : 'bg-white hover:bg-slate-50 dark:bg-[#14161D] dark:hover:bg-[#1D202A] border-slate-200 dark:border-white/5'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-bold text-[#E84A18]">
                              {detail.type === 'movie'
                                ? 'Full Movie HD'
                                : `Episode ${ep.episodeNumber || '—'}`}
                            </p>
                            {isLastWatched && (
                              <span className="text-[10px] font-bold text-amber-400 font-mono-tabular">
                                Terakhir · {progressPct}%
                              </span>
                            )}
                            {isPreviouslyWatched && (
                              <span className="text-[10px] font-semibold text-emerald-400">
                                Selesai
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-700 dark:text-gray-200 truncate mt-0.5">
                            {ep.title}
                          </p>
                        </div>
                        <span className="w-8 h-8 rounded-lg bg-[#E84A18]/15 group-hover:bg-[#E84A18] text-[#E84A18] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                        </span>

                        {progressPct > 0 && (
                          <span className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
                            <span
                              className={`block h-full ${
                                isLastWatched ? 'bg-[#E84A18]' : 'bg-emerald-500/70'
                              }`}
                              style={{ width: `${progressPct}%` }}
                            />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Related Series Recommendations */}
            {relatedItems.length > 0 && (
              <div className="mt-8">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Rekomendasi Terkait
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-gray-400">
                    Berdasarkan genre &amp; kategori
                  </span>
                </div>
                <div className="flex gap-2.5 sm:gap-3.5 overflow-x-auto no-scrollbar pb-2 snap-x">
                  {relatedItems.map((item) => (
                    <div
                      key={`related-${item.type}-${item.id}`}
                      className="w-[114px] sm:w-[136px] md:w-[150px] shrink-0 snap-start"
                    >
                      <MediaCard
                        item={{
                          id: item.id,
                          type: item.type,
                          title: item.title,
                          poster: item.poster,
                          rating: item.rating || '8.0',
                          episodeLabel: item.episodeLabel || '',
                          episodeId: item.episodeId,
                          status: item.status || '',
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Community Comments & Exclusive VIP Emojis */}
            <CommentSection
              mediaKey={`${detail.type}:${detail.id}`}
              mediaTitle={detail.title}
            />
          </div>
        </div>
      )}

      {/* Watch Ads Modal for Free Users (!user.isPremium) */}
      <WatchAdsModal
        open={Boolean(pendingEpisode)}
        episodeTitle={pendingEpisode?.title || detail?.title || 'Episode'}
        onClose={() => setPendingEpisode(null)}
        onUpgrade={() => {
          setPendingEpisode(null);
          navigate('/profile');
        }}
        onUnlock={() => {
          if (pendingEpisode) {
            const epId = pendingEpisode.episodeId;
            setPendingEpisode(null);
            navigate(`/watch/${type}/${encodeURIComponent(epId)}`, {
              state: {
                adUnlocked: true,
                backTo: safeBackTo,
                poster: effectivePoster,
                seriesTitle: detail?.title || navState?.seriesTitle || '',
              },
            });
          }
        }}
      />
    </Layout>
  );
}
