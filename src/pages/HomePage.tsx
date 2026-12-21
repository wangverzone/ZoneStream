import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Crown,
  Film,
  Flame,
  Gift,
  Globe,
  Heart,
  Layers,
  LayoutGrid,
  MessageCircle,
  Play,
  RefreshCw,
  Sparkles,
  Star,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { MediaCard, resolveFallbackPosterUrl } from '../components/MediaCard';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { AvatarDecoration } from '../components/AvatarDecoration';
import { StatusEmojiBadge } from '../components/VipEmojis';
import { HeaderSearch } from '../components/HeaderSearch';
import { NotificationBell } from '../components/NotificationBell';
import {
  OPEN_DAILY_REWARD_EVENT,
  computeClientDailyRewardState,
} from '../components/DailyRewardModal';
import { MediaGridSkeleton } from '../components/SkeletonLoaders';
import { MediaShelfSection } from '../components/MediaShelfSection';
import { HISTORY_UPDATED_EVENT, useAuth } from '../context/AuthContext';
import { seedCatalogIndex } from '../utils/catalogSearch';
import { isAdPassActive } from '../utils/adPass';
import { AdPassBadge } from '../components/AdPassBadge';
import { RewardedAdButton } from '../components/RewardedAdButton';
import { MoopaHeroBanner } from '../components/home/MoopaHeroBanner';
import { DokuCheckoutModal } from '../components/DokuCheckoutModal';
import type { HeroSlide, MediaCardItem, ScheduleDay, WatchHistoryItem } from '../types';

const TOP_GENRE_LINKS = [
  { id: 'action', label: 'Action' },
  { id: 'fantasy', label: 'Fantasy' },
  { id: 'cultivation', label: 'Cultivation' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'martial-arts', label: 'Martial Arts' },
  { id: 'isekai', label: 'Isekai' },
  { id: 'romance', label: 'Romance' },
  { id: 'sci-fi', label: 'Sci-Fi' },
  { id: 'comedy', label: 'Comedy' },
  { id: 'mystery', label: 'Mystery' },
];

const GENRE_FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'anime', label: 'Anime' },
  { id: 'donghua', label: 'Donghua' },
  { id: 'movie', label: 'Film' },
  { id: 'action', label: 'Action' },
  { id: 'fantasy', label: 'Fantasy' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'romance', label: 'Romance' },
];

function getTodayIndonesianDay(): string {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return days[new Date().getDay()] || 'Senin';
}

function normalizeLookupKey(raw?: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/\b(episode|ep|sub|indo|subtitle|indonesia)\b/gi, '')
    .replace(/[^a-z0-9]/g, '');
}

function formatDotNumber(val: number): string {
  return Math.max(0, Math.floor(Number(val) || 0)).toLocaleString('id-ID');
}

function ResilientPosterImage({
  src,
  alt,
  mediaId,
  mediaType,
  className,
}: {
  src?: string;
  alt: string;
  mediaId?: string;
  mediaType?: string;
  className?: string;
}) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    setStage(0);
  }, [src, mediaId, mediaType]);

  const resolved = resolveFallbackPosterUrl(src, stage, alt, mediaId, mediaType);

  if (!resolved) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#1C1F2B] via-[#13151E] to-[#0B0C10] flex flex-col items-center justify-center p-2 text-center">
        <Film className="w-5 h-5 text-[#2E90FA] mb-1 shrink-0" />
        <span className="text-[10px] font-bold text-gray-300 line-clamp-2 leading-tight">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      key={`${mediaType || 'm'}:${mediaId || alt}:${resolved}`}
      src={resolved}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => {
        if (stage < 2) setStage((prev) => prev + 1);
        else setStage(3);
      }}
      className={className}
    />
  );
}

export function HomePage() {
  const { user, isPremium, getLocalHistory, removeLocalHistoryItem, applyUserSnapshot } =
    useAuth();

  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>([]);
  const [latestEpisodes, setLatestEpisodes] = useState<MediaCardItem[]>([]);
  const [donghuaList, setDonghuaList] = useState<MediaCardItem[]>([]);
  const [animeList, setAnimeList] = useState<MediaCardItem[]>([]);
  const [moviesList, setMoviesList] = useState<MediaCardItem[]>([]);
  const [todaySchedule, setTodaySchedule] = useState<MediaCardItem[]>([]);
  const [filteredEpisodes, setFilteredEpisodes] = useState<MediaCardItem[] | null>(null);
  const [activeGenre, setActiveGenre] = useState<string>('all');
  const [isExpandedLatest, setIsExpandedLatest] = useState<boolean>(false);
  const [homeViewTab, setHomeViewTab] = useState<'all' | 'donghua' | 'anime' | 'movie' | 'schedule'>('all');
  const [donghuaDisplayMode, setDonghuaDisplayMode] = useState<'slider' | 'grid'>('slider');
  const [animeDisplayMode, setAnimeDisplayMode] = useState<'slider' | 'grid'>('slider');
  const [movieDisplayMode, setMovieDisplayMode] = useState<'slider' | 'grid'>('slider');
  const [trendingDisplayMode, setTrendingDisplayMode] = useState<'slider' | 'grid'>('slider');
  const [vipModalOpen, setVipModalOpen] = useState(false);

  // 5-Slide Real-Time Top & Spotlight Carousel:
  // Slide 0: TOP CHARISMA (ALL / 30D / 7D)
  // Slide 1: TOP LEVEL KOMUNITAS
  // Slide 2: TOP PENONTON AKTIF
  // Slide 3: TOP CLAN KOMUNITAS
  // Slide 4: SOROTAN ANIME / DONGHUA
  const [widgetSlide, setWidgetSlide] = useState<number>(0);
  const [charismaPeriod, setCharismaPeriod] = useState<'ALL' | '30D' | '7D'>('ALL');
  const [leaderboardUsers, setLeaderboardUsers] = useState<any[]>([]);
  const [topClans, setTopClans] = useState<any[]>([]);
  const [latestGlobalMsg, setLatestGlobalMsg] = useState<any | null>(null);
  const [globalMsgCount, setGlobalMsgCount] = useState<number>(1);

  const [loading, setLoading] = useState(true);
  const [genreLoading, setGenreLoading] = useState(false);
  const [syncingFeed, setSyncingFeed] = useState(false);
  const [historyRevision, setHistoryRevision] = useState(0);

  useEffect(() => {
    const onHistorySync = () => setHistoryRevision((r) => r + 1);
    const onStorageSync = (e: StorageEvent) => {
      if (
        !e.key ||
        e.key.includes('history') ||
        e.key.includes('guest_profile') ||
        e.key.includes('user_cache')
      ) {
        setHistoryRevision((r) => r + 1);
      }
    };
    window.addEventListener(HISTORY_UPDATED_EVENT, onHistorySync);
    window.addEventListener('storage', onStorageSync);
    return () => {
      window.removeEventListener(HISTORY_UPDATED_EVENT, onHistorySync);
      window.removeEventListener('storage', onStorageSync);
    };
  }, []);

  const history = useMemo(() => getLocalHistory(), [getLocalHistory, historyRevision]);

  const recommendedForYou = useMemo(() => {
    if (history.length === 0) return [];
    const watchedIds = new Set(history.map((h) => `${h.type}:${h.id}`));
    const watchedTitles = new Set(history.map((h) => normalizeLookupKey(h.title)));
    const typeCounts: Record<'donghua' | 'anime' | 'movie', number> = {
      donghua: 0,
      anime: 0,
      movie: 0,
    };
    for (const h of history) {
      if (h.type === 'donghua' || h.type === 'anime' || h.type === 'movie') {
        typeCounts[h.type] += 1;
      }
    }
    const pool: MediaCardItem[] = [...donghuaList, ...animeList, ...moviesList];
    const seen = new Set<string>();
    const scored: Array<{ item: MediaCardItem; score: number }> = [];
    for (const item of pool) {
      const k = `${item.type}:${item.id}`;
      const tk = normalizeLookupKey(item.title);
      if (seen.has(k) || watchedIds.has(k) || (tk && watchedTitles.has(tk))) continue;
      seen.add(k);
      const typeBoost = (typeCounts[item.type] || 0) * 15;
      const ratingBoost = (parseFloat(item.rating) || 0) * 4;
      scored.push({ item, score: typeBoost + ratingBoost });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 12).map((s) => s.item);
  }, [history, donghuaList, animeList, moviesList]);

  const getAuthHeaders = useCallback((): Record<string, string> => {
    const token =
      localStorage.getItem('zonestream_session_token_v1') ||
      localStorage.getItem('donghive_session_token_v1') ||
      '';
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const syncRealtimeSocial = useCallback(async () => {
    try {
      const authHeaders = getAuthHeaders();
      const [lbRes, clanRes, globalRes] = await Promise.allSettled([
        fetch('/api/social/leaderboard', { headers: authHeaders }).then((r) => r.json()),
        fetch('/api/social/clans', { headers: authHeaders }).then((r) => r.json()),
        fetch('/api/social/global-messages', { headers: authHeaders }).then((r) => r.json()),
      ]);

      if (lbRes.status === 'fulfilled' && lbRes.value?.ok && Array.isArray(lbRes.value.users)) {
        setLeaderboardUsers(lbRes.value.users);
      }

      if (clanRes.status === 'fulfilled' && clanRes.value?.ok && Array.isArray(clanRes.value.clans)) {
        setTopClans(clanRes.value.clans);
      }

      if (
        globalRes.status === 'fulfilled' &&
        globalRes.value?.ok &&
        Array.isArray(globalRes.value.messages) &&
        globalRes.value.messages.length > 0
      ) {
        const msgs = globalRes.value.messages;
        setLatestGlobalMsg(msgs[msgs.length - 1]);
        setGlobalMsgCount(Math.min(99, Math.max(1, msgs.length)));
      }
    } catch {
      // Non-fatal background poll
    }
  }, [getAuthHeaders]);

  const loadHome = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) setSyncingFeed(true);
      try {
        const homeUrl = forceRefresh ? '/api/stream/home?refresh=1' : '/api/stream/home';
        const [homeRes, schedRes] = await Promise.allSettled([
          fetch(homeUrl).then((r) => r.json()),
          fetch('/api/stream/schedule').then((r) => r.json()),
          syncRealtimeSocial(),
        ]);

        if (homeRes.status === 'fulfilled' && homeRes.value?.ok) {
          const slides = homeRes.value.heroSlides || [];
          const latest = homeRes.value.latestEpisodes || [];
          const donghua = homeRes.value.donghuaList || [];
          const anime = homeRes.value.animeList || [];
          const movies = homeRes.value.moviesList || [];
          setHeroSlides(slides);
          setLatestEpisodes(latest);
          setDonghuaList(donghua);
          setAnimeList(anime);
          setMoviesList(movies);
          seedCatalogIndex([...latest, ...donghua, ...anime, ...movies, ...slides]);
        }

        if (schedRes.status === 'fulfilled' && schedRes.value?.ok) {
          const days: ScheduleDay[] = schedRes.value.schedule || [];
          const todayName = getTodayIndonesianDay();
          const matched =
            days.find((d) => d.day.toLowerCase() === todayName.toLowerCase()) || days[0];
          if (matched?.items) {
            setTodaySchedule(matched.items.slice(0, 10));
          }
        }
      } catch (err) {
        console.error('Failed loading home stream:', err);
      } finally {
        setLoading(false);
        setSyncingFeed(false);
      }
    },
    [syncRealtimeSocial]
  );

  useEffect(() => {
    void loadHome(false);
    // Lightweight polling intervals: only run when tab is visible to eliminate mobile phone lag
    const socialTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncRealtimeSocial();
      }
    }, 60_000);
    const streamTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadHome(false);
      }
    }, 300_000);
    const onCharismaUpdated = (e: Event) => {
      const detail = (e as CustomEvent<{ uid?: string; charisma?: number }>).detail;
      if (detail?.uid && typeof detail.charisma === 'number') {
        setLeaderboardUsers((prev) =>
          prev.map((u) => (u.uid === detail.uid ? { ...u, charisma: detail.charisma } : u))
        );
      }
      void syncRealtimeSocial();
    };
    window.addEventListener('zonestream:charisma-updated', onCharismaUpdated);
    return () => {
      clearInterval(socialTimer);
      clearInterval(streamTimer);
      window.removeEventListener('zonestream:charisma-updated', onCharismaUpdated);
    };
  }, [loadHome, syncRealtimeSocial]);

  // Keep AuthContext local user cache synced with the actual database charisma from leaderboardUsers
  useEffect(() => {
    if (!user || leaderboardUsers.length === 0) return;
    const dbSelf = leaderboardUsers.find((u) => u.uid === user.uid);
    if (!dbSelf || typeof dbSelf.charisma !== 'number') return;
    const dbCharisma = Math.max(0, Math.floor(Number(dbSelf.charisma) || 0));
    if (Number(user.charisma ?? -1) !== dbCharisma) {
      applyUserSnapshot({ ...user, charisma: dbCharisma });
    }
  }, [leaderboardUsers, user, applyUserSnapshot]);

  // Merge logged-in user's real-time avatar, border, statusEmoji & level while preserving database charisma
  const syncedUsers = useMemo(() => {
    const list = leaderboardUsers.map((u) => {
      const isFounderUser = u.role === 'founder' || u.uid === '00000';
      const rawCharisma = isFounderUser
        ? Math.max(9999, Math.floor(Number(u.charisma) || 9999))
        : Math.max(0, Math.floor(Number(u.charisma) || 0));
      if (user && u.uid === user.uid) {
        const myFounder =
          user.role === 'founder' ||
          user.uid === '00000' ||
          user.email === 'wanglin72kk@gmail.com';
        return {
          ...u,
          name: user.name || u.name,
          photoUrl: user.photoUrl || u.photoUrl,
          activeBorder: user.activeBorder || u.activeBorder || 'classic',
          profileBgColor: user.profileBgColor || u.profileBgColor || '',
          statusEmoji: user.statusEmoji || u.statusEmoji || '',
          activeBadge: user.activeBadge || u.activeBadge,
          isPremium: Boolean(user.isPremium || u.isPremium || myFounder),
          isVerified: Boolean(user.isVerified || u.isVerified || myFounder),
          level: myFounder ? 999999 : user.level || u.level || 1,
          exp: user.exp ?? u.exp ?? 0,
          // Always use the actual database count (rawCharisma) from /api/social/leaderboard
          charisma: rawCharisma,
          isOnline: true,
        };
      }
      return {
        ...u,
        charisma: rawCharisma,
      };
    });

    if (user && !list.some((u) => u.uid === user.uid)) {
      const myFounder =
        user.role === 'founder' ||
        user.uid === '00000' ||
        user.email === 'wanglin72kk@gmail.com';
      list.push({
        uid: user.uid,
        username: user.username,
        name: user.name || user.username,
        photoUrl: user.photoUrl || '',
        activeBorder: user.activeBorder || 'classic',
        profileBgColor: user.profileBgColor || '',
        statusEmoji: user.statusEmoji || '',
        activeBadge: user.activeBadge || (myFounder ? 'Verified Founder' : 'Member'),
        role: myFounder ? 'founder' : 'member',
        isPremium: Boolean(user.isPremium || myFounder),
        isVerified: Boolean(user.isVerified || myFounder),
        level: myFounder ? 999999 : user.level || 1,
        exp: user.exp || 0,
        charisma: myFounder ? Math.max(9999, Number(user.charisma || 9999)) : Number(user.charisma || 0),
        totalEpisodesWatched: user.totalEpisodesWatched || 0,
        isOnline: true,
      });
    }

    return list;
  }, [leaderboardUsers, user]);

  // Strictly type-namespaced poster lookup map for Watch History items (never cross-matches seasons/types)
  const posterLookupMap = useMemo(() => {
    const map = new Map<string, string>();
    const allSources = [
      ...heroSlides,
      ...latestEpisodes,
      ...donghuaList,
      ...animeList,
      ...moviesList,
      ...todaySchedule,
    ];
    for (const item of allSources) {
      if (!item?.poster || item.poster.includes('donghua_hero_fallback')) continue;
      const t = item.type || 'anime';
      if (item.id) map.set(`${t}:id:${item.id.toLowerCase()}`, item.poster);
      const normTitle = normalizeLookupKey(item.title);
      if (normTitle.length >= 4) map.set(`${t}:title:${normTitle}`, item.poster);
    }
    return map;
  }, [heroSlides, latestEpisodes, donghuaList, animeList, moviesList, todaySchedule]);

  const resolveHistoryItemPoster = useCallback(
    (item: WatchHistoryItem): string => {
      if (item.poster && !item.poster.includes('donghua_hero_fallback')) {
        return item.poster;
      }
      const t = item.type || 'anime';
      const byId = posterLookupMap.get(`${t}:id:${String(item.id || '').toLowerCase()}`);
      if (byId) return byId;
      const byNormTitle = posterLookupMap.get(`${t}:title:${normalizeLookupKey(item.title)}`);
      if (byNormTitle) return byNormTitle;
      return '';
    },
    [posterLookupMap]
  );

  // Top 5 Charisma Users (Founder keeps 9999+, regular unliked users stay at 0)
  const topCharismaUsers = useMemo(() => {
    const sorted = [...syncedUsers].sort((a, b) => {
      const ca = Math.max(0, Math.floor(Number(a.charisma) || 0));
      const cb = Math.max(0, Math.floor(Number(b.charisma) || 0));
      if (cb !== ca) return cb - ca;
      if ((Number(b.level) || 1) !== (Number(a.level) || 1)) {
        return (Number(b.level) || 1) - (Number(a.level) || 1);
      }
      return (Number(b.exp) || 0) - (Number(a.exp) || 0);
    });
    return sorted.slice(0, 5).map((u) => ({
      ...u,
      displayCharisma: Math.max(0, Math.floor(Number(u.charisma) || 0)),
    }));
  }, [syncedUsers, charismaPeriod]);

  // Top 5 Level Users
  const topLevelUsers = useMemo(() => {
    const sorted = [...syncedUsers].sort((a, b) => {
      const la = a.role === 'founder' ? 999999 : Number(a.level) || 1;
      const lb = b.role === 'founder' ? 999999 : Number(b.level) || 1;
      if (lb !== la) return lb - la;
      return (Number(b.exp) || 0) - (Number(a.exp) || 0);
    });
    return sorted.slice(0, 5);
  }, [syncedUsers]);

  // Top 5 Watchtime Users
  const topWatchUsers = useMemo(() => {
    const sorted = [...syncedUsers].sort((a, b) => {
      const wa = Number(a.totalEpisodesWatched) || 0;
      const wb = Number(b.totalEpisodesWatched) || 0;
      if (wb !== wa) return wb - wa;
      const la = a.role === 'founder' ? 999999 : Number(a.level) || 1;
      const lb = b.role === 'founder' ? 999999 : Number(b.level) || 1;
      return lb - la;
    });
    return sorted.slice(0, 5);
  }, [syncedUsers]);

  const handleGenreSelect = async (genreId: string) => {
    setActiveGenre(genreId);
    if (genreId === 'all') {
      setFilteredEpisodes(null);
      return;
    }

    setGenreLoading(true);
    try {
      const res = await fetch(`/api/stream/catalog?genre=${encodeURIComponent(genreId)}`);
      const json = await res.json();
      if (json.ok && Array.isArray(json.items)) {
        setFilteredEpisodes(json.items);
      }
    } catch {
      setFilteredEpisodes(
        latestEpisodes.filter((x) =>
          genreId === 'donghua' || genreId === 'anime' ? x.type === genreId : true
        )
      );
    } finally {
      setGenreLoading(false);
    }
  };

  // User Level & EXP progress math
  const userLevel = user?.level ?? 1;
  const isFounder =
    user?.role === 'founder' ||
    user?.uid === '00000' ||
    user?.email === 'wanglin72kk@gmail.com';
  const currentExp = user?.exp ?? 0;
  const nextLevelExp = Math.max(500, userLevel * 750);
  const expProgressPct = isFounder
    ? 100
    : Math.min(100, Math.max(6, Math.round((currentExp / nextLevelExp) * 100)));
  const hasVipBadge = Boolean(user && (user.isVerified || isPremium || isFounder));

  // Continue Watching: strictly sourced from the user's local session history (newest first, deduplicated per title)
  const continueWatchingItems: WatchHistoryItem[] = useMemo(() => {
    if (!Array.isArray(history) || history.length === 0) return [];
    const seen = new Set<string>();
    const deduped: WatchHistoryItem[] = [];
    const sorted = [...history].sort((a, b) => {
      const ta = new Date(a.updatedAt || 0).getTime() || 0;
      const tb = new Date(b.updatedAt || 0).getTime() || 0;
      return tb - ta;
    });
    for (const entry of sorted) {
      if (!entry?.id) continue;
      const key = `${entry.type || 'anime'}:${entry.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(entry);
      if (deduped.length >= 12) break;
    }
    return deduped;
  }, [history]);

  const displayedEpisodes = filteredEpisodes ?? latestEpisodes;

  const trendingList = useMemo(() => {
    const pool = [...donghuaList, ...animeList, ...moviesList];
    const seen = new Set<string>();
    const unique: MediaCardItem[] = [];
    for (const item of pool) {
      const k = `${item.type}:${item.id}`;
      if (!item?.id || seen.has(k)) continue;
      seen.add(k);
      unique.push(item);
    }
    return unique
      .sort((a, b) => (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0))
      .slice(0, 12);
  }, [donghuaList, animeList, moviesList]);

  const effectiveHeroSlides: HeroSlide[] = useMemo(() => {
    if (heroSlides.length > 0) return heroSlides;
    return trendingList.slice(0, 5).map((item) => ({
      ...item,
      genres: item.genres || [],
      backdrop: item.poster,
      description:
        item.type === 'donghua'
          ? 'Tonton donghua populer subtitle Indonesia dengan kualitas HD dan pembaruan episode terbaru.'
          : item.type === 'movie'
          ? 'Saksikan film pilihan Full HD lengkap dengan fitur Theater Mode dan subtitle.'
          : 'Streaming anime pilihan subtitle Indonesia lancar tanpa hambatan.',
    }));
  }, [heroSlides, trendingList]);

  // Reusable Bento Grid renderer for Top 5 Users with synced 3D AvatarDecoration frames
  const renderTop5BentoGrid = (
    items: any[],
    mode: 'charisma' | 'level' | 'watchtime',
    tabQuery: string
  ) => {
    const r1 = items[0];
    const r2 = items[1];
    const r3 = items[2];
    const r4 = items[3];
    const r5 = items[4];

    const renderMetricBadge = (u: any, compact = false) => {
      if (!u) return null;
      if (mode === 'charisma') {
        return (
          <span
            className={`inline-flex items-center gap-1 font-extrabold text-white font-mono-tabular ${
              compact ? 'text-[11px]' : 'text-xs sm:text-sm mt-1'
            }`}
          >
            <Heart
              className={`${
                compact ? 'w-3 h-3' : 'w-3.5 h-3.5'
              } text-[#FF3B5C] fill-[#FF3B5C] shrink-0`}
            />
            <span>{formatDotNumber(u.displayCharisma ?? u.charisma ?? 0)}</span>
          </span>
        );
      }
      if (mode === 'level') {
        const isF = u.role === 'founder' || u.uid === '00000';
        return (
          <span
            className={`inline-flex items-center gap-1 font-extrabold text-amber-300 font-mono-tabular ${
              compact ? 'text-[11px]' : 'text-xs sm:text-sm mt-1'
            }`}
          >
            <Zap className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} fill-current shrink-0`} />
            <span>{isF ? 'Lv. ∞' : `Lv. ${u.level || 1}`}</span>
          </span>
        );
      }
      const eps = Number(u.totalEpisodesWatched || 0);
      return (
        <span
          className={`inline-flex items-center gap-1 font-extrabold text-cyan-300 font-mono-tabular ${
            compact ? 'text-[11px]' : 'text-xs sm:text-sm mt-1'
          }`}
        >
          <Clock className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} shrink-0`} />
          <span>{eps} Ep</span>
        </span>
      );
    };

    return (
      <div className="mt-3 grid grid-cols-12 gap-2.5 items-stretch">
        {/* Rank #1 Card */}
        <Link
          to={r1?.uid ? `/user/${encodeURIComponent(r1.uid)}` : `/leaderboard${tabQuery}`}
          className="col-span-5 rounded-2xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/20 p-2.5 flex flex-col items-center justify-center text-center transition-colors relative overflow-hidden"
        >
          <div className="relative my-1">
            <AvatarDecoration
              src={r1?.photoUrl}
              alt={r1?.name || 'Top 1'}
              decorationId={r1?.activeBorder}
              bgColor={r1?.profileBgColor}
              level={r1?.level}
              isFounder={r1?.role === 'founder' || r1?.uid === '00000'}
              size="lg"
            >
              {r1?.isOnline && (
                <span
                  title="Online"
                  className="absolute top-0 right-0 z-30 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#2B1220]"
                />
              )}
              <span className="absolute -bottom-1 -right-1 z-30 w-5 h-5 rounded-full bg-amber-400 text-[#1A1205] text-[11px] font-black flex items-center justify-center border border-[#2B1220] shadow">
                1
              </span>
            </AvatarDecoration>
          </div>
          <div className="flex items-center justify-center gap-1 max-w-full mt-2 px-1">
            <p className="text-xs sm:text-sm font-extrabold text-white truncate">
              {r1?.name || 'Belum Ada'}
            </p>
            {(r1?.isPremium || r1?.isVerified || r1?.role === 'founder') && (
              <VerifiedBadge
                size="sm"
                isFounder={r1?.role === 'founder'}
                badgeLabel={r1?.activeBadge}
              />
            )}
            {r1?.statusEmoji && <StatusEmojiBadge statusEmoji={r1.statusEmoji} size="xs" />}
          </div>
          {renderMetricBadge(r1, false)}
        </Link>

        {/* Right Column: Rank #2, #3 Cards + Rank #4, #5 Rows */}
        <div className="col-span-7 flex flex-col justify-between gap-2 min-w-0">
          <div className="grid grid-cols-2 gap-2">
            {/* Rank #2 */}
            <Link
              to={r2?.uid ? `/user/${encodeURIComponent(r2.uid)}` : `/leaderboard${tabQuery}`}
              className="rounded-2xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/20 p-2.5 transition-colors min-w-0"
            >
              <div className="flex items-center justify-between gap-1">
                <AvatarDecoration
                  src={r2?.photoUrl}
                  alt={r2?.name || 'Top 2'}
                  decorationId={r2?.activeBorder}
                  bgColor={r2?.profileBgColor}
                  level={r2?.level}
                  isFounder={r2?.role === 'founder' || r2?.uid === '00000'}
                  size="sm"
                >
                  {r2?.isOnline && (
                    <span className="absolute -top-0.5 -right-0.5 z-30 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#2B1220]" />
                  )}
                  <span className="absolute -bottom-1 -right-1 z-30 w-4 h-4 rounded-full bg-emerald-200 text-[#111827] text-[10px] font-black flex items-center justify-center border border-[#2B1220]">
                    2
                  </span>
                </AvatarDecoration>
                {renderMetricBadge(r2, true)}
              </div>
              <div className="flex items-center gap-1 mt-2 min-w-0">
                <p className="text-[11px] sm:text-xs font-extrabold text-white truncate">
                  {r2?.name || '-'}
                </p>
                {(r2?.isPremium || r2?.isVerified || r2?.role === 'founder') && (
                  <VerifiedBadge
                    size="sm"
                    isFounder={r2?.role === 'founder'}
                    badgeLabel={r2?.activeBadge}
                  />
                )}
              </div>
            </Link>

            {/* Rank #3 */}
            <Link
              to={r3?.uid ? `/user/${encodeURIComponent(r3.uid)}` : `/leaderboard${tabQuery}`}
              className="rounded-2xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/20 p-2.5 transition-colors min-w-0"
            >
              <div className="flex items-center justify-between gap-1">
                <AvatarDecoration
                  src={r3?.photoUrl}
                  alt={r3?.name || 'Top 3'}
                  decorationId={r3?.activeBorder}
                  bgColor={r3?.profileBgColor}
                  level={r3?.level}
                  isFounder={r3?.role === 'founder' || r3?.uid === '00000'}
                  size="sm"
                >
                  {r3?.isOnline && (
                    <span className="absolute -top-0.5 -right-0.5 z-30 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#2B1220]" />
                  )}
                  <span className="absolute -bottom-1 -right-1 z-30 w-4 h-4 rounded-full bg-amber-500 text-[#111827] text-[10px] font-black flex items-center justify-center border border-[#2B1220]">
                    3
                  </span>
                </AvatarDecoration>
                {renderMetricBadge(r3, true)}
              </div>
              <div className="flex items-center gap-1 mt-2 min-w-0">
                <p className="text-[11px] sm:text-xs font-extrabold text-white truncate">
                  {r3?.name || '-'}
                </p>
                {(r3?.isPremium || r3?.isVerified || r3?.role === 'founder') && (
                  <VerifiedBadge
                    size="sm"
                    isFounder={r3?.role === 'founder'}
                    badgeLabel={r3?.activeBadge}
                  />
                )}
              </div>
            </Link>
          </div>

          {/* Rank #4 & #5 Compact List Rows with Synced Decorated Avatars */}
          <div className="space-y-2 px-1 pt-0.5">
            {[
              { rank: 4, data: r4 },
              { rank: 5, data: r5 },
            ].map(({ rank, data }) => (
              <Link
                key={rank}
                to={data?.uid ? `/user/${encodeURIComponent(data.uid)}` : `/leaderboard${tabQuery}`}
                className="flex items-center justify-between gap-2 text-xs hover:opacity-95"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="w-3.5 text-[11px] font-extrabold text-pink-200/80 font-mono-tabular shrink-0">
                    {rank}
                  </span>
                  <AvatarDecoration
                    src={data?.photoUrl}
                    alt={data?.name || `Rank ${rank}`}
                    decorationId={data?.activeBorder}
                    bgColor={data?.profileBgColor}
                    level={data?.level}
                    isFounder={data?.role === 'founder' || data?.uid === '00000'}
                    size="xs"
                  >
                    {data?.isOnline && (
                      <span className="absolute -bottom-0.5 -right-0.5 z-30 w-2 h-2 rounded-full bg-emerald-400 ring-1 ring-[#2B1220]" />
                    )}
                  </AvatarDecoration>
                  <span className="text-xs font-bold text-white truncate">
                    {data?.name || '-'}
                  </span>
                  {(data?.isPremium || data?.isVerified || data?.role === 'founder') && (
                    <VerifiedBadge
                      size="sm"
                      isFounder={data?.role === 'founder'}
                      badgeLabel={data?.activeBadge}
                    />
                  )}
                </div>
                {renderMetricBadge(data, true)}
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <Layout>
      <div className="px-3.5 sm:px-6 lg:px-8 pt-2.5 sm:pt-4 max-w-7xl mx-auto">
        {/* MOOPA HERO BANNER (Large Featured Spotlight with Tonton & + Daftar Tonton) */}
        {!loading && effectiveHeroSlides.length > 0 && (
          <MoopaHeroBanner
            slides={effectiveHeroSlides}
            onOpenVip={() => setVipModalOpen(true)}
          />
        )}

        {/* TOP HERO GRID: Compact vertical stack on mobile, balanced 2-column layout on PC */}
        <div className="lg:grid lg:grid-cols-12 lg:gap-4 lg:items-stretch space-y-2.5 lg:space-y-0">
          <div className="lg:col-span-5 flex flex-col gap-2.5 min-w-0">
            {/* 1. TOP USER PROFILE & EXP CARD (Synced 3D Avatar & Real-Time Status) */}
            <section
              aria-label="Profil & Progres EXP"
              className="rounded-2xl bg-[#181A20] border border-white/[0.08] p-3 sm:p-3.5 shadow-md"
            >
          <div className="flex items-center justify-between gap-3">
            <Link to="/profile" className="flex items-center gap-3.5 min-w-0 flex-1 group">
              <AvatarDecoration
                src={user?.photoUrl}
                alt={user?.name || 'ZoneStream'}
                decorationId={user?.activeBorder}
                bgColor={user?.profileBgColor}
                level={user?.level}
                isFounder={isFounder}
                size="md"
              >
                {user && (
                  <span
                    title="Online"
                    className="absolute bottom-0 right-0 z-30 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#181A20]"
                  />
                )}
              </AvatarDecoration>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h1 className="text-[15px] sm:text-base font-extrabold text-white truncate">
                    {user?.name || 'Masuk Akun'}
                  </h1>
                  {hasVipBadge && (
                    <VerifiedBadge
                      size="sm"
                      isFounder={isFounder}
                      badgeLabel={user?.activeBadge}
                    />
                  )}
                  {user?.statusEmoji && (
                    <StatusEmojiBadge statusEmoji={user.statusEmoji} size="xs" />
                  )}
                </div>
                <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#242731] border border-white/[0.06] text-[11px] font-extrabold text-gray-200">
                    <Zap className="w-3 h-3 text-amber-400 fill-amber-400" />
                    <span>Lvl. {isFounder ? '∞' : userLevel}</span>
                  </div>
                  {user && (() => {
                    const dr = computeClientDailyRewardState(user, Date.now());
                    return (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          window.dispatchEvent(new CustomEvent(OPEN_DAILY_REWARD_EVENT));
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold transition-colors ${
                          dr.canClaim
                            ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-sm'
                            : 'bg-amber-500/15 border border-amber-500/30 text-amber-300'
                        }`}
                      >
                        {dr.canClaim ? (
                          <>
                            <Gift className="w-3 h-3" />
                            <span>Klaim Hadiah 24j!</span>
                          </>
                        ) : (
                          <>
                            <Flame className="w-3 h-3 text-orange-400 fill-orange-400" />
                            <span>Streak {dr.activeStreak} Hari</span>
                          </>
                        )}
                      </button>
                    );
                  })()}
                  <AdPassBadge compact />
                </div>
              </div>
            </Link>

            <NotificationBell compact />
          </div>

          {user && (
            <div className="mt-2 flex items-center gap-2 flex-wrap">
              <RewardedAdButton compact />
            </div>
          )}

          {/* EXP Progress Row */}
          <div className="mt-2.5 flex items-center gap-2.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#9CA3AF] shrink-0">
              EXP
            </span>
            <div className="flex-1 h-2 rounded-full bg-[#252833] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#E5E7EB] transition-all duration-500"
                style={{ width: `${expProgressPct}%` }}
              />
            </div>
            <span className="text-[11px] font-extrabold text-gray-200 font-mono-tabular shrink-0">
              {isFounder
                ? `${formatDotNumber(currentExp)} / MAX`
                : `${formatDotNumber(currentExp)} / ${formatDotNumber(nextLevelExp)}`}
            </span>
          </div>
        </section>

            {/* 2. FULL-WIDTH SEARCH BAR (Clean on mobile; desktop also has header search) */}
            <section className="lg:hidden">
              <HeaderSearch
                className="w-full"
                placeholder="Cari Anime Di Sini"
                dropdownClassName="left-0 right-0"
              />
            </section>

            {/* 4. SLEEK SINGLE-ROW PREMIUM BANNER (Pinned inside left column on PC) */}
            <Link
              to="/profile"
              className="hidden lg:flex mt-auto rounded-2xl bg-gradient-to-r from-[#162032] via-[#1B2B44] to-[#1F3454] border border-sky-400/20 p-3.5 items-center justify-between gap-3 shadow-md hover:border-sky-400/40 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <span className="px-3 py-1.5 rounded-xl bg-[#2E90FA] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 shadow-sm">
                  <Crown className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                  <span>Premium</span>
                </span>
                <span className="text-xs sm:text-sm font-semibold text-gray-100 truncate">
                  {isPremium
                    ? 'Status VIP Aktif — Bebas iklan & 2x EXP'
                    : 'Mulai Rp12.000, tanpa iklan'}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-sky-300 shrink-0" />
            </Link>
          </div>

          {/* 3. FEATURED 5-SLIDE REAL-TIME TOP RANKING & SPOTLIGHT CAROUSEL */}
          <section aria-label="Peringkat & Sorotan Real-Time" className="lg:col-span-7 min-w-0">
          {widgetSlide === 0 && (
            <div className="rounded-2xl bg-gradient-to-br from-[#611F3A] via-[#3E1629] to-[#23101B] border border-pink-300/25 p-3 sm:p-3.5 shadow-xl relative overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <Link
                  to="/leaderboard"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold tracking-wider text-pink-100 uppercase hover:text-white"
                >
                  <Heart className="w-4 h-4 text-[#FF6B8B] fill-[#FF6B8B]" />
                  <span>TOP CHARISMA</span>
                  <ChevronRight className="w-4 h-4 text-pink-200/80" />
                </Link>

                <div className="inline-flex items-center gap-1 bg-black/25 p-0.5 rounded-full border border-white/10">
                  {(['ALL', '30D', '7D'] as const).map((period) => {
                    const active = charismaPeriod === period;
                    return (
                      <button
                        key={period}
                        type="button"
                        onClick={() => setCharismaPeriod(period)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold transition-colors ${
                          active
                            ? 'bg-[#FF7597] text-[#220D17] shadow-sm'
                            : 'text-pink-100/80 hover:text-white'
                        }`}
                      >
                        {period}
                      </button>
                    );
                  })}
                </div>
              </div>

              {renderTop5BentoGrid(topCharismaUsers, 'charisma', '')}
            </div>
          )}

          {widgetSlide === 1 && (
            <div className="rounded-[24px] bg-gradient-to-br from-[#4A2511] via-[#2F180D] to-[#1A100B] border border-amber-400/25 p-3.5 sm:p-4 shadow-xl relative overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <Link
                  to="/leaderboard?tab=levels"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold tracking-wider text-amber-200 uppercase hover:text-white"
                >
                  <Crown className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span>TOP LEVEL KOMUNITAS</span>
                  <ChevronRight className="w-4 h-4 text-amber-200/80" />
                </Link>
                <Link
                  to="/leaderboard?tab=levels"
                  className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[11px] font-extrabold"
                >
                  Real-Time
                </Link>
              </div>

              {renderTop5BentoGrid(topLevelUsers, 'level', '?tab=levels')}
            </div>
          )}

          {widgetSlide === 2 && (
            <div className="rounded-[24px] bg-gradient-to-br from-[#13334C] via-[#0F2336] to-[#0B1622] border border-cyan-400/25 p-3.5 sm:p-4 shadow-xl relative overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <Link
                  to="/leaderboard?tab=watchtime"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold tracking-wider text-cyan-200 uppercase hover:text-white"
                >
                  <Clock className="w-4 h-4 text-cyan-400" />
                  <span>TOP PENONTON AKTIF</span>
                  <ChevronRight className="w-4 h-4 text-cyan-200/80" />
                </Link>
                <Link
                  to="/leaderboard?tab=watchtime"
                  className="px-2.5 py-0.5 rounded-full bg-cyan-400/20 text-cyan-300 text-[11px] font-extrabold"
                >
                  Lihat Semua
                </Link>
              </div>

              {renderTop5BentoGrid(topWatchUsers, 'watchtime', '?tab=watchtime')}
            </div>
          )}

          {widgetSlide === 3 && (
            <div className="rounded-[24px] bg-gradient-to-br from-[#2E1E4F] via-[#1E1636] to-[#131022] border border-amber-400/25 p-3.5 sm:p-4 shadow-xl relative overflow-hidden">
              <div className="flex items-center justify-between gap-2 mb-3">
                <Link
                  to="/leaderboard?tab=clans"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold tracking-wider text-amber-300 uppercase hover:text-white"
                >
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>TOP CLAN KOMUNITAS</span>
                  <ChevronRight className="w-4 h-4 text-amber-200/80" />
                </Link>
                <Link
                  to="/leaderboard?tab=clans"
                  className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[11px] font-extrabold"
                >
                  Semua Klan
                </Link>
              </div>

              {topClans.length === 0 ? (
                <div className="py-8 text-center text-xs text-gray-300">
                  Belum ada klan aktif. Ketuk untuk membuat atau bergabung ke klan!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {topClans.slice(0, 3).map((clan, idx) => {
                    const leaderUser = syncedUsers.find((u) => u.uid === clan.leaderUid);
                    return (
                      <Link
                        key={clan.clanId || idx}
                        to="/leaderboard?tab=clans"
                        className="rounded-2xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/15 p-3 flex items-center gap-3 transition-colors"
                      >
                        <AvatarDecoration
                          src={clan.avatarUrl || clan.leaderPhoto || leaderUser?.photoUrl}
                          alt={clan.name}
                          decorationId={leaderUser?.activeBorder || 'dragon-crown'}
                          level={leaderUser?.level || clan.level || 1}
                          isFounder={leaderUser?.role === 'founder'}
                          size="sm"
                        >
                          <span className="absolute -bottom-1 -right-1 z-30 w-4 h-4 rounded-full bg-amber-400 text-black text-[10px] font-black flex items-center justify-center">
                            {idx + 1}
                          </span>
                        </AvatarDecoration>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-extrabold text-white truncate">
                            [{clan.tag}] {clan.name}
                          </p>
                          <p className="text-[11px] font-bold text-amber-300 mt-0.5">
                            Lv.{clan.level || 1} · ♥ {formatDotNumber(clan.charisma || 0)}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {widgetSlide === 4 && (
            (() => {
              const slideItem = heroSlides[0] || latestEpisodes[0];
              if (!slideItem) {
                return (
                  <div className="h-[196px] rounded-[24px] bg-[#181A20] border border-white/[0.08] flex items-center justify-center text-xs text-gray-400">
                    Memuat sorotan anime...
                  </div>
                );
              }
              return (
                <Link
                  to={`/detail/${slideItem.type}/${encodeURIComponent(slideItem.id)}`}
                  className="block relative h-[196px] sm:h-[220px] rounded-[24px] overflow-hidden bg-[#181A20] border border-white/15 shadow-xl group"
                >
                  <ResilientPosterImage
                    src={(slideItem as HeroSlide).backdrop || slideItem.poster}
                    alt={slideItem.title}
                    mediaId={slideItem.id}
                    mediaType={slideItem.type}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/15" />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-xl bg-[#2E90FA] text-white text-[11px] font-extrabold">
                      Sorotan Utama
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-black/65 text-amber-400 text-[11px] font-extrabold inline-flex items-center gap-1 font-mono-tabular">
                      <Star className="w-3 h-3 fill-current" />
                      {slideItem.rating || '8.5'}
                    </span>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-sky-300 uppercase">
                        {slideItem.type === 'donghua' ? 'Donghua' : 'Anime'} ·{' '}
                        {slideItem.episodeLabel || 'Episode Baru'}
                      </p>
                      <h3 className="text-sm sm:text-base font-extrabold text-white truncate mt-0.5">
                        {slideItem.title}
                      </h3>
                    </div>
                    <span className="px-3.5 py-2 rounded-xl bg-[#2E90FA] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0">
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Tonton</span>
                    </span>
                  </div>
                </Link>
              );
            })()
          )}

          {/* 5 Carousel Pagination Dots */}
          <div className="flex items-center justify-center gap-2 mt-2.5">
            {[0, 1, 2, 3, 4].map((idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setWidgetSlide(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`w-2 h-2 rounded-full transition-all ${
                  widgetSlide === idx ? 'bg-[#2E90FA] scale-110' : 'bg-[#4B5563]/60 hover:bg-gray-400'
                }`}
              />
            ))}
          </div>
          </section>
        </div>

        {/* 4. SLEEK SINGLE-ROW PREMIUM BANNER (Mobile only; shown in hero split on PC) */}
        <Link
          to="/profile"
          className="lg:hidden mt-3 rounded-2xl bg-gradient-to-r from-[#162032] via-[#1B2B44] to-[#1F3454] border border-sky-400/20 p-2.5 sm:p-3 flex items-center justify-between gap-3 shadow-md hover:border-sky-400/40 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span className="px-3 py-1.5 rounded-xl bg-[#2E90FA] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 shadow-sm">
              <Crown className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
              <span>Premium</span>
            </span>
            <span className="text-xs sm:text-sm font-semibold text-gray-100 truncate">
              {isPremium
                ? 'Status VIP Aktif — Bebas iklan & 2x EXP'
                : 'Mulai Rp12.000, tanpa iklan'}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-sky-300 shrink-0" />
        </Link>

        {/* 5. LANJUT NONTON (Continue Watching from local session history) */}
        <section aria-label="Lanjut Nonton" className="mt-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-baseline gap-2 min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                Lanjut Nonton
              </h2>
              {continueWatchingItems.length > 0 && (
                <span className="text-xs font-semibold text-gray-400 font-mono-tabular shrink-0">
                  {continueWatchingItems.length} judul
                </span>
              )}
            </div>
            <Link
              to="/library?tab=history"
              className="px-3.5 py-1.5 rounded-full bg-[#181A20] hover:bg-[#22252F] border border-white/[0.09] text-xs font-semibold text-gray-300 inline-flex items-center gap-1 transition-colors shrink-0"
            >
              <span>Riwayat</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {continueWatchingItems.length === 0 ? (
            <div className="rounded-2xl bg-[#181A20] border border-white/[0.08] px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#E84A18]/15 border border-[#E84A18]/30 flex items-center justify-center shrink-0">
                  <Play className="w-4 h-4 text-[#E84A18] fill-current ml-0.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-white truncate">
                    Belum ada riwayat tontonan di sesi lokal
                  </p>
                  <p className="text-[11px] text-gray-400 truncate">
                    Episode terakhir dan progres tontonanmu akan muncul otomatis di sini.
                  </p>
                </div>
              </div>
              <Link
                to="/catalog"
                className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-semibold text-gray-200 shrink-0 transition-colors"
              >
                Jelajahi
              </Link>
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 snap-x">
              {continueWatchingItems.map((item) => {
                const resolvedPoster = resolveHistoryItemPoster(item);
                const targetUrl = item.episodeId
                  ? `/watch/${item.type}/${encodeURIComponent(item.episodeId)}`
                  : `/detail/${item.type}/${encodeURIComponent(item.id)}`;
                const progressPct = Math.min(100, Math.max(2, Math.round(Number(item.progress) || 0)));
                const epNumLabel = item.episodeNumber
                  ? `Ep ${item.episodeNumber}`
                  : item.episodeTitle || 'Episode 1';
                const cleanEpSubtitle =
                  item.episodeTitle &&
                  item.episodeTitle.toLowerCase() !== item.title.toLowerCase()
                    ? item.episodeTitle
                    : epNumLabel;
                const mediaTypeLabel =
                  item.type === 'donghua' ? 'Donghua' : item.type === 'movie' ? 'Movie' : 'Anime';

                return (
                  <div
                    key={`cw-${item.type}-${item.id}`}
                    className="group relative w-44 sm:w-52 shrink-0 snap-start"
                  >
                    <Link
                      to={targetUrl}
                      state={{
                        backTo: '/',
                        adUnlocked: isPremium || isAdPassActive(),
                        poster: resolvedPoster,
                        seriesTitle: item.title,
                      }}
                      className="block"
                    >
                      <div className="relative aspect-video rounded-xl overflow-hidden bg-[#181A20] border border-white/[0.08] group-hover:border-[#E84A18]/60 transition-colors">
                        <ResilientPosterImage
                          src={resolvedPoster}
                          alt={item.title}
                          mediaId={item.id}
                          mediaType={item.type}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />

                        {/* Contrast scrim for legible episode metadata & progress overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/10 pointer-events-none" />

                        {/* Center play indicator (opaque scrim instead of per-card blur) */}
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="w-9 h-9 rounded-full bg-black/65 border border-white/25 flex items-center justify-center opacity-85 group-hover:opacity-100 group-hover:bg-[#E84A18] group-hover:border-[#E84A18] transition-colors">
                            <Play className="w-4 h-4 text-white fill-current ml-0.5" />
                          </div>
                        </div>

                        {/* Last watched episode + progress overlay above the bar */}
                        <div className="absolute inset-x-0 bottom-2 px-2.5 flex items-center justify-between gap-2 pointer-events-none">
                          <span className="text-[11px] font-extrabold text-white drop-shadow truncate">
                            {epNumLabel}
                          </span>
                          <span className="text-[10px] font-bold text-gray-200 font-mono-tabular shrink-0 drop-shadow">
                            {progressPct}%
                          </span>
                        </div>

                        {/* Progress bar overlay pinned to poster bottom edge */}
                        <div
                          role="progressbar"
                          aria-label={`Progress menonton ${item.title} ${epNumLabel}`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={progressPct}
                          className="absolute inset-x-0 bottom-0 h-1.5 bg-white/20 overflow-hidden"
                        >
                          <div
                            className="h-full bg-gradient-to-r from-[#E84A18] to-[#FF7A45] transition-all duration-300"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-1.5 px-0.5">
                        <h3 className="text-xs font-bold text-gray-100 truncate group-hover:text-white transition-colors">
                          {item.title}
                        </h3>
                        <p className="text-[11px] text-gray-400 truncate mt-0.5">
                          {mediaTypeLabel} · {cleanEpSubtitle}
                        </p>
                      </div>
                    </Link>

                    {/* Remove from local Continue Watching session */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        removeLocalHistoryItem(item.id, item.type);
                      }}
                      title="Hapus dari Continue Watching"
                      aria-label={`Hapus ${item.title} dari Continue Watching`}
                      className="absolute top-1.5 right-1.5 z-10 w-7 h-7 rounded-full bg-black/65 hover:bg-black/90 border border-white/15 text-gray-200 hover:text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 6. COMPACT SINGLE-LINE GLOBAL CHAT BAR + ZONEBOT AI SHORTCUT */}
        <div className="mt-4 flex items-center gap-2">
          <Link
            to={user ? '/chat?global=1' : '/profile'}
            className="flex-1 min-w-0 rounded-2xl bg-[#181A20] hover:bg-[#1E2129] border border-white/[0.08] p-2.5 flex items-center justify-between gap-2.5 transition-colors"
          >
            <span className="px-2.5 py-1 rounded-xl bg-[#1E293B] text-sky-400 text-xs font-bold inline-flex items-center gap-1.5 shrink-0">
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Global</span>
            </span>

            <div className="flex items-center gap-2 min-w-0 flex-1">
              {(() => {
                const senderUser = syncedUsers.find((u) => u.uid === latestGlobalMsg?.senderUid);
                return (
                  <AvatarDecoration
                    src={latestGlobalMsg?.senderPhoto || senderUser?.photoUrl}
                    alt={latestGlobalMsg?.senderName || 'Global'}
                    decorationId={latestGlobalMsg?.senderBorder || senderUser?.activeBorder}
                    level={latestGlobalMsg?.senderLevel || senderUser?.level || 1}
                    isFounder={
                      latestGlobalMsg?.senderRole === 'founder' || senderUser?.role === 'founder'
                    }
                    size="xs"
                  />
                );
              })()}
              <p className="text-xs text-gray-200 truncate">
                <strong className="font-bold text-white">
                  {latestGlobalMsg?.senderName || 'Komunitas ZoneStream'}:
                </strong>{' '}
                <span>
                  {latestGlobalMsg?.text || 'Ngobrol & mabar bareng member lainnya di sini...'}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center font-mono-tabular">
                {globalMsgCount}
              </span>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </div>
          </Link>
        </div>

        {/* 7. MEDIA NAVIGATION HUB (Pemisah Kategori agar Beranda Rapi & Ringan di HP) */}
        <section className="mt-5">
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-[#14161D] border border-white/[0.08] overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setHomeViewTab('all')}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 ${
                homeViewTab === 'all'
                  ? 'bg-[#2E90FA] text-white shadow-sm'
                  : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Update Terbaru</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono-tabular ${
                  homeViewTab === 'all' ? 'bg-white/20 text-white' : 'bg-white/[0.08] text-gray-400'
                }`}
              >
                {displayedEpisodes.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setHomeViewTab('donghua')}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 ${
                homeViewTab === 'donghua'
                  ? 'bg-[#2E90FA] text-white shadow-sm'
                  : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>Donghua Populer</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono-tabular ${
                  homeViewTab === 'donghua'
                    ? 'bg-white/20 text-white'
                    : 'bg-white/[0.08] text-gray-400'
                }`}
              >
                {donghuaList.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setHomeViewTab('anime')}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 ${
                homeViewTab === 'anime'
                  ? 'bg-[#2E90FA] text-white shadow-sm'
                  : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Anime Pilihan</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono-tabular ${
                  homeViewTab === 'anime' ? 'bg-white/20 text-white' : 'bg-white/[0.08] text-gray-400'
                }`}
              >
                {animeList.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setHomeViewTab('movie')}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 ${
                homeViewTab === 'movie'
                  ? 'bg-[#2E90FA] text-white shadow-sm'
                  : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Film</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono-tabular ${
                  homeViewTab === 'movie' ? 'bg-white/20 text-white' : 'bg-white/[0.08] text-gray-400'
                }`}
              >
                {moviesList.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setHomeViewTab('schedule')}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 ${
                homeViewTab === 'schedule'
                  ? 'bg-[#2E90FA] text-white shadow-sm'
                  : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Jadwal Hari Ini</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono-tabular ${
                  homeViewTab === 'schedule'
                    ? 'bg-white/20 text-white'
                    : 'bg-white/[0.08] text-gray-400'
                }`}
              >
                {todaySchedule.length || getTodayIndonesianDay()}
              </span>
            </button>
          </div>
        </section>

        {/* 8. MAIN CONTENT TABS */}
        {homeViewTab === 'all' && (
          <>
            {/* 8A. NEW UPDATE ANIME (Ringkas & Rapi, Dapat Diperluas) */}
            <section className="mt-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                    New Update Anime
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-white/[0.06] text-gray-400 text-[11px] font-bold">
                    {displayedEpisodes.length} Rilis
                  </span>
                  <button
                    type="button"
                    onClick={() => void loadHome(true)}
                    title="Perbarui Episode"
                    className="w-7 h-7 rounded-full bg-[#181A20] hover:bg-[#22252F] border border-white/[0.08] text-gray-300 flex items-center justify-center shrink-0"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${syncingFeed ? 'animate-spin text-[#2E90FA]' : ''}`}
                    />
                  </button>
                </div>
                <Link
                  to="/schedule"
                  className="px-3 py-1.5 rounded-full bg-[#181A20] hover:bg-[#22252F] border border-white/[0.09] text-xs font-semibold text-gray-300 inline-flex items-center gap-1 transition-colors shrink-0"
                >
                  <span>Lihat Jadwal</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* Clean Compact Genre Filter Pills */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3">
                {GENRE_FILTERS.map((g) => {
                  const selected = activeGenre === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => void handleGenreSelect(g.id)}
                      className={`h-8 px-3.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                        selected
                          ? 'bg-[#2E90FA] text-white shadow-sm'
                          : 'bg-[#181A20] hover:bg-[#22252F] text-gray-300 border border-white/[0.08]'
                      }`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>

              {loading || genreLoading ? (
                <MediaGridSkeleton count={9} label="Memuat update terbaru..." />
              ) : (
                <>
                  <div className="grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
                    {displayedEpisodes
                      .slice(0, isExpandedLatest ? 24 : 9)
                      .map((item, idx) => (
                        <MediaCard key={`latest-${item.type}-${item.id}-${idx}`} item={item} />
                      ))}
                  </div>

                  {/* Expand / Collapse & Catalog Actions */}
                  <div className="mt-3.5 flex flex-col sm:flex-row items-center justify-center gap-2">
                    {displayedEpisodes.length > 9 && (
                      <button
                        type="button"
                        onClick={() => setIsExpandedLatest((prev) => !prev)}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-[#181A20] hover:bg-[#22252F] border border-white/[0.1] text-xs font-bold text-gray-200 hover:text-white inline-flex items-center justify-center gap-2 transition-all shadow-sm active:scale-98"
                      >
                        <span>
                          {isExpandedLatest
                            ? 'Tampilkan Lebih Ringkas (9 Episode)'
                            : `Tampilkan Semua Update (${Math.min(24, displayedEpisodes.length)} Episode)`}
                        </span>
                        {isExpandedLatest ? (
                          <ChevronUp className="w-4 h-4 text-sky-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-sky-400" />
                        )}
                      </button>
                    )}
                    <Link
                      to="/catalog"
                      className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-gradient-to-r from-sky-600/25 to-blue-600/25 hover:from-sky-600/35 hover:to-blue-600/35 border border-sky-400/30 text-xs font-bold text-sky-300 hover:text-white inline-flex items-center justify-center gap-2 transition-all shadow-sm"
                    >
                      <span>Buka Katalog Lengkap</span>
                      <ChevronRight className="w-4 h-4" />
                    </Link>
                  </div>
                </>
              )}
            </section>

            {/* 8A-2. REKOMENDASI UNTUK KAMU (Personalized from Watch History) */}
            {!loading && recommendedForYou.length > 0 && activeGenre === 'all' && (
              <section className="cv-auto mt-7">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                      Untuk Kamu
                    </h2>
                    <span className="text-[11px] font-medium text-gray-400 truncate hidden sm:inline">
                      · Berdasarkan riwayat tontonanmu
                    </span>
                  </div>
                  <Link
                    to="/quiz"
                    className="px-3 py-1.5 rounded-full bg-[#181A20] hover:bg-[#22252F] border border-white/[0.09] text-xs font-semibold text-amber-300 inline-flex items-center gap-1 transition-colors shrink-0"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Kuis Wibu</span>
                  </Link>
                </div>

                <div className="flex gap-2.5 sm:gap-3.5 overflow-x-auto no-scrollbar pb-2 pt-0.5 snap-x scroll-smooth">
                  {recommendedForYou.map((item, idx) => (
                    <div
                      key={`rec-${item.type}-${item.id}-${idx}`}
                      className="w-[114px] sm:w-[136px] md:w-[150px] shrink-0 snap-start"
                    >
                      <MediaCard item={item} />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 8A-3. SEDANG TREN (Moopa-style Horizontal Carousel sorted by Rating) */}
            {!loading && trendingList.length > 0 && activeGenre === 'all' && (
              <MediaShelfSection
                title="Sedang Tren"
                countLabel={`${trendingList.length} Populer`}
                badgeClassName="bg-rose-500/15 text-rose-300 border-rose-500/20"
                items={trendingList}
                maxItems={12}
                viewAllTo="/catalog?sort=rating"
                displayMode={trendingDisplayMode}
                onChangeDisplayMode={setTrendingDisplayMode}
                keyPrefix="tr"
              />
            )}

            {/* 8A-4. GENRE POPULER (Quick Browse Links inspired by Moopa Top Genres) */}
            {activeGenre === 'all' && (
              <section aria-label="Genre Populer" className="mt-6">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <h2 className="text-sm sm:text-base font-extrabold text-white">
                    Genre Populer
                  </h2>
                  <Link
                    to="/catalog"
                    className="text-xs font-semibold text-sky-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>Semua Genre</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {TOP_GENRE_LINKS.map((g) => (
                    <Link
                      key={g.id}
                      to={`/catalog?genre=${encodeURIComponent(g.id)}`}
                      className="min-h-[36px] px-3.5 rounded-xl bg-[#181A20] hover:bg-[#E84A18]/15 border border-white/[0.08] hover:border-[#E84A18]/50 text-xs font-bold text-gray-200 hover:text-white inline-flex items-center whitespace-nowrap shrink-0 transition-colors"
                    >
                      {g.label}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* 8B. DONGHUA POPULER (Shelf Rel Horizontal & Grid Toggle) */}
            {!loading && donghuaList.length > 0 && activeGenre === 'all' && (
              <MediaShelfSection
                title="Donghua Populer"
                countLabel={`${donghuaList.length} Judul`}
                badgeClassName="bg-emerald-500/15 text-emerald-400 border-emerald-500/20"
                items={donghuaList}
                maxItems={12}
                viewAllTo="/catalog?type=donghua"
                displayMode={donghuaDisplayMode}
                onChangeDisplayMode={setDonghuaDisplayMode}
                keyPrefix="dh"
              />
            )}

            {/* 8C. KOLEKSI ANIME PILIHAN (Shelf Rel Horizontal & Grid Toggle) */}
            {!loading && animeList.length > 0 && activeGenre === 'all' && (
              <MediaShelfSection
                title="Koleksi Anime Pilihan"
                countLabel={`${animeList.length} Judul`}
                badgeClassName="bg-indigo-500/15 text-indigo-400 border-indigo-500/20"
                items={animeList}
                maxItems={12}
                viewAllTo="/catalog?type=anime"
                displayMode={animeDisplayMode}
                onChangeDisplayMode={setAnimeDisplayMode}
                keyPrefix="an"
                extraMarginClassName="mt-7 mb-4"
              />
            )}

            {/* 8C-2. FILM DUNIA FULL HD (Shelf Rel Horizontal & Grid Toggle) */}
            {!loading && moviesList.length > 0 && activeGenre === 'all' && (
              <MediaShelfSection
                title="Film Full HD"
                countLabel={`${moviesList.length} Film`}
                badgeClassName="bg-amber-500/15 text-amber-400 border-amber-500/20"
                items={moviesList}
                maxItems={24}
                viewAllTo="/catalog?type=movie"
                displayMode={movieDisplayMode}
                onChangeDisplayMode={setMovieDisplayMode}
                keyPrefix="mv"
                extraMarginClassName="mt-7 mb-4"
              />
            )}
          </>
        )}

        {/* 8D. TAB VIEW: DONGHUA KHUSUS */}
        {homeViewTab === 'donghua' && (
          <section className="mt-4 mb-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  Katalog Donghua Populer & Terbaru
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                  {donghuaList.length} Judul
                </span>
              </div>
              <Link
                to="/catalog?type=donghua"
                className="px-3 py-1.5 rounded-full bg-[#2E90FA] text-xs font-bold text-white inline-flex items-center gap-1 transition-colors"
              >
                <span>Filter Lengkap</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
              {donghuaList.map((item, idx) => (
                <MediaCard key={`donghua-tab-${item.id}-${idx}`} item={item} />
              ))}
            </div>
          </section>
        )}

        {/* 8E. TAB VIEW: ANIME KHUSUS */}
        {homeViewTab === 'anime' && (
          <section className="mt-4 mb-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  Koleksi Anime Pilihan Terpopuler
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold">
                  {animeList.length} Judul
                </span>
              </div>
              <Link
                to="/catalog?type=anime"
                className="px-3 py-1.5 rounded-full bg-[#2E90FA] text-xs font-bold text-white inline-flex items-center gap-1 transition-colors"
              >
                <span>Filter Lengkap</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
              {animeList.map((item, idx) => (
                <MediaCard key={`anime-tab-${item.id}-${idx}`} item={item} />
              ))}
            </div>
          </section>
        )}

        {/* 8E-2. TAB VIEW: FILM DUNIA KHUSUS */}
        {homeViewTab === 'movie' && (
          <section className="mt-4 mb-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  Film Terbaru &amp; Populer (Full HD)
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold">
                  {moviesList.length} Film
                </span>
              </div>
              <Link
                to="/catalog?type=movie"
                className="px-3 py-1.5 rounded-full bg-[#2E90FA] text-xs font-bold text-white inline-flex items-center gap-1 transition-colors"
              >
                <span>Jelajahi Genre Film</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
              {moviesList.map((item, idx) => (
                <MediaCard key={`movie-tab-${item.id}-${idx}`} item={item} />
              ))}
            </div>
          </section>
        )}

        {/* 8F. TAB VIEW: JADWAL TAYANG HARI INI */}
        {homeViewTab === 'schedule' && (
          <section className="mt-4 mb-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  Jadwal Tayang Hari {getTodayIndonesianDay()}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-xs font-bold">
                  {todaySchedule.length} Rilis
                </span>
              </div>
              <Link
                to="/schedule"
                className="px-3 py-1.5 rounded-full bg-[#2E90FA] text-xs font-bold text-white inline-flex items-center gap-1 transition-colors"
              >
                <span>Jadwal 7 Hari</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {todaySchedule.length === 0 ? (
              <div className="rounded-2xl bg-[#181A20] border border-white/[0.08] p-8 text-center">
                <Clock className="w-8 h-8 text-gray-500 mx-auto mb-2" />
                <p className="text-sm font-semibold text-gray-300">
                  Tidak ada jadwal rilis baru untuk hari ini.
                </p>
                <Link
                  to="/schedule"
                  className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.12] text-xs font-bold text-white transition-colors"
                >
                  Lihat Jadwal Hari Lainnya
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
                {todaySchedule.map((item, idx) => (
                  <MediaCard key={`sched-tab-${item.id}-${idx}`} item={item} />
                ))}
              </div>
            )}
          </section>
        )}
      </div>
      <DokuCheckoutModal
        open={vipModalOpen}
        onClose={() => setVipModalOpen(false)}
      />
    </Layout>
  );
}
