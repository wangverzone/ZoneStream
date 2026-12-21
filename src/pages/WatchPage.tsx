import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import type { ErrorData as HlsErrorData } from 'hls.js';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crown,
  Download,
  ExternalLink,
  FastForward,
  Flag,
  Flame,
  Gauge,
  Globe,
  Keyboard,
  Layers,
  Lightbulb,
  Maximize2,
  Minimize2,
  PictureInPicture2,
  RefreshCw,
  Server,
  SlidersHorizontal,
  Sparkles,
  Subtitles,
  Timer,
  Radio,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import {
  DanmakuControlBar,
  DanmakuVideoOverlay,
  useEpisodeDanmaku,
} from '../components/DanmakuOverlay';
import { AdsterraBanner300x250 } from '../components/AdsterraAds';
import { InStreamPreRollAd } from '../components/watch/InStreamPreRollAd';
import { DokuCheckoutModal } from '../components/DokuCheckoutModal';
import { CountryFlagBadge } from '../components/CountryFlag';
import {
  StreamDiagnosticsOverlay,
  type CdnLatencyProbeResult,
  type DiagnosticEventLevel,
  type StreamDiagnosticEvent,
} from '../components/StreamDiagnosticsOverlay';
import { useAuth } from '../context/AuthContext';
import {
  APP_LANGUAGES,
  UI_TRANSLATIONS,
  buildWebVttDataUrl,
  useAppLanguage,
} from '../utils/language';
import { resolveApiUrl } from '../utils/apiBase';
import { resolveFallbackPosterUrl } from '../components/MediaCard';
import {
  getStreamCacheStatus,
  precacheStreamForOffline,
  subscribeStreamPrecacheProgress,
} from '../utils/streamOfflineCache';
import {
  formatBitrate,
  type HlsQualityLevel,
  type ResolutionOption,
} from '../components/QualitySelectorDrawer';
import { PlayerGestureLayer } from '../components/PlayerGestureLayer';
import { NextEpisodeCountdownCard, SkipIntroButton } from '../components/NextEpisodeOverlay';
import {
  KeyboardShortcutsModal,
  SleepTimerButton,
  type SleepTimerMode,
} from '../components/WatchUtilityControls';
import {
  AD_PASS_UPDATED_EVENT,
  getAdPassRemainingLabel,
  getAdPassRemainingMs,
  isAdPassActive,
} from '../utils/adPass';
import {
  WATCHED_EPISODES_EVENT,
  getWatchedEpisodeSet,
  markEpisodeWatched,
} from '../utils/watchedEpisodes';
import { SectionErrorBoundary } from '../components/SectionErrorBoundary';
import { WatchEpisodeSidebar } from '../components/watch/WatchEpisodeSidebar';
import { ReportStreamModal } from '../components/watch/ReportStreamModal';
import { upsertOfflineEpisode } from '../utils/offlineLibrary';

const WatchPartySidebar = lazy(() =>
  import('../components/WatchPartySidebar').then((m) => ({ default: m.WatchPartySidebar }))
);
const CommentSection = lazy(() =>
  import('../components/CommentSection').then((m) => ({ default: m.CommentSection }))
);
const QualitySelectorDrawer = lazy(() =>
  import('../components/QualitySelectorDrawer').then((m) => ({ default: m.QualitySelectorDrawer }))
);
const SubtitleSettingsPanel = lazy(() =>
  import('../components/SubtitleSettingsPanel').then((m) => ({ default: m.SubtitleSettingsPanel }))
);
import {
  PLAYBACK_SPEEDS,
  SUBTITLE_FONT_SIZE_MAP,
  loadPlayerPreferences,
  resetPlayerPreferences,
  savePlayerPreferences,
  type PlayerPreferences,
  type SubtitleStylePrefs,
} from '../utils/playerPreferences';
import {
  HLS_HARD_CAP_MS,
  HLS_IDLE_TIMEOUT_MS,
  MIDROLL_INTERVAL_SECONDS,
  REBUFFER_SWITCH_THRESHOLD_MS,
  STREAM_LOAD_TIMEOUT_MS,
  describeMediaError,
  detectStreamKind,
  formatCountdown,
  getServerKey,
  is1080pServer,
  isDirectMp4File,
  isFrameBlockedHost,
  isHlsStream,
  recordServerFailure,
  recordServerSuccess,
  scoreServerQuality,
  type PlaybackErrorCategory,
  type PlaybackErrorDetails,
} from '../utils/streamHelpers';
import type { EpisodeStreamData, StreamServer, WatchHistoryReward } from '../types';

export function WatchPage() {
  const { type = 'donghua', episodeId = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    user,
    isPremium,
    loading: authLoading,
    recordWatchHistory,
    updateWatchProgress,
    recordWatchDuration,
    toggleEpisodeBookmark,
    getLocalHistory,
    getLocalEpisodeBookmarks,
  } = useAuth();
  const { lang, subLang, changeSubtitle } = useAppLanguage();
  const t = UI_TRANSLATIONS[lang] || UI_TRANSLATIONS.id;

  const episodeBookmarks = getLocalEpisodeBookmarks();
  const isEpisodeBookmarked = episodeBookmarks.some((b) => b.episodeId === episodeId);

  const handleToggleEpisodeBookmark = async () => {
    const seriesTitle = stream?.seriesTitle || navState?.seriesTitle || stream?.title || 'Video';
    const seriesId = stream?.seriesId || episodeId;
    const posterUrl = stream?.poster || navState?.poster || '';
    const epNumber = stream?.episodeNumber || '1';

    await toggleEpisodeBookmark({
      id: seriesId,
      type: type === 'donghua' ? 'donghua' : type === 'movie' ? 'movie' : 'anime',
      title: seriesTitle,
      poster: posterUrl,
      episodeId: episodeId,
      episodeTitle:
        stream?.title || (type === 'movie' ? 'Full Movie HD' : `Episode ${epNumber}`),
      episodeNumber: String(epNumber),
    });
  };

  const navState =
    (location.state as {
      adUnlocked?: boolean;
      backTo?: string;
      poster?: string;
      seriesTitle?: string;
    } | null) || null;
  const alreadyUnlockedByNav = Boolean(navState?.adUnlocked);
  const safeBackTo =
    navState?.backTo && !navState.backTo.startsWith('/watch') ? navState.backTo : '/';

  const [stream, setStream] = useState<EpisodeStreamData | null>(null);
  const [activeUrl, setActiveUrl] = useState('');
  const [activeStreamType, setActiveStreamType] = useState<'mp4' | 'hls' | 'embed'>('embed');
  const [activeServerName, setActiveServerName] = useState('');
  const [activeServerQuality, setActiveServerQuality] = useState('');
  const [switchingMirror, setSwitchingMirror] = useState(false);
  const [fetchingMirrorSource, setFetchingMirrorSource] = useState(false);
  const [qualityDrawerOpen, setQualityDrawerOpen] = useState(false);
  const [selectedResolution, setSelectedResolution] = useState<ResolutionOption>(
    () => loadPlayerPreferences().defaultQuality
  );
  const [hlsLevels, setHlsLevels] = useState<HlsQualityLevel[]>([]);
  const [activeHlsLevelIndex, setActiveHlsLevelIndex] = useState<number>(-1);
  const [autoSwitchNotice, setAutoSwitchNotice] = useState<string | null>(null);
  const [allSourcesExhausted, setAllSourcesExhausted] = useState(false);
  const [diagnosticEvents, setDiagnosticEvents] = useState<StreamDiagnosticEvent[]>([]);
  const [failedServersCount, setFailedServersCount] = useState(0);
  const [failedServerKeys, setFailedServerKeys] = useState<string[]>([]);
  const [hlsLevelLabel, setHlsLevelLabel] = useState('-');
  const [hlsBandwidthKbps, setHlsBandwidthKbps] = useState(0);
  const [measuredThroughputKbps, setMeasuredThroughputKbps] = useState(0);
  const [streamRttMs, setStreamRttMs] = useState<number | null>(null);
  const [streamAvgRttMs, setStreamAvgRttMs] = useState<number | null>(null);
  const [lastRttSource, setLastRttSource] = useState<string>('-');
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [connectionType, setConnectionType] = useState<string>('unknown');
  const [downlinkMbps, setDownlinkMbps] = useState<number | null>(null);
  const [isRebuffering, setIsRebuffering] = useState(false);
  const [rebufferingElapsedMs, setRebufferingElapsedMs] = useState(0);
  const [rebufferSwitchCount, setRebufferSwitchCount] = useState(0);
  const [nearestCdnSummary, setNearestCdnSummary] = useState('');
  const [cdnProbes, setCdnProbes] = useState<CdnLatencyProbeResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [offlineCaching, setOfflineCaching] = useState(false);
  const [offlineManifestCached, setOfflineManifestCached] = useState(false);
  const [offlineCachedSegments, setOfflineCachedSegments] = useState(0);
  const [offlineTargetSegments, setOfflineTargetSegments] = useState(0);
  const [adUnlocked, setAdUnlocked] = useState(
    isPremium || alreadyUnlockedByNav || isAdPassActive()
  );
  const [adPassLabel, setAdPassLabel] = useState(() => getAdPassRemainingLabel());
  const [adPassExpiringSoon, setAdPassExpiringSoon] = useState(() => {
    const ms = getAdPassRemainingMs();
    return ms > 0 && ms <= 5 * 60 * 1000;
  });
  const [, setNextAdSeconds] = useState(MIDROLL_INTERVAL_SECONDS);
  const [sleepMode, setSleepMode] = useState<SleepTimerMode>('off');
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);
  const [lightsOff, setLightsOff] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [vipModalOpen, setVipModalOpen] = useState(false);
  const [resumeToastSec, setResumeToastSec] = useState<number | null>(null);
  const [watchedSet, setWatchedSet] = useState<Set<string>>(() => getWatchedEpisodeSet());
  const [episodeProgressPct, setEpisodeProgressPct] = useState(0);
  const [embedElapsedSec, setEmbedElapsedSec] = useState(0);
  const embedElapsedRef = useRef<number>(0);
  const [reward, setReward] = useState<WatchHistoryReward | null>(null);
  const [playerPrefs, setPlayerPrefs] = useState<PlayerPreferences>(() => loadPlayerPreferences());
  const [subtitlePanelOpen, setSubtitlePanelOpen] = useState(false);
  const [playerBrightness, setPlayerBrightness] = useState(1);
  const [probingLatency, setProbingLatency] = useState(false);
  const [showSkipIntro, setShowSkipIntro] = useState(false);
  const [nextEpCountdown, setNextEpCountdown] = useState<number | null>(null);
  const [dualCueText, setDualCueText] = useState<{ primary: string; secondary: string }>({
    primary: '',
    secondary: '',
  });
  const [watchPartyVideoTime, setWatchPartyVideoTime] = useState(0);
  const [watchPartyIsPlaying, setWatchPartyIsPlaying] = useState(true);
  const introAutoSkippedRef = useRef(false);
  const nextEpCancelledRef = useRef(false);
  const sleepModeRef = useRef<SleepTimerMode>('off');
  const pipSupported =
    typeof document !== 'undefined' && Boolean(document.pictureInPictureEnabled);

  // Refs for stale-closure-safe error logging and Auto-Switch Source coordination
  const streamRef = useRef<EpisodeStreamData | null>(null);
  const activeServerKeyRef = useRef<string>('');
  const activeServerNameRef = useRef<string>('');
  const activeServerQualityRef = useRef<string>('');
  const activeUrlRef = useRef<string>('');
  const activeStreamTypeRef = useRef<'mp4' | 'hls' | 'embed'>('embed');
  const failedServerKeysRef = useRef<Set<string>>(new Set());
  const mirrorCdnFetchedKeysRef = useRef<Set<string>>(new Set());
  const selectedResolutionRef = useRef<ResolutionOption>(
    loadPlayerPreferences().defaultQuality
  );
  const autoSwitchInProgressRef = useRef<boolean>(false);
  const playbackReadyRef = useRef<boolean>(false);
  const lastNetworkActivityAtRef = useRef<number>(Date.now());
  const rttSamplesRef = useRef<number[]>([]);
  const rebufferingStartedAtRef = useRef<number | null>(null);
  const lastResumeTimeRef = useRef<number>(0);
  const rebufferProbeInFlightRef = useRef<boolean>(false);
  const lastProgressSyncAtRef = useRef<number>(0);

  const recordRttSample = useCallback((elapsedMs: number, sourceLabel: string) => {
    if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return;
    const rounded = Math.max(1, Math.round(elapsedMs));
    const nextSamples = [...rttSamplesRef.current, rounded].slice(-10);
    rttSamplesRef.current = nextSamples;
    const avg = Math.round(nextSamples.reduce((sum, v) => sum + v, 0) / nextSamples.length);
    setStreamRttMs(rounded);
    setStreamAvgRttMs(avg);
    setLastRttSource(sourceLabel);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncNetworkInfo = () => {
      setIsOnline(navigator.onLine);
      const navConn = (
        navigator as unknown as {
          connection?: { effectiveType?: string; downlink?: number; rtt?: number };
        }
      ).connection;
      if (navConn) {
        if (navConn.effectiveType) setConnectionType(navConn.effectiveType);
        if (typeof navConn.downlink === 'number' && Number.isFinite(navConn.downlink)) {
          setDownlinkMbps(navConn.downlink);
        }
        if (
          typeof navConn.rtt === 'number' &&
          navConn.rtt > 0 &&
          rttSamplesRef.current.length === 0
        ) {
          recordRttSample(navConn.rtt, 'NetInfo');
        }
      }
    };

    syncNetworkInfo();
    window.addEventListener('online', syncNetworkInfo);
    window.addEventListener('offline', syncNetworkInfo);
    const navConn = (
      navigator as unknown as {
        connection?: { addEventListener?: (t: string, cb: () => void) => void; removeEventListener?: (t: string, cb: () => void) => void };
      }
    ).connection;
    navConn?.addEventListener?.('change', syncNetworkInfo);

    return () => {
      window.removeEventListener('online', syncNetworkInfo);
      window.removeEventListener('offline', syncNetworkInfo);
      navConn?.removeEventListener?.('change', syncNetworkInfo);
    };
  }, [recordRttSample]);

  const pushDiagnosticEvent = useCallback(
    (entry: {
      level: DiagnosticEventLevel;
      category: string;
      message: string;
      serverName?: string;
      httpStatus?: number;
      code?: string | number;
      url?: string;
    }) => {
      if (!import.meta.env.DEV) return;
      const item: StreamDiagnosticEvent = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        ...entry,
      };
      setDiagnosticEvents((prev) => [item, ...prev].slice(0, 35));
    },
    []
  );

  useEffect(() => {
    streamRef.current = stream;
  }, [stream]);

  useEffect(() => {
    activeServerNameRef.current = activeServerName;
    activeServerQualityRef.current = activeServerQuality;
    activeUrlRef.current = activeUrl;
    activeStreamTypeRef.current = activeStreamType;
  }, [activeServerName, activeServerQuality, activeUrl, activeStreamType]);

  useEffect(() => {
    selectedResolutionRef.current = selectedResolution;
  }, [selectedResolution]);

  const logPlaybackError = useCallback(
    (details: PlaybackErrorDetails) => {
      const payload = {
        timestamp: new Date().toISOString(),
        episodeId,
        mediaType: type,
        category: details.category,
        reason: details.reason,
        serverName: details.serverName ?? activeServerNameRef.current ?? 'unknown',
        serverQuality: details.serverQuality ?? activeServerQualityRef.current ?? '',
        streamType: details.streamType ?? activeStreamTypeRef.current,
        sourceUrl: details.sourceUrl ?? activeUrlRef.current,
        httpStatus: details.httpStatus,
        mediaErrorCode: details.mediaErrorCode,
        mediaErrorLabel: details.mediaErrorLabel,
        networkState: details.networkState,
        readyState: details.readyState,
        hlsErrorType: details.hlsErrorType,
        hlsErrorDetails: details.hlsErrorDetails,
        hlsFatal: details.hlsFatal,
        failedServersCount: failedServerKeysRef.current.size,
        totalServers: streamRef.current?.servers?.length ?? 0,
      };
      console.error('[WatchPage:PlaybackError]', payload, details.rawError ?? '');
      pushDiagnosticEvent({
        level: 'error',
        category: details.category,
        message: details.reason,
        serverName: payload.serverName,
        httpStatus: details.httpStatus,
        code: details.mediaErrorLabel || details.hlsErrorDetails || details.mediaErrorCode,
        url: payload.sourceUrl,
      });
    },
    [episodeId, type, pushDiagnosticEvent]
  );
  const searchParams = new URLSearchParams(location.search);
  const initialNobarOpen = searchParams.get('nobar') === '1' || Boolean(searchParams.get('room'));
  const customRoomId = searchParams.get('room') || undefined;
  const [showWatchParty, setShowWatchParty] = useState(initialNobarOpen);
  const {
    bullets: danmakuBullets,
    enabled: danmakuEnabled,
    toggleEnabled: toggleDanmaku,
    appendLocalBullet: appendDanmakuBullet,
  } = useEpisodeDanmaku(episodeId);

  useEffect(() => {
    sleepModeRef.current = sleepMode;
    if (sleepMode === 'off' || sleepMode === 'end') {
      setSleepRemainingSec(null);
      return;
    }
    const mins = Number(sleepMode);
    if (!Number.isFinite(mins) || mins <= 0) {
      setSleepRemainingSec(null);
      return;
    }
    setSleepRemainingSec(mins * 60);
    const interval = window.setInterval(() => {
      setSleepRemainingSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          window.clearInterval(interval);
          try {
            videoRef.current?.pause();
          } catch {
            // ignore pause error
          }
          setNextEpCountdown(null);
          setAutoSwitchNotice('Sleep Timer selesai — video dijeda otomatis.');
          setSleepMode('off');
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [sleepMode]);

  const hasAdFreeTicket = Boolean(
    user?.adFreePassUntil && new Date(user.adFreePassUntil).getTime() > Date.now()
  );
  const hasOfflineTicket = Boolean(
    user?.offlinePassUntil && new Date(user.offlinePassUntil).getTime() > Date.now()
  );
  const isEpisodeCoinUnlocked = Boolean(user?.unlockedEpisodes?.includes(episodeId));
  const hasNoAdsPrivilege = Boolean(isPremium || hasAdFreeTicket || isEpisodeCoinUnlocked);

  useEffect(() => {
    if (hasNoAdsPrivilege) {
      setAdUnlocked(true);
      setAdPassLabel('');
    } else if (alreadyUnlockedByNav || isAdPassActive()) {
      setAdUnlocked(true);
      setAdPassLabel(getAdPassRemainingLabel());
    } else {
      setAdUnlocked(false);
      setAdPassLabel('');
    }
    setEpisodeProgressPct(0);
    setNextAdSeconds(MIDROLL_INTERVAL_SECONDS);
  }, [hasNoAdsPrivilege, episodeId, alreadyUnlockedByNav]);

  // Keep Free 30-minute ad pass countdown fresh and re-gate only when pass expires
  useEffect(() => {
    if (authLoading || hasNoAdsPrivilege) {
      setAdPassLabel('');
      return;
    }
    const syncPass = () => {
      const label = getAdPassRemainingLabel();
      const remMs = getAdPassRemainingMs();
      setAdPassLabel(label);
      setAdPassExpiringSoon(remMs > 0 && remMs <= 5 * 60 * 1000);
      if (!label && !isAdPassActive()) {
        // Keep current session playable if unlocked via nav unless explicitly expired mid-session
        if (adUnlocked) setAdUnlocked(false);
      }
    };
    window.addEventListener(AD_PASS_UPDATED_EVENT, syncPass);
    const timer = window.setInterval(() => {
      if (isAdPassActive()) {
        const remMs = getAdPassRemainingMs();
        setAdPassLabel(getAdPassRemainingLabel());
        setAdPassExpiringSoon(remMs > 0 && remMs <= 5 * 60 * 1000);
      } else {
        setAdPassLabel('');
        setAdPassExpiringSoon(false);
      }
    }, 1000);
    return () => {
      window.removeEventListener(AD_PASS_UPDATED_EVENT, syncPass);
      window.clearInterval(timer);
    };
  }, [authLoading, hasNoAdsPrivilege, adUnlocked]);

  useEffect(() => {
    const syncWatched = () => setWatchedSet(getWatchedEpisodeSet());
    window.addEventListener(WATCHED_EPISODES_EVENT, syncWatched);
    return () => window.removeEventListener(WATCHED_EPISODES_EVENT, syncWatched);
  }, []);

  useEffect(() => {
    if (resumeToastSec === null) return;
    const tmr = window.setTimeout(() => setResumeToastSec(null), 7000);
    return () => window.clearTimeout(tmr);
  }, [resumeToastSec]);

  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setStream(null);
    setActiveUrl('');
    setAutoSwitchNotice(null);
    setAllSourcesExhausted(false);
    setFailedServersCount(0);
    setFailedServerKeys([]);
    setHlsLevels([]);
    setActiveHlsLevelIndex(-1);
    setHlsLevelLabel('-');
    setHlsBandwidthKbps(0);
    setMeasuredThroughputKbps(0);
    setStreamRttMs(null);
    setStreamAvgRttMs(null);
    setLastRttSource('-');
    setIsRebuffering(false);
    setRebufferingElapsedMs(0);
    setRebufferSwitchCount(0);
    setNearestCdnSummary('');
    setCdnProbes([]);
    setSelectedResolution(loadPlayerPreferences().defaultQuality);
    setQualityDrawerOpen(false);
    if (import.meta.env.DEV) setDiagnosticEvents([]);
    failedServerKeysRef.current.clear();
    mirrorCdnFetchedKeysRef.current.clear();
    rttSamplesRef.current = [];
    rebufferingStartedAtRef.current = null;
    lastResumeTimeRef.current = 0;
    rebufferProbeInFlightRef.current = false;
    activeServerKeyRef.current = '';
    autoSwitchInProgressRef.current = false;
    playbackReadyRef.current = false;
    introAutoSkippedRef.current = false;
    nextEpCancelledRef.current = false;
    setShowSkipIntro(false);
    setNextEpCountdown(null);
    setDualCueText({ primary: '', secondary: '' });
    embedElapsedRef.current = 0;
    setEmbedElapsedSec(0);

    const tryAlternativeCdnBootstrap = async (reasonText: string, existingEp?: EpisodeStreamData) => {
      try {
        const titleHint =
          existingEp?.seriesTitle ||
          existingEp?.title ||
          navState?.seriesTitle ||
          '';
        const qs = new URLSearchParams({
          quality: '1080p',
          ...(titleHint ? { title: titleHint } : {}),
        });
        mirrorCdnFetchedKeysRef.current.add(`${episodeId}::1080p`);
        const t0 = performance.now();
        const cdnRes = await fetch(
          `/api/stream/mirror-source/${type}/${encodeURIComponent(episodeId)}?${qs.toString()}`
        );
        if (active) recordRttSample(performance.now() - t0, 'Mirror CDN API');
        const cdnJson = await cdnRes.json().catch(() => null);
        if (!active || !cdnRes.ok || !cdnJson?.ok) return null;
        const cdnServers: StreamServer[] = Array.isArray(cdnJson.servers)
          ? cdnJson.servers.filter(
              (s: StreamServer) => (s.url || s.serverId) && !(s.url && isFrameBlockedHost(s.url))
            )
          : [];
        if (cdnServers.length === 0) return null;
        pushDiagnosticEvent({
          level: 'info',
          category: 'mirror_cdn_hit',
          message: `Bootstrap Alternative CDN recovered ${cdnServers.length} stream(s) (${reasonText})`,
          serverName: cdnServers[0].name,
          url: cdnServers[0].url,
        });
        return cdnServers;
      } catch {
        return null;
      }
    };

    const episodeEndpointUrl = `/api/stream/episode/${type}/${encodeURIComponent(episodeId)}`;
    const fetchEpisodePayload = async (): Promise<{
      status: number;
      json: { ok?: boolean; episode?: EpisodeStreamData; error?: string };
    }> => {
      const epFetchStart = performance.now();
      let resp = await fetch(episodeEndpointUrl);
      if (active) recordRttSample(performance.now() - epFetchStart, 'Episode API');

      if (!resp.ok && (resp.status === 502 || resp.status === 503 || resp.status === 504)) {
        pushDiagnosticEvent({
          level: 'warn',
          category: 'episode_retry',
          message: `Episode API HTTP ${resp.status} — mencoba ulang langsung (cache: no-store)`,
          url: episodeEndpointUrl,
        });
        await new Promise((r) => setTimeout(r, 350));
        if (!active) return { status: resp.status, json: { ok: false } };
        const retryStart = performance.now();
        resp = await fetch(episodeEndpointUrl, { cache: 'no-store' });
        if (active) recordRttSample(performance.now() - retryStart, 'Episode API Retry');
      }

      const parsed = await resp.json().catch(() => ({ ok: false }));
      return { status: resp.status, json: parsed || { ok: false } };
    };

    fetchEpisodePayload()
      .then(async ({ status: httpStatus, json }) => {
        if (!active) return;
        if (json.ok && json.episode) {
          const ep: EpisodeStreamData = json.episode;
          if (!ep.poster && navState?.poster) {
            ep.poster = navState.poster;
          }
          if (!ep.seriesTitle && navState?.seriesTitle) {
            ep.seriesTitle = navState.seriesTitle;
          }

          // Filter out any blocked/YouTube/demo mirrors and sort with 1080p Full HD streams first
          let cleanServers = (ep.servers || [])
            .filter((s) => (s.url || s.serverId) && !(s.url && isFrameBlockedHost(s.url)))
            .sort((a, b) => scoreServerQuality(b) - scoreServerQuality(a));
          ep.servers = cleanServers;
          streamRef.current = ep;
          setStream(ep);

          // Automatically prioritize 1080p stream first (resolving its serverId if needed)
          let chosenSrv: StreamServer | undefined;
          let chosenKey = '';
          let candidateUrl = '';
          let candidateType: 'mp4' | 'hls' | 'embed' = 'embed';

          for (let i = 0; i < cleanServers.length; i++) {
            const srv = cleanServers[i];
            const srvKey = getServerKey(srv, i);
            if (srv.url && !isFrameBlockedHost(srv.url)) {
              chosenSrv = srv;
              chosenKey = srvKey;
              candidateUrl = srv.url;
              candidateType = detectStreamKind(srv.url, srv.streamType);
              break;
            }
            if (srv.serverId) {
              try {
                const srvRes = await fetch(
                  `/api/stream/server/${encodeURIComponent(srv.serverId)}`
                );
                const srvJson = await srvRes.json();
                if (active && srvJson.ok && srvJson.url && !isFrameBlockedHost(srvJson.url)) {
                  chosenSrv = srv;
                  chosenKey = srvKey;
                  candidateUrl = srvJson.url;
                  candidateType = detectStreamKind(srvJson.url, srvJson.streamType);
                  break;
                }
                failedServerKeysRef.current.add(srvKey);
                logPlaybackError({
                  category: 'server_resolve',
                  reason: `Server mirror ${srv.name} mengembalikan URL tidak valid atau diblokir`,
                  serverName: srv.name,
                  serverQuality: srv.quality,
                  httpStatus: srvRes.status,
                  sourceUrl: srvJson?.url || srv.serverId,
                });
              } catch (err) {
                failedServerKeysRef.current.add(srvKey);
                logPlaybackError({
                  category: 'server_resolve',
                  reason: `Gagal menghubungi endpoint server mirror ${srv.name}`,
                  serverName: srv.name,
                  serverQuality: srv.quality,
                  sourceUrl: srv.serverId,
                  rawError: err,
                });
              }
            }
          }

          if (!candidateUrl && ep.defaultStreamingUrl && !isFrameBlockedHost(ep.defaultStreamingUrl)) {
            candidateUrl = ep.defaultStreamingUrl;
            candidateType = detectStreamKind(candidateUrl);
          }

          // If primary episode endpoint returned 0 active streams, automatically query Alternative CDN
          if (!candidateUrl && active) {
            const cdnRecovered = await tryAlternativeCdnBootstrap(
              'Primary episode source returned 0 streams',
              ep
            );
            if (active && cdnRecovered && cdnRecovered.length > 0) {
              cleanServers = [...cdnRecovered, ...cleanServers].sort(
                (a, b) => scoreServerQuality(b) - scoreServerQuality(a)
              );
              ep.servers = cleanServers;
              streamRef.current = { ...ep, servers: cleanServers };
              setStream({ ...ep, servers: cleanServers });
              chosenSrv = cdnRecovered[0];
              chosenKey = getServerKey(chosenSrv, 0);
              candidateUrl = chosenSrv.url || '';
              candidateType = detectStreamKind(candidateUrl, chosenSrv.streamType);
              setAutoSwitchNotice(
                `Mirror Source CDN: Menggunakan server alternatif ${chosenSrv.name} (${chosenSrv.quality || 'HD'})`
              );
            }
          }

          if (!active) return;
          if (!candidateUrl) {
            logPlaybackError({
              category: 'episode_fetch',
              reason: 'Tidak ada URL stream aktif yang tersedia untuk episode ini',
            });
          }
          activeServerKeyRef.current = chosenKey;
          setActiveUrl(candidateUrl);
          setActiveStreamType(candidateType);
          setActiveServerName(chosenSrv?.name || cleanServers[0]?.name || 'Server Utama HD');
          setActiveServerQuality(chosenSrv?.quality || cleanServers[0]?.quality || '');
        } else {
          // Even if episode metadata failed/503ed/404ed, attempt Alternative CDN recovery before failing
          const cdnRecovered = await tryAlternativeCdnBootstrap(
            `Episode metadata unavailable (HTTP ${httpStatus})`
          );
          if (active && cdnRecovered && cdnRecovered.length > 0) {
            const fallbackEp: EpisodeStreamData = {
              episodeId,
              seriesId: episodeId.replace(/-episode-\d+.*$/i, ''),
              seriesTitle: navState?.seriesTitle || episodeId.replace(/-/g, ' '),
              poster: navState?.poster || '',
              type: type === 'donghua' ? 'donghua' : type === 'movie' ? 'movie' : 'anime',
              title: navState?.seriesTitle || episodeId.replace(/-/g, ' '),
              episodeNumber: episodeId.match(/episode-0*(\d+)/i)?.[1] || '1',
              defaultStreamingUrl: cdnRecovered[0].url || '',
              servers: cdnRecovered,
              prevEpisode: null,
              nextEpisode: null,
              episodesList: [],
            };
            streamRef.current = fallbackEp;
            setStream(fallbackEp);
            const firstSrv = cdnRecovered[0];
            activeServerKeyRef.current = getServerKey(firstSrv, 0);
            setActiveUrl(firstSrv.url || '');
            setActiveStreamType(detectStreamKind(firstSrv.url, firstSrv.streamType));
            setActiveServerName(firstSrv.name);
            setActiveServerQuality(firstSrv.quality || '1080p Full HD');
            setAutoSwitchNotice(`Mirror Source CDN: Menggunakan server alternatif ${firstSrv.name}`);
            return;
          }
          logPlaybackError({
            category: 'episode_fetch',
            reason:
              json?.error ||
              (httpStatus >= 400
                ? `Gagal mengambil data stream episode (HTTP ${httpStatus})`
                : 'Respons API episode tidak valid'),
            httpStatus: httpStatus >= 400 ? httpStatus : undefined,
            sourceUrl: episodeEndpointUrl,
          });
        }
      })
      .catch(async (err) => {
        if (!active) return;
        const cdnRecovered = await tryAlternativeCdnBootstrap('Episode API network exception');
        if (active && cdnRecovered && cdnRecovered.length > 0) {
          const fallbackEp: EpisodeStreamData = {
            episodeId,
            seriesId: episodeId.replace(/-episode-\d+.*$/i, ''),
            seriesTitle: navState?.seriesTitle || episodeId.replace(/-/g, ' '),
            poster: navState?.poster || '',
            type: type === 'donghua' ? 'donghua' : type === 'movie' ? 'movie' : 'anime',
            title: navState?.seriesTitle || episodeId.replace(/-/g, ' '),
            episodeNumber: episodeId.match(/episode-0*(\d+)/i)?.[1] || '1',
            defaultStreamingUrl: cdnRecovered[0].url || '',
            servers: cdnRecovered,
            prevEpisode: null,
            nextEpisode: null,
            episodesList: [],
          };
          streamRef.current = fallbackEp;
          setStream(fallbackEp);
          const firstSrv = cdnRecovered[0];
          activeServerKeyRef.current = getServerKey(firstSrv, 0);
          setActiveUrl(firstSrv.url || '');
          setActiveStreamType(detectStreamKind(firstSrv.url, firstSrv.streamType));
          setActiveServerName(firstSrv.name);
          setActiveServerQuality(firstSrv.quality || '1080p Full HD');
          setAutoSwitchNotice(`Mirror Source CDN: Menggunakan server alternatif ${firstSrv.name}`);
          return;
        }
        logPlaybackError({
          category: 'episode_fetch',
          reason: 'Gagal memuat metadata episode karena error jaringan',
          sourceUrl: episodeEndpointUrl,
          rawError: err,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [type, episodeId, reloadNonce, logPlaybackError, pushDiagnosticEvent]);

  useEffect(() => {
    if (!adUnlocked || !stream) return;
    const finalPoster = stream.poster || navState?.poster || '';
    const finalSeriesTitle = stream.seriesTitle || navState?.seriesTitle || stream.title;
    const savedHistoryEntry = getLocalHistory().find(
      (h) => h.episodeId === stream.episodeId || (h.id === (stream.seriesId || episodeId) && h.episodeId === episodeId)
    );
    markEpisodeWatched(stream.episodeId);
    if (
      lastResumeTimeRef.current <= 0 &&
      savedHistoryEntry?.currentTimeSec &&
      savedHistoryEntry.currentTimeSec > 5 &&
      (!savedHistoryEntry.durationSec ||
        savedHistoryEntry.currentTimeSec < savedHistoryEntry.durationSec - 10)
    ) {
      lastResumeTimeRef.current = savedHistoryEntry.currentTimeSec;
      embedElapsedRef.current = Math.floor(savedHistoryEntry.currentTimeSec);
      setEmbedElapsedSec(Math.floor(savedHistoryEntry.currentTimeSec));
      if (savedHistoryEntry.currentTimeSec > 10) {
        setResumeToastSec(Math.floor(savedHistoryEntry.currentTimeSec));
      }
    }

    const initialProgress =
      savedHistoryEntry && savedHistoryEntry.progress > 0 && savedHistoryEntry.progress < 99
        ? savedHistoryEntry.progress
        : 5;

    recordWatchHistory({
      id: stream.seriesId || episodeId,
      type: stream.type,
      title: finalSeriesTitle,
      poster: finalPoster,
      episodeId: stream.episodeId,
      episodeTitle: stream.title,
      episodeNumber: stream.episodeNumber || '1',
      progress: initialProgress,
      currentTimeSec: savedHistoryEntry?.currentTimeSec,
      durationSec: savedHistoryEntry?.durationSec,
    }).then((res) => {
      if (res.expGained > 0) setReward(res);
    });

    const durationInterval = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      void recordWatchDuration(1, { title: finalSeriesTitle }).then((durRes) => {
        if (durRes.expGained > 0) {
          setReward((prev) => ({
            expGained: (prev?.expGained || 0) + durRes.expGained,
            dailyBonusGained: prev?.dailyBonusGained || 0,
            streak: durRes.streak || prev?.streak || 1,
            longestStreak: prev?.longestStreak,
            levelUp: Boolean(prev?.levelUp || durRes.levelUp),
            newLevel: durRes.newLevel || prev?.newLevel || 1,
            coinsGained: (prev?.coinsGained || 0) + (durRes.coinsGained || 0),
            newCoins: durRes.newCoins ?? prev?.newCoins,
            isDoubleExp: Boolean(prev?.isDoubleExp || durRes.isDoubleExp),
            newlyUnlockedFrame: prev?.newlyUnlockedFrame || null,
          }));
        }
      });
    }, 60_000);

    return () => {
      window.clearInterval(durationInterval);
    };
  }, [adUnlocked, stream?.episodeId]);

  const handleBack = () => {
    if (stream?.seriesId) {
      navigate(
        `/detail/${type}/${encodeURIComponent(stream.seriesId)}?ep=${encodeURIComponent(
          episodeId
        )}`,
        {
          replace: true,
          state: {
            backTo: safeBackTo,
            poster: stream.poster || navState?.poster || '',
            seriesTitle: stream.seriesTitle || navState?.seriesTitle || '',
          },
        }
      );
    } else {
      navigate(safeBackTo, { replace: true });
    }
  };

  const handleSwitchEpisode = (targetEpisodeId: string) => {
    navigate(`/watch/${type}/${encodeURIComponent(targetEpisodeId)}`, {
      replace: true,
      state: {
        adUnlocked: isPremium || isAdPassActive(),
        backTo: safeBackTo,
        poster: stream?.poster || navState?.poster || '',
        seriesTitle: stream?.seriesTitle || navState?.seriesTitle || '',
      },
    });
  };

  const activateServer = useCallback(
    async (
      srv: StreamServer,
      srvKey: string,
      opts?: { manual?: boolean; noticeMessage?: string | null }
    ): Promise<boolean> => {
      if (opts?.manual) {
        failedServerKeysRef.current.clear();
        setFailedServersCount(0);
        setFailedServerKeys([]);
        setAllSourcesExhausted(false);
        setAutoSwitchNotice(null);
      } else if (opts?.noticeMessage !== undefined) {
        setAutoSwitchNotice(opts.noticeMessage);
      }

      playbackReadyRef.current = false;

      if (srv.url) {
        if (isFrameBlockedHost(srv.url)) {
          logPlaybackError({
            category: 'blocked_host',
            reason: `Host server ${srv.name} diblokir untuk pemutaran embedded`,
            serverName: srv.name,
            serverQuality: srv.quality,
            sourceUrl: srv.url,
          });
          return false;
        }
        activeServerKeyRef.current = srvKey;
        setActiveServerName(srv.name);
        setActiveServerQuality(srv.quality || '');
        setActiveUrl(srv.url);
        setActiveStreamType(detectStreamKind(srv.url, srv.streamType));
        return true;
      }

      if (srv.serverId) {
        setSwitchingMirror(true);
        try {
          const res = await fetch(`/api/stream/server/${encodeURIComponent(srv.serverId)}`);
          const json = await res.json();
          if (res.ok && json.ok && json.url && !isFrameBlockedHost(json.url)) {
            activeServerKeyRef.current = srvKey;
            setActiveServerName(srv.name);
            setActiveServerQuality(srv.quality || '');
            setActiveUrl(json.url);
            setActiveStreamType(detectStreamKind(json.url, json.streamType));
            return true;
          }
          logPlaybackError({
            category: 'server_resolve',
            reason: `Mirror ${srv.name} gagal mengembalikan URL stream valid (HTTP ${res.status})`,
            serverName: srv.name,
            serverQuality: srv.quality,
            httpStatus: res.status,
            sourceUrl: json?.url || srv.serverId,
          });
          return false;
        } catch (err) {
          logPlaybackError({
            category: 'server_resolve',
            reason: `Gagal menghubungi server mirror ${srv.name}`,
            serverName: srv.name,
            serverQuality: srv.quality,
            sourceUrl: srv.serverId,
            rawError: err,
          });
          return false;
        } finally {
          setSwitchingMirror(false);
        }
      }

      return false;
    },
    [logPlaybackError]
  );

  const fetchMirrorSourceFromAlternativeCdn = useCallback(
    async (opts?: {
      targetQuality?: string;
      reason?: string;
      autoActivate?: boolean;
      forceManual?: boolean;
    }): Promise<StreamServer[]> => {
      const targetQuality =
        opts?.targetQuality ||
        (selectedResolutionRef.current === 'auto' ? '1080p' : selectedResolutionRef.current);
      const dedupKey = `${episodeId}::${targetQuality}`;
      if (!opts?.forceManual && mirrorCdnFetchedKeysRef.current.has(dedupKey)) {
        return [];
      }
      mirrorCdnFetchedKeysRef.current.add(dedupKey);
      setFetchingMirrorSource(true);

      const currentServers = streamRef.current?.servers || [];
      const excludeUrls = Array.from(
        new Set([
          ...currentServers.map((s) => s.url).filter((u): u is string => Boolean(u)),
          ...(activeUrlRef.current ? [activeUrlRef.current] : []),
        ])
      );
      const titleParam =
        streamRef.current?.seriesTitle ||
        streamRef.current?.title ||
        navState?.seriesTitle ||
        '';

      pushDiagnosticEvent({
        level: 'switch',
        category: 'mirror_cdn_fetch',
        message: `Fetching alternative CDN (${targetQuality})${opts?.reason ? `: ${opts.reason}` : ''}`,
        serverName: activeServerNameRef.current || 'Primary',
      });

      try {
        const qs = new URLSearchParams({
          quality: targetQuality,
          ...(titleParam ? { title: titleParam } : {}),
          ...(excludeUrls.length > 0 ? { exclude: excludeUrls.join(',') } : {}),
        });
        const t0 = performance.now();
        const res = await fetch(
          `/api/stream/mirror-source/${type}/${encodeURIComponent(episodeId)}?${qs.toString()}`
        );
        recordRttSample(performance.now() - t0, 'Mirror CDN API');
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.ok) {
          logPlaybackError({
            category: 'server_resolve',
            reason: json?.error || `Mirror Source CDN gagal merespons (HTTP ${res.status})`,
            httpStatus: res.status,
            sourceUrl: `/api/stream/mirror-source/${type}/${episodeId}`,
          });
          return [];
        }

        const incoming: StreamServer[] = Array.isArray(json.servers)
          ? json.servers.filter(
              (s: StreamServer) => (s.url || s.serverId) && !(s.url && isFrameBlockedHost(s.url))
            )
          : [];

        if (incoming.length === 0) {
          if (opts?.forceManual) {
            setAutoSwitchNotice(
              `Semua server CDN alternatif (${targetQuality}) sudah dicoba atau sedang tidak tersedia.`
            );
          }
          pushDiagnosticEvent({
            level: 'warn',
            category: 'mirror_cdn_empty',
            message: `Alternative CDN returned 0 new streams for ${targetQuality}`,
          });
          return [];
        }

        const existingUrls = new Set(
          (streamRef.current?.servers || [])
            .map((s) => (s.url || '').toLowerCase())
            .filter(Boolean)
        );
        const uniqueNew = incoming.filter(
          (s) => !s.url || !existingUrls.has(s.url.toLowerCase())
        );

        if (streamRef.current) {
          const updated: EpisodeStreamData = {
            ...streamRef.current,
            servers: [...uniqueNew, ...streamRef.current.servers],
          };
          streamRef.current = updated;
          setStream(updated);
        }

        const candidate = uniqueNew[0] || incoming[0];
        pushDiagnosticEvent({
          level: 'info',
          category: 'mirror_cdn_hit',
          message: `Alternative CDN ready: ${candidate.name} (${candidate.quality || targetQuality})`,
          serverName: candidate.name,
          url: candidate.url,
        });

        if (opts?.autoActivate !== false && candidate) {
          const candidateKey = `cdn::${getServerKey(candidate, 0)}`;
          await activateServer(candidate, candidateKey, {
            noticeMessage: `Mirror Source CDN: Beralih ke server alternatif ${candidate.name} (${candidate.quality || targetQuality})`,
          });
          setAllSourcesExhausted(false);
        }

        return incoming;
      } catch (err) {
        logPlaybackError({
          category: 'server_resolve',
          reason: 'Gagal menghubungi Mirror Source CDN alternatif',
          rawError: err,
        });
        return [];
      } finally {
        setFetchingMirrorSource(false);
      }
    },
    [
      episodeId,
      type,
      navState?.seriesTitle,
      activateServer,
      logPlaybackError,
      pushDiagnosticEvent,
    ]
  );

  // Auto-Switch Source: marks failed stream, logs specific cause, checks alternative CDN for 1080p 404/init failures, and advances to next healthy mirror
  const triggerAutoSwitchSource = useCallback(
    async (errorDetails: PlaybackErrorDetails) => {
      const currentKey = activeServerKeyRef.current;
      const failedName = errorDetails.serverName || activeServerNameRef.current || 'Server Utama';
      const failedQuality = errorDetails.serverQuality || activeServerQualityRef.current || '';
      const wasPrimary1080 =
        selectedResolutionRef.current === '1080p' ||
        is1080pServer({ name: failedName, quality: failedQuality, url: errorDetails.sourceUrl });

      if (currentKey) {
        failedServerKeysRef.current.add(currentKey);
        setFailedServersCount(failedServerKeysRef.current.size);
        setFailedServerKeys(Array.from(failedServerKeysRef.current));
      }
      recordServerFailure(errorDetails.sourceUrl || activeUrlRef.current || failedName);

      logPlaybackError({
        ...errorDetails,
        serverName: failedName,
        serverQuality: failedQuality,
      });

      if (autoSwitchInProgressRef.current) return;
      autoSwitchInProgressRef.current = true;

      try {
        const servers = streamRef.current?.servers || [];
        const hasUntried1080Local = servers.some(
          (candidate, i) =>
            !failedServerKeysRef.current.has(getServerKey(candidate, i)) && is1080pServer(candidate)
        );

        // If primary 1080p returned 404 or failed to initialize and no other 1080p mirror is in the initial list,
        // automatically fetch 1080p from an alternative CDN before falling back to lower resolutions
        const is404OrInitFailure =
          errorDetails.httpStatus === 404 ||
          errorDetails.category === 'hls_network' ||
          errorDetails.category === 'hls_media' ||
          errorDetails.category === 'media_element' ||
          errorDetails.category === 'load_timeout' ||
          errorDetails.category === 'server_resolve';

        if (wasPrimary1080 && !hasUntried1080Local && is404OrInitFailure) {
          const cdnServers = await fetchMirrorSourceFromAlternativeCdn({
            targetQuality: '1080p',
            reason: `Primary 1080p ${errorDetails.httpStatus === 404 ? '404' : 'init failed'}`,
            autoActivate: true,
          });
          if (cdnServers.length > 0) {
            return;
          }
        }

        for (let i = 0; i < servers.length; i++) {
          const candidate = servers[i];
          const candidateKey = getServerKey(candidate, i);
          if (failedServerKeysRef.current.has(candidateKey)) continue;

          // If current browser doesn't support HLS at all, skip remaining HLS-only mirrors
          if (
            errorDetails.category === 'unsupported_hls' &&
            candidate.url &&
            isHlsStream(candidate.url, candidate.streamType)
          ) {
            failedServerKeysRef.current.add(candidateKey);
            setFailedServersCount(failedServerKeysRef.current.size);
            setFailedServerKeys(Array.from(failedServerKeysRef.current));
            continue;
          }

          console.warn('[WatchPage:AutoSwitch]', {
            fromServer: failedName,
            toServer: candidate.name,
            reason: errorDetails.reason,
            category: errorDetails.category,
            remainingCandidates: servers.length - failedServerKeysRef.current.size,
          });
          pushDiagnosticEvent({
            level: 'switch',
            category: 'auto_switch',
            message: `${failedName} -> ${candidate.name} (${errorDetails.reason})`,
            serverName: candidate.name,
          });

          const ok = await activateServer(candidate, candidateKey, {
            noticeMessage: `Auto-Switch: ${failedName} gagal dimuat, beralih ke ${candidate.name}...`,
          });
          if (ok) {
            setAllSourcesExhausted(false);
            return;
          }
          failedServerKeysRef.current.add(candidateKey);
          setFailedServersCount(failedServerKeysRef.current.size);
          setFailedServerKeys(Array.from(failedServerKeysRef.current));
        }

        // Last-chance Alternative CDN recovery before marking all sources exhausted
        const lastChanceCdn = await fetchMirrorSourceFromAlternativeCdn({
          targetQuality: selectedResolutionRef.current === 'auto' ? '1080p' : selectedResolutionRef.current,
          reason: `All local mirrors failed (${errorDetails.reason})`,
          autoActivate: true,
        });
        if (lastChanceCdn.length > 0) {
          return;
        }

        // All mirrors failed
        setAutoSwitchNotice(null);
        setAllSourcesExhausted(true);
        console.error('[WatchPage:AutoSwitchExhausted]', {
          episodeId,
          mediaType: type,
          triedCount: failedServerKeysRef.current.size,
          lastCategory: errorDetails.category,
          lastReason: errorDetails.reason,
        });
        pushDiagnosticEvent({
          level: 'error',
          category: 'sources_exhausted',
          message: `All ${failedServerKeysRef.current.size} sources failed. Last: ${errorDetails.reason}`,
          serverName: failedName,
        });
      } finally {
        autoSwitchInProgressRef.current = false;
      }
    },
    [
      activateServer,
      episodeId,
      fetchMirrorSourceFromAlternativeCdn,
      logPlaybackError,
      pushDiagnosticEvent,
      type,
    ]
  );

  const handleSelectServer = async (srv: StreamServer, idx = 0) => {
    const key = getServerKey(srv, idx);
    const ok = await activateServer(srv, key, { manual: true });
    if (!ok) {
      failedServerKeysRef.current.add(key);
      setFailedServersCount(failedServerKeysRef.current.size);
      setFailedServerKeys(Array.from(failedServerKeysRef.current));
      await triggerAutoSwitchSource({
        category: 'server_resolve',
        reason: `Server ${srv.name} tidak dapat dimuat saat dipilih`,
        serverName: srv.name,
        serverQuality: srv.quality,
        sourceUrl: srv.url || srv.serverId,
      });
    }
  };

  const handleSelectHlsLevel = (levelIndex: number) => {
    const target = hlsLevels.find((l) => l.index === levelIndex);
    if (!hlsRef.current || !target) return;
    hlsRef.current.currentLevel = levelIndex;
    setActiveHlsLevelIndex(levelIndex);
    if (target.height >= 1000) {
      setSelectedResolution('1080p');
      setActiveServerQuality('1080p Full HD');
    } else if (target.height >= 680) {
      setSelectedResolution('720p');
      setActiveServerQuality('720p HD');
    } else if (target.height > 0) {
      setSelectedResolution('480p');
      setActiveServerQuality(`${target.height}p`);
    }
    if (target.bitrate > 0) {
      setHlsBandwidthKbps(Math.round(target.bitrate / 1000));
    }
    setHlsLevelLabel(
      target.width && target.height ? `${target.width}x${target.height}` : target.label
    );
    setAutoSwitchNotice(
      `Kualitas dikunci ke ${target.label}${
        target.bitrate > 0 ? ` (${formatBitrate(target.bitrate, 'bps')})` : ''
      }`
    );
    pushDiagnosticEvent({
      level: 'info',
      category: 'resolution_switch',
      message: `Switched HLS level to ${target.label} (${formatBitrate(target.bitrate, 'bps')})`,
      serverName: activeServerNameRef.current,
    });
  };

  const handleSelectResolution = async (resOpt: ResolutionOption) => {
    setSelectedResolution(resOpt);
    const prefNum = resOpt === 'auto' ? '' : resOpt.replace(/[^\d]/g, '');

    // 1. If an HLS multi-bitrate player is active and has the requested level, switch cleanly in-place
    if (hlsRef.current && hlsLevels.length > 0 && activeStreamType === 'hls') {
      if (resOpt === 'auto') {
        hlsRef.current.currentLevel = -1;
        setActiveHlsLevelIndex(-1);
        setActiveServerQuality('Auto HD');
        setAutoSwitchNotice('Resolusi diubah ke Auto (Adaptive Bitrate)');
        return;
      }
      const targetH = Number(prefNum);
      const matchedLevel = hlsLevels.find((lvl) => Math.abs(lvl.height - targetH) <= 140);
      if (matchedLevel) {
        hlsRef.current.currentLevel = matchedLevel.index;
        setActiveHlsLevelIndex(matchedLevel.index);
        if (matchedLevel.bitrate > 0) {
          setHlsBandwidthKbps(Math.round(matchedLevel.bitrate / 1000));
        }
        setActiveServerQuality(
          resOpt === '1080p' ? '1080p Full HD' : `${resOpt} HD`
        );
        setAutoSwitchNotice(
          `Resolusi video dikunci ke ${resOpt}${
            matchedLevel.bitrate > 0 ? ` (${formatBitrate(matchedLevel.bitrate, 'bps')})` : ''
          }`
        );
        pushDiagnosticEvent({
          level: 'info',
          category: 'resolution_switch',
          message: `Switched HLS level to ${matchedLevel.label} (${resOpt})`,
          serverName: activeServerNameRef.current,
        });
        return;
      }
    }

    // 2. Otherwise search local servers for a mirror matching that resolution
    const localServers = stream?.servers || [];
    const matchedServerIdx =
      resOpt === 'auto'
        ? 0
        : localServers.findIndex((s) =>
            `${s.name || ''} ${s.quality || ''}`.toLowerCase().includes(prefNum)
          );

    if (matchedServerIdx >= 0 && localServers[matchedServerIdx]) {
      const targetSrv = localServers[matchedServerIdx];
      if (targetSrv.name !== activeServerName || targetSrv.url !== activeUrl) {
        await handleSelectServer(targetSrv, matchedServerIdx);
        return;
      }
      // If active server already matches (e.g. 1080p) and user explicitly clicked it, nothing broken
      if (resOpt !== '1080p' || isFullHdActive) return;
    }

    // 3. No local mirror matches requested resolution (e.g. missing 1080p) -> fetch from Alternative CDN
    await fetchMirrorSourceFromAlternativeCdn({
      targetQuality: resOpt === 'auto' ? '1080p' : resOpt,
      reason: `Pengguna memilih resolusi ${resOpt}`,
      autoActivate: true,
      forceManual: true,
    });
  };

  const handleCycleMirror = async () => {
    if (activeUrlRef.current) {
      recordServerFailure(activeUrlRef.current);
    }
    if (!stream?.servers?.length || stream.servers.length === 1) {
      await fetchMirrorSourceFromAlternativeCdn({
        targetQuality: selectedResolution === 'auto' ? '1080p' : selectedResolution,
        reason: 'User requested alternative mirror',
        autoActivate: true,
        forceManual: true,
      });
      return;
    }
    const currentIdx = stream.servers.findIndex(
      (s) => s.url === activeUrl || s.name === activeServerName
    );
    const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % stream.servers.length : 0;
    await handleSelectServer(stream.servers[nextIdx], nextIdx);
  };

  const probeNearestCdnAndSwitch = useCallback(
    async (stalledMs: number) => {
      if (rebufferProbeInFlightRef.current || autoSwitchInProgressRef.current) return;
      rebufferProbeInFlightRef.current = true;
      rebufferingStartedAtRef.current = null;
      setIsRebuffering(false);
      setRebufferingElapsedMs(0);

      const stalledSec = (stalledMs / 1000).toFixed(1);
      const currentKey = activeServerKeyRef.current;
      const failedName = activeServerNameRef.current || 'Server Aktif';
      const resumePos =
        videoRef.current && Number.isFinite(videoRef.current.currentTime)
          ? videoRef.current.currentTime
          : 0;
      if (resumePos > 1) {
        lastResumeTimeRef.current = resumePos;
      }

      if (currentKey) {
        failedServerKeysRef.current.add(currentKey);
        setFailedServersCount(failedServerKeysRef.current.size);
        setFailedServerKeys(Array.from(failedServerKeysRef.current));
      }

      logPlaybackError({
        category: 'rebuffering_timeout',
        reason: `Rebuffering selama ${stalledSec}s (>3s) pada ${failedName} — mengukur latensi CDN terdekat`,
        serverName: failedName,
        serverQuality: activeServerQualityRef.current,
        streamType: activeStreamTypeRef.current,
        sourceUrl: activeUrlRef.current,
        networkState: videoRef.current?.networkState,
        readyState: videoRef.current?.readyState,
      });

      try {
        // Ensure alternative CDN candidates are available if local untried direct mirrors are scarce
        let pool = streamRef.current?.servers || [];
        let untried = pool
          .map((srv, idx) => ({ srv, idx, key: getServerKey(srv, idx) }))
          .filter(
            ({ srv, key }) =>
              !failedServerKeysRef.current.has(key) &&
              srv.url &&
              !isFrameBlockedHost(srv.url)
          );

        if (untried.length < 2) {
          const extraCdn = await fetchMirrorSourceFromAlternativeCdn({
            targetQuality:
              selectedResolutionRef.current === 'auto' ? '1080p' : selectedResolutionRef.current,
            reason: `Rebuffering ${stalledSec}s > 3s`,
            autoActivate: false,
            forceManual: true,
          });
          if (extraCdn.length > 0) {
            pool = streamRef.current?.servers || [];
            untried = pool
              .map((srv, idx) => ({ srv, idx, key: getServerKey(srv, idx) }))
              .filter(
                ({ srv, key }) =>
                  !failedServerKeysRef.current.has(key) &&
                  srv.url &&
                  !isFrameBlockedHost(srv.url)
              );
          }
        }

        if (untried.length > 0) {
          const probeTargets = untried.slice(0, 8).map((c) => ({
            name: c.srv.name,
            url: c.srv.url!,
          }));

          const t0 = performance.now();
          const probeResp = await fetch('/api/stream/cdn-probe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ targets: probeTargets }),
          });
          recordRttSample(performance.now() - t0, 'CDN Probe');
          const probeJson = await probeResp.json().catch(() => null);
          const probeResults: CdnLatencyProbeResult[] = Array.isArray(probeJson?.results)
            ? probeJson.results
            : [];

          if (probeResults.length > 0) {
            setCdnProbes(probeResults);
          }

          const fastest = probeResults.find((p) => p.reachable && p.rttMs !== null);
          const chosenCandidate = fastest
            ? untried.find((c) => c.srv.url === fastest.url) || untried[0]
            : untried[0];

          if (chosenCandidate) {
            const latencyLabel =
              fastest?.rttMs !== null && fastest?.rttMs !== undefined
                ? `${fastest.rttMs} ms`
                : 'tercepat';
            setNearestCdnSummary(`Nearest: ${chosenCandidate.srv.name} (${latencyLabel})`);
            if (fastest?.rttMs) {
              recordRttSample(fastest.rttMs, `Nearest CDN (${chosenCandidate.srv.name})`);
            }
            pushDiagnosticEvent({
              level: 'switch',
              category: 'nearest_cdn_switch',
              message: `Rebuffer ${stalledSec}s -> Nearest CDN ${chosenCandidate.srv.name} (${latencyLabel})`,
              serverName: chosenCandidate.srv.name,
              url: chosenCandidate.srv.url,
            });
            setRebufferSwitchCount((c) => c + 1);

            const switched = await activateServer(chosenCandidate.srv, chosenCandidate.key, {
              noticeMessage: `Rebuffering > 3d terdeteksi — berpindah ke CDN terdekat: ${chosenCandidate.srv.name} (${latencyLabel})`,
            });
            if (switched) {
              setAllSourcesExhausted(false);
              return;
            }
          }
        }

        // Fallback to standard auto-switch chain if CDN probe had no reachable direct candidate
        setRebufferSwitchCount((c) => c + 1);
        await triggerAutoSwitchSource({
          category: 'rebuffering_timeout',
          reason: `Rebuffering > 3s (${stalledSec}s) pada ${failedName}`,
          serverName: failedName,
          serverQuality: activeServerQualityRef.current,
          sourceUrl: activeUrlRef.current,
        });
      } finally {
        rebufferProbeInFlightRef.current = false;
      }
    },
    [
      activateServer,
      fetchMirrorSourceFromAlternativeCdn,
      logPlaybackError,
      pushDiagnosticEvent,
      recordRttSample,
      triggerAutoSwitchSource,
    ]
  );

  const markRebufferingStart = useCallback(
    (sourceHint: string) => {
      if (!playbackReadyRef.current || switchingMirror || rebufferProbeInFlightRef.current) return;
      const videoEl = videoRef.current;
      if (videoEl && (videoEl.paused || videoEl.ended)) return;
      if (rebufferingStartedAtRef.current === null) {
        rebufferingStartedAtRef.current = Date.now();
        setIsRebuffering(true);
        setRebufferingElapsedMs(0);
        pushDiagnosticEvent({
          level: 'warn',
          category: 'buffering',
          message: `Rebuffering terdeteksi (${sourceHint}) — memantau ambang 3.0s`,
          serverName: activeServerNameRef.current,
        });
      }
    },
    [pushDiagnosticEvent, switchingMirror]
  );

  const clearRebufferingState = useCallback(() => {
    if (rebufferingStartedAtRef.current !== null) {
      rebufferingStartedAtRef.current = null;
      setIsRebuffering(false);
      setRebufferingElapsedMs(0);
    }
  }, []);

  const syncVideoPlaybackProgress = useCallback(
    (force = false, completed = false) => {
      if (!adUnlocked || !stream) return;
      const videoEl = videoRef.current;
      if (!videoEl) return;
      const now = Date.now();
      if (!force && now - lastProgressSyncAtRef.current < 4000) return;

      const duration = videoEl.duration;
      const currentTime = videoEl.currentTime;
      if (!completed && (!Number.isFinite(duration) || duration <= 0 || currentTime < 1)) {
        return;
      }

      lastProgressSyncAtRef.current = now;
      const pct = completed
        ? 100
        : Math.min(99, Math.max(1, Math.round((currentTime / duration) * 100)));

      setEpisodeProgressPct(pct);
      setWatchPartyVideoTime(Math.floor(currentTime));
      setWatchPartyIsPlaying(!videoEl.paused && !videoEl.ended);

      // Smart Intro skip button & auto-skip logic (series episodes only)
      if (stream.type !== 'movie' && duration > playerPrefs.introSkipSeconds + 45) {
        if (currentTime >= 3 && currentTime < playerPrefs.introSkipSeconds) {
          if (playerPrefs.autoSkipIntro && !introAutoSkippedRef.current) {
            introAutoSkippedRef.current = true;
            try {
              videoEl.currentTime = playerPrefs.introSkipSeconds;
              setAutoSwitchNotice(`Auto-Skip Intro (+${playerPrefs.introSkipSeconds}d)`);
            } catch {
              // ignore seek failure
            }
            setShowSkipIntro(false);
          } else {
            setShowSkipIntro(true);
          }
        } else {
          setShowSkipIntro(false);
        }
      } else {
        setShowSkipIntro(false);
      }

      // Smart Outro / Next-Episode Autoplay countdown (paused when Sleep Timer = 'end')
      if (stream.nextEpisode && !nextEpCancelledRef.current && sleepModeRef.current !== 'end') {
        const remaining = duration - currentTime;
        const shouldTriggerOutro =
          playerPrefs.autoSkipOutro &&
          duration > playerPrefs.outroThresholdSeconds + 90 &&
          remaining > 1 &&
          remaining <= playerPrefs.outroThresholdSeconds;
        if ((completed && playerPrefs.autoPlayNext) || shouldTriggerOutro) {
          setNextEpCountdown((prev) => (prev === null ? playerPrefs.nextEpisodeCountdownSec : prev));
        }
      }
      if (completed && sleepModeRef.current === 'end') {
        setNextEpCountdown(null);
        setAutoSwitchNotice('Sleep Timer aktif: berhenti di akhir episode.');
        setSleepMode('off');
      }

      updateWatchProgress({
        id: stream.seriesId || episodeId,
        type: stream.type,
        episodeId: stream.episodeId,
        title: stream.seriesTitle || navState?.seriesTitle || stream.title,
        poster: stream.poster || navState?.poster || '',
        episodeTitle: stream.title,
        episodeNumber: stream.episodeNumber || '1',
        progress: pct,
        currentTimeSec: completed ? 0 : Math.floor(currentTime),
        durationSec: Number.isFinite(duration) && duration > 0 ? Math.floor(duration) : undefined,
      });
    },
    [
      adUnlocked,
      episodeId,
      navState?.poster,
      navState?.seriesTitle,
      playerPrefs.autoPlayNext,
      playerPrefs.autoSkipIntro,
      playerPrefs.autoSkipOutro,
      playerPrefs.introSkipSeconds,
      playerPrefs.nextEpisodeCountdownSec,
      playerPrefs.outroThresholdSeconds,
      stream,
      updateWatchProgress,
    ]
  );

  const handleNativeVideoError = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    clearRebufferingState();
    const videoEl = e.currentTarget;
    const info = describeMediaError(videoEl.error);
    void triggerAutoSwitchSource({
      category: 'media_element',
      reason: `${info.label}: ${info.userMessage}`,
      mediaErrorCode: info.code,
      mediaErrorLabel: info.label,
      networkState: videoEl.networkState,
      readyState: videoEl.readyState,
      streamType: activeStreamTypeRef.current,
      sourceUrl: videoEl.currentSrc || activeUrlRef.current,
    });
  };

  const handleNativeVideoReady = () => {
    playbackReadyRef.current = true;
    clearRebufferingState();
    setAllSourcesExhausted(false);
    if (useNativeVideoTag && (activeUrlRef.current || activeServerNameRef.current)) {
      recordServerSuccess(activeUrlRef.current || activeServerNameRef.current);
    }

    if (
      lastResumeTimeRef.current > 1 &&
      videoRef.current &&
      videoRef.current.readyState >= 1 &&
      videoRef.current.currentTime < 1
    ) {
      const targetPos = lastResumeTimeRef.current;
      lastResumeTimeRef.current = 0;
      try {
        videoRef.current.currentTime = targetPos;
        if (targetPos > 10) {
          setResumeToastSec(Math.floor(targetPos));
        }
      } catch {
        // ignore seek error on unseekable streams
      }
    }

    if (activeStreamTypeRef.current === 'mp4' && activeUrlRef.current) {
      const target = resolveApiUrl(activeUrlRef.current);
      const entries = performance.getEntriesByName(target) as PerformanceResourceTiming[];
      const last = entries[entries.length - 1];
      if (last && last.requestStart > 0 && last.responseStart >= last.requestStart) {
        recordRttSample(last.responseStart - last.requestStart, 'MP4 Stream');
      }
    }
  };

  // Auto-dismiss transient Auto-Switch banner after 5.5s so the interface stays clean
  useEffect(() => {
    if (!autoSwitchNotice) return;
    const timer = window.setTimeout(() => setAutoSwitchNotice(null), 5500);
    return () => window.clearTimeout(timer);
  }, [autoSwitchNotice]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const isCurrentBlockedInIframe = Boolean(activeUrl && isFrameBlockedHost(activeUrl));
  const useHlsEngine = Boolean(activeUrl && isHlsStream(activeUrl, activeStreamType));
  const useNativeVideoTag = Boolean(
    activeUrl && (useHlsEngine || isDirectMp4File(activeUrl, activeStreamType))
  );

  // If a blocked host somehow becomes active, automatically switch to next clean mirror
  useEffect(() => {
    if (!isCurrentBlockedInIframe || !activeUrl || loading || switchingMirror) return;
    void triggerAutoSwitchSource({
      category: 'blocked_host',
      reason: 'Host embed tidak mendukung pemutaran di dalam frame',
      sourceUrl: activeUrl,
    });
  }, [isCurrentBlockedInIframe, activeUrl, loading, switchingMirror, triggerAutoSwitchSource]);

  // Pre-flight check third-party embeds for deleted videos or X-Frame-Options/CSP blocks,
  // and hot-swap to direct MP4/HLS if resolved or auto-switch cleanly on block.
  useEffect(() => {
    if (
      useNativeVideoTag ||
      isCurrentBlockedInIframe ||
      !activeUrl ||
      !adUnlocked ||
      loading ||
      switchingMirror ||
      allSourcesExhausted
    ) {
      return;
    }
    let cancelled = false;
    const testedUrl = activeUrl;
    const successTimer = window.setTimeout(() => {
      if (!cancelled && activeUrlRef.current === testedUrl) {
        recordServerSuccess(testedUrl);
      }
    }, 8000);

    fetch(`/api/stream/embed-health?url=${encodeURIComponent(testedUrl)}`)
      .then((r) => r.json())
      .then((health) => {
        if (cancelled || activeUrlRef.current !== testedUrl) return;
        if (health?.directUrl && health.directUrl !== testedUrl) {
          setActiveUrl(health.directUrl);
          setActiveStreamType(detectStreamKind(health.directUrl));
          setAutoSwitchNotice('Beralih otomatis ke Direct Player bebas error.');
          return;
        }
        if (health && health.ok === false) {
          window.clearTimeout(successTimer);
          void triggerAutoSwitchSource({
            category: 'blocked_host',
            reason: health.reason || 'Embed mirror diblokir atau video sudah dihapus',
            sourceUrl: testedUrl,
          });
        }
      })
      .catch(() => {
        // Ignore transient network check errors
      });

    return () => {
      cancelled = true;
      window.clearTimeout(successTimer);
    };
  }, [
    activeUrl,
    adUnlocked,
    allSourcesExhausted,
    isCurrentBlockedInIframe,
    loading,
    switchingMirror,
    triggerAutoSwitchSource,
    useNativeVideoTag,
  ]);

  // Track active viewing time for third-party iframe embeds & sync resume progress every 15s
  useEffect(() => {
    if (
      useNativeVideoTag ||
      isCurrentBlockedInIframe ||
      !activeUrl ||
      !adUnlocked ||
      loading ||
      switchingMirror ||
      allSourcesExhausted ||
      !stream
    ) {
      return;
    }

    const estimatedDurationSec = stream.type === 'movie' ? 5400 : 1440;
    const syncEmbedProgress = (elapsedSec: number) => {
      if (elapsedSec < 5) return;
      const pct = Math.min(98, Math.max(5, Math.round((elapsedSec / estimatedDurationSec) * 100)));
      setEpisodeProgressPct(pct);
      updateWatchProgress({
        id: stream.seriesId || episodeId,
        type: stream.type,
        episodeId: stream.episodeId,
        title: stream.seriesTitle || navState?.seriesTitle || stream.title,
        poster: stream.poster || navState?.poster || '',
        episodeTitle: stream.title,
        episodeNumber: stream.episodeNumber || '1',
        progress: pct,
        currentTimeSec: elapsedSec,
        durationSec: estimatedDurationSec,
      });
    };

    const tickId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      embedElapsedRef.current += 1;
      const nextSec = embedElapsedRef.current;
      setEmbedElapsedSec(nextSec);
      if (nextSec % 15 === 0) {
        syncEmbedProgress(nextSec);
      }
    }, 1000);

    return () => {
      window.clearInterval(tickId);
      syncEmbedProgress(embedElapsedRef.current);
    };
  }, [
    activeUrl,
    adUnlocked,
    allSourcesExhausted,
    episodeId,
    isCurrentBlockedInIframe,
    loading,
    navState?.poster,
    navState?.seriesTitle,
    stream,
    switchingMirror,
    updateWatchProgress,
    useNativeVideoTag,
  ]);

  // Attach hls.js to native <video> whenever a Direct HLS (.m3u8) stream is active
  useEffect(() => {
    const videoEl = videoRef.current;
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    if (!videoEl || !activeUrl || !useHlsEngine || !adUnlocked || loading || switchingMirror) {
      return;
    }

    const resolvedUrl = resolveApiUrl(activeUrl);
    lastNetworkActivityAtRef.current = Date.now();
    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: false,
        lowLatencyMode: false,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        fragLoadingMaxRetry: 3,
        manifestLoadingMaxRetry: 2,
        manifestLoadingTimeOut: 18_000,
        levelLoadingTimeOut: 18_000,
        fragLoadingTimeOut: 26_000,
        xhrSetup: (xhr) => {
          const bumpActivity = () => {
            lastNetworkActivityAtRef.current = Date.now();
          };
          xhr.addEventListener('loadstart', bumpActivity);
          xhr.addEventListener('readystatechange', bumpActivity);
          xhr.addEventListener('progress', bumpActivity);
        },
      });
      hlsRef.current = hls;
      hls.loadSource(resolvedUrl);
      hls.attachMedia(videoEl);

      hls.on(Hls.Events.MANIFEST_PARSED, (_evt, data) => {
        // Record available HLS resolution levels & bitrates; prioritize 1080p Full HD (or user-selected resolution)
        if (data.levels && data.levels.length > 0) {
          const parsedLevels: HlsQualityLevel[] = data.levels.map((lvl, idx) => ({
            index: idx,
            height: lvl.height || 0,
            width: lvl.width || 0,
            bitrate: lvl.bitrate || 0,
            label: lvl.height ? `${lvl.height}p` : lvl.width ? `${lvl.width}px` : `L${idx}`,
          }));
          setHlsLevels(parsedLevels);

          const highestIdx = data.levels.reduce(
            (bestIdx, lvl, i, arr) =>
              (lvl.height || lvl.width || 0) > (arr[bestIdx].height || arr[bestIdx].width || 0)
                ? i
                : bestIdx,
            0
          );

          let desiredIdx = highestIdx;
          const prefRes = selectedResolutionRef.current;
          if (prefRes === 'auto') {
            desiredIdx = -1;
          } else {
            const prefH = Number(prefRes.replace(/[^\d]/g, ''));
            const exact = parsedLevels.find((l) => Math.abs(l.height - prefH) <= 140);
            desiredIdx = exact ? exact.index : highestIdx;
          }

          if (data.levels.length > 1) {
            hls.currentLevel = desiredIdx;
          }
          setActiveHlsLevelIndex(data.levels.length > 1 ? desiredIdx : 0);

          const activeLvl =
            desiredIdx >= 0 ? data.levels[desiredIdx] : data.levels[highestIdx];
          if (activeLvl && (activeLvl.height || 0) >= 1000) {
            setActiveServerQuality((prev) => (prev.includes('1080') ? prev : '1080p Full HD'));
          }
          if (activeLvl) {
            const label =
              activeLvl.width && activeLvl.height
                ? `${activeLvl.width}x${activeLvl.height}`
                : activeLvl.height
                ? `${activeLvl.height}p`
                : 'auto';
            setHlsLevelLabel(label);
            setHlsBandwidthKbps(Math.round((activeLvl.bitrate || 0) / 1000));
            pushDiagnosticEvent({
              level: 'info',
              category: 'hls_manifest',
              message: `Parsed ${data.levels.length} level(s), locked ${label}`,
              serverName: activeServerNameRef.current,
              url: resolvedUrl,
            });
          }
        }
        videoEl.play().catch(() => {
          // Browser autoplay policy may require a click on play
        });
        // Trigger aggressive Service Worker precaching of manifest tree, keys, subtitles & initial segments
        void precacheStreamForOffline({
          manifestUrl: resolvedUrl,
          episodeApiUrl: `/api/stream/episode/${type}/${encodeURIComponent(episodeId)}`,
          subtitleUrls: (streamRef.current?.subtitles || []).map((s) => s.url),
          maxSegments: 4,
        });
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_evt, data) => {
        const lvl = hls.levels?.[data.level];
        if (lvl) {
          setHlsLevelLabel(
            lvl.width && lvl.height
              ? `${lvl.width}x${lvl.height}`
              : lvl.height
              ? `${lvl.height}p`
              : `L${data.level}`
          );
          if ((lvl.bitrate || 0) > 0) {
            setHlsBandwidthKbps(Math.round((lvl.bitrate || 0) / 1000));
          }
          if (hls.manualLevel >= 0) {
            setActiveHlsLevelIndex(data.level);
          }
        }
      });

      hls.on(Hls.Events.MANIFEST_LOADED, (_evt, data) => {
        lastNetworkActivityAtRef.current = Date.now();
        const loadingStats = data.stats?.loading;
        if (loadingStats && loadingStats.start > 0) {
          const rtt =
            loadingStats.first > loadingStats.start
              ? loadingStats.first - loadingStats.start
              : loadingStats.end - loadingStats.start;
          if (rtt > 0) recordRttSample(rtt, 'HLS Manifest');
        }
      });

      hls.on(Hls.Events.LEVEL_LOADED, (_evt, data) => {
        lastNetworkActivityAtRef.current = Date.now();
        const loadingStats = data.stats?.loading;
        if (loadingStats && loadingStats.start > 0) {
          const rtt =
            loadingStats.first > loadingStats.start
              ? loadingStats.first - loadingStats.start
              : loadingStats.end - loadingStats.start;
          if (rtt > 0) recordRttSample(rtt, 'HLS Playlist');
        }
      });

      hls.on(Hls.Events.KEY_LOADED, () => {
        lastNetworkActivityAtRef.current = Date.now();
      });

      hls.on(Hls.Events.FRAG_LOADING, () => {
        lastNetworkActivityAtRef.current = Date.now();
      });

      hls.on(Hls.Events.FRAG_PARSING_INIT_SEGMENT, () => {
        lastNetworkActivityAtRef.current = Date.now();
      });

      hls.on(Hls.Events.FRAG_PARSED, () => {
        lastNetworkActivityAtRef.current = Date.now();
      });

      hls.on(Hls.Events.BUFFER_APPENDING, () => {
        lastNetworkActivityAtRef.current = Date.now();
      });

      hls.on(Hls.Events.BUFFER_APPENDED, () => {
        lastNetworkActivityAtRef.current = Date.now();
      });

      hls.on(Hls.Events.FRAG_LOADED, (_evt, data) => {
        lastNetworkActivityAtRef.current = Date.now();
        playbackReadyRef.current = true;
        setAllSourcesExhausted(false);
        const statsLoading = data.frag?.stats?.loading;
        if (statsLoading) {
          if (statsLoading.start > 0) {
            const fragRtt =
              statsLoading.first > statsLoading.start
                ? statsLoading.first - statsLoading.start
                : statsLoading.end - statsLoading.start;
            if (fragRtt > 0) recordRttSample(fragRtt, 'HLS Segment');
          }
          if (data.frag?.stats?.loaded) {
            const elapsedMs = Math.max(1, statsLoading.end - statsLoading.start);
            const kbps = Math.round((data.frag.stats.loaded * 8) / elapsedMs);
            if (Number.isFinite(kbps) && kbps > 0) {
              setMeasuredThroughputKbps(kbps);
              setHlsBandwidthKbps((prev) => (prev > 0 ? prev : kbps));
            }
          }
        }
      });

      let mediaRecoveryAttempted = false;
      let networkRecoveryAttempted = false;
      hls.on(Hls.Events.ERROR, (_evt, data: HlsErrorData) => {
        const httpStatus = data.response?.code;
        const hlsCategory: PlaybackErrorCategory =
          data.type === Hls.ErrorTypes.NETWORK_ERROR
            ? 'hls_network'
            : data.type === Hls.ErrorTypes.MEDIA_ERROR
            ? 'hls_media'
            : 'hls_other';

        if (!data.fatal) {
          if (data.details === Hls.ErrorDetails.BUFFER_STALLED_ERROR) {
            markRebufferingStart('HLS bufferStalledError');
          }
          console.warn('[WatchPage:HlsWarning]', {
            episodeId,
            serverName: activeServerNameRef.current,
            hlsErrorType: data.type,
            hlsErrorDetails: data.details,
            httpStatus,
          });
          pushDiagnosticEvent({
            level: 'warn',
            category: hlsCategory,
            message: `Non-fatal HLS warning: ${data.details}`,
            serverName: activeServerNameRef.current,
            httpStatus,
            code: data.details,
          });
          return;
        }

        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !mediaRecoveryAttempted) {
          mediaRecoveryAttempted = true;
          logPlaybackError({
            category: hlsCategory,
            reason: `HLS media error (${data.details}) — mencoba pemulihan media otomatis`,
            hlsErrorType: data.type,
            hlsErrorDetails: data.details,
            hlsFatal: true,
            httpStatus,
            sourceUrl: data.url || resolvedUrl,
          });
          hls.recoverMediaError();
          return;
        }

        if (
          data.type === Hls.ErrorTypes.NETWORK_ERROR &&
          !networkRecoveryAttempted &&
          (!httpStatus || httpStatus < 400 || httpStatus >= 500)
        ) {
          networkRecoveryAttempted = true;
          logPlaybackError({
            category: hlsCategory,
            reason: `HLS network error (${data.details}, HTTP ${httpStatus || 'network'}) — mencoba muat ulang sekali`,
            hlsErrorType: data.type,
            hlsErrorDetails: data.details,
            hlsFatal: true,
            httpStatus,
            sourceUrl: data.url || resolvedUrl,
          });
          hls.startLoad();
          return;
        }

        if (
          typeof navigator !== 'undefined' &&
          navigator.onLine === false &&
          data.type === Hls.ErrorTypes.NETWORK_ERROR &&
          videoEl.buffered.length > 0
        ) {
          setAutoSwitchNotice(
            'Mode Offline: Memutar segmen video yang sudah tersimpan di cache Service Worker.'
          );
          pushDiagnosticEvent({
            level: 'warn',
            category: 'offline_buffer_end',
            message: 'Reached end of offline-cached HLS segments while navigator.onLine=false',
            serverName: activeServerNameRef.current,
            httpStatus,
          });
          return;
        }

        hls.destroy();
        if (hlsRef.current === hls) hlsRef.current = null;
        void triggerAutoSwitchSource({
          category: hlsCategory,
          reason: `HLS fatal error: ${data.details}${httpStatus ? ` (HTTP ${httpStatus})` : ''}`,
          hlsErrorType: data.type,
          hlsErrorDetails: data.details,
          hlsFatal: true,
          httpStatus,
          sourceUrl: data.url || resolvedUrl,
        });
      });

      return () => {
        hls.destroy();
        if (hlsRef.current === hls) hlsRef.current = null;
      };
    }

    // Native HLS fallback (Safari / iOS WebKit)
    if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
      videoEl.src = resolvedUrl;
      videoEl.play().catch(() => {});
      return;
    }

    void triggerAutoSwitchSource({
      category: 'unsupported_hls',
      reason: 'Browser tidak mendukung pemutaran HLS (MSE & native HLS tidak tersedia)',
      sourceUrl: resolvedUrl,
    });
  }, [
    activeUrl,
    useHlsEngine,
    adUnlocked,
    loading,
    switchingMirror,
    episodeId,
    logPlaybackError,
    triggerAutoSwitchSource,
  ]);

  // Activity-Aware Load Timeout Watchdog: tracks XHR progress/HLS events and matches HLS segment timeouts
  useEffect(() => {
    if (
      !adUnlocked ||
      loading ||
      switchingMirror ||
      !activeUrl ||
      !useNativeVideoTag ||
      allSourcesExhausted
    ) {
      return;
    }

    const watchedUrl = activeUrl;
    const watchedServerName = activeServerName;
    const startedAt = Date.now();
    lastNetworkActivityAtRef.current = startedAt;
    const idleLimitMs = useHlsEngine ? HLS_IDLE_TIMEOUT_MS : STREAM_LOAD_TIMEOUT_MS;
    const hardCapMs = useHlsEngine ? HLS_HARD_CAP_MS : 25_000;

    const timer = window.setInterval(() => {
      const videoEl = videoRef.current;
      if (
        playbackReadyRef.current ||
        activeUrlRef.current !== watchedUrl ||
        (videoEl && videoEl.readyState >= 2)
      ) {
        window.clearInterval(timer);
        return;
      }

      const now = Date.now();
      const idleMs = now - lastNetworkActivityAtRef.current;
      const totalElapsedMs = now - startedAt;
      if (idleMs >= idleLimitMs || totalElapsedMs >= hardCapMs) {
        window.clearInterval(timer);
        const waitSec = Math.round(Math.max(idleMs, totalElapsedMs >= hardCapMs ? totalElapsedMs : idleLimitMs) / 1000);
        void triggerAutoSwitchSource({
          category: 'load_timeout',
          reason: `Stream ${watchedServerName} tidak merespons dalam ${waitSec} detik`,
          serverName: watchedServerName,
          sourceUrl: watchedUrl,
          networkState: videoEl?.networkState,
          readyState: videoEl?.readyState,
        });
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    adUnlocked,
    loading,
    switchingMirror,
    activeUrl,
    activeServerName,
    useHlsEngine,
    useNativeVideoTag,
    allSourcesExhausted,
    triggerAutoSwitchSource,
  ]);

  // Mid-Playback Rebuffering (> 3 seconds) & Real-Time Latency Monitor -> switches to nearest CDN mirror
  useEffect(() => {
    if (
      !adUnlocked ||
      loading ||
      switchingMirror ||
      !activeUrl ||
      !useNativeVideoTag ||
      allSourcesExhausted
    ) {
      clearRebufferingState();
      return;
    }

    const watchedUrl = activeUrl;
    const timer = window.setInterval(() => {
      if (activeUrlRef.current !== watchedUrl) return;
      const videoEl = videoRef.current;
      if (!videoEl || videoEl.paused || videoEl.ended) {
        clearRebufferingState();
        return;
      }

      if (playbackReadyRef.current && videoEl.readyState < 3 && videoEl.networkState === 2) {
        if (rebufferingStartedAtRef.current === null) {
          markRebufferingStart('readyState < 3 while playing');
        }
      } else if (videoEl.readyState >= 3 && !videoEl.paused) {
        clearRebufferingState();
      }

      if (rebufferingStartedAtRef.current !== null) {
        const elapsed = Date.now() - rebufferingStartedAtRef.current;
        setRebufferingElapsedMs(elapsed);
        if (elapsed >= REBUFFER_SWITCH_THRESHOLD_MS) {
          window.clearInterval(timer);
          void probeNearestCdnAndSwitch(elapsed);
        }
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [
    adUnlocked,
    loading,
    switchingMirror,
    activeUrl,
    useNativeVideoTag,
    allSourcesExhausted,
    clearRebufferingState,
    markRebufferingStart,
    probeNearestCdnAndSwitch,
  ]);

  // Sync Service Worker offline manifest & segment cache status for the active stream
  useEffect(() => {
    if (!activeUrl || !useHlsEngine) {
      setOfflineManifestCached(false);
      setOfflineCachedSegments(0);
      setOfflineTargetSegments(0);
      setOfflineCaching(false);
      return;
    }

    let mounted = true;
    const resolved = resolveApiUrl(activeUrl);
    void getStreamCacheStatus(resolved).then((status) => {
      if (!mounted) return;
      setOfflineManifestCached(status.manifestCached);
      if (status.totalCachedSegments > 0 && offlineCachedSegments === 0) {
        setOfflineCachedSegments((prev) => Math.max(prev, Math.min(4, status.totalCachedSegments)));
      }
    });

    const unsubscribe = subscribeStreamPrecacheProgress((progress) => {
      if (!mounted) return;
      if (progress.manifestUrl && !progress.manifestUrl.includes(encodeURIComponent(activeUrl)) && progress.manifestUrl !== resolved) {
        // Also match relative paths safely
        try {
          const progUrl = new URL(progress.manifestUrl, window.location.origin).href;
          const actUrl = new URL(resolved, window.location.origin).href;
          if (progUrl !== actUrl) return;
        } catch {
          return;
        }
      }
      setOfflineManifestCached(progress.manifestCached);
      setOfflineCachedSegments(progress.cachedSegments);
      setOfflineTargetSegments(progress.totalTargetSegments);
      if (progress.done) {
        setOfflineCaching(false);
        const cur = streamRef.current;
        if (progress.manifestCached && cur) {
          upsertOfflineEpisode({
            episodeId: cur.episodeId || episodeId,
            seriesId: cur.seriesId || episodeId,
            type: cur.type,
            seriesTitle: cur.seriesTitle || navState?.seriesTitle || cur.title,
            episodeTitle: cur.title,
            episodeNumber: cur.episodeNumber || '1',
            poster: cur.poster || navState?.poster || '',
            manifestUrl: resolved,
            cachedSegments: progress.cachedSegments,
            totalTargetSegments: progress.totalTargetSegments,
            qualityLabel: activeServerQualityRef.current || undefined,
            serverName: activeServerNameRef.current || undefined,
            savedAt: new Date().toISOString(),
          });
        }
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [activeUrl, useHlsEngine, episodeId, navState?.poster, navState?.seriesTitle]);

  const handleSaveStreamOffline = async () => {
    if (!isPremium && !hasOfflineTicket) {
      setAutoSwitchNotice('Download offline khusus member VIP atau pengguna Tiket Download Offline 24 Jam.');
      setVipModalOpen(true);
      return;
    }
    if (!activeUrl || !useHlsEngine || offlineCaching) return;
    setOfflineCaching(true);
    const resolved = resolveApiUrl(activeUrl);
    const cur = streamRef.current;
    if (cur) {
      upsertOfflineEpisode({
        episodeId: cur.episodeId || episodeId,
        seriesId: cur.seriesId || episodeId,
        type: cur.type,
        seriesTitle: cur.seriesTitle || navState?.seriesTitle || cur.title,
        episodeTitle: cur.title,
        episodeNumber: cur.episodeNumber || '1',
        poster: cur.poster || navState?.poster || '',
        manifestUrl: resolved,
        cachedSegments: offlineCachedSegments,
        totalTargetSegments: 20,
        qualityLabel: activeServerQualityRef.current || undefined,
        serverName: activeServerNameRef.current || undefined,
        savedAt: new Date().toISOString(),
      });
    }
    const sent = await precacheStreamForOffline({
      manifestUrl: resolved,
      episodeApiUrl: `/api/stream/episode/${type}/${encodeURIComponent(episodeId)}`,
      subtitleUrls: (streamRef.current?.subtitles || []).map((s) => s.url),
      maxSegments: 20,
    });
    if (!sent) {
      setOfflineCaching(false);
      setAutoSwitchNotice('Service Worker belum aktif. Muat ulang halaman sekali untuk mengaktifkan cache offline.');
    } else {
      setAutoSwitchNotice('Menyimpan manifes stream & segmen ke Library Offline...');
    }
  };

  // Player preference updaters
  const handleUpdatePlayerPrefs = useCallback((patch: Partial<PlayerPreferences>) => {
    setPlayerPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePlayerPreferences(next);
      return next;
    });
  }, []);

  const handleUpdateSubtitleStyle = useCallback((patch: Partial<SubtitleStylePrefs>) => {
    setPlayerPrefs((prev) => {
      const next = {
        ...prev,
        subtitleStyle: { ...prev.subtitleStyle, ...patch },
      };
      savePlayerPreferences(next);
      return next;
    });
  }, []);

  const handleResetPlayerPrefs = useCallback(() => {
    setPlayerPrefs(resetPlayerPreferences());
  }, []);

  // Apply playback rate to native video
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !useNativeVideoTag) return;
    try {
      videoEl.playbackRate = playerPrefs.playbackRate;
    } catch {
      // ignore unsupported rate
    }
  }, [playerPrefs.playbackRate, activeUrl, useNativeVideoTag]);

  // Countdown timer for next-episode autoplay
  useEffect(() => {
    if (nextEpCountdown === null || !stream?.nextEpisode) return;
    if (nextEpCountdown <= 0) {
      const targetId = stream.nextEpisode.episodeId;
      setNextEpCountdown(null);
      handleSwitchEpisode(targetId);
      return;
    }
    const timer = window.setTimeout(() => {
      setNextEpCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [nextEpCountdown, stream?.nextEpisode]);

  // Desktop keyboard shortcuts for player control & shortcuts cheat sheet
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }

      if (e.key === '?' || (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey)) {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      const videoEl = videoRef.current;
      const key = e.key.toLowerCase();

      if (key === 'n' && streamRef.current?.nextEpisode && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleSwitchEpisode(streamRef.current.nextEpisode.episodeId);
        return;
      }

      if (!videoEl || !adUnlocked) return;

      if (e.code === 'Space' || key === 'k') {
        e.preventDefault();
        if (videoEl.paused) void videoEl.play().catch(() => {});
        else videoEl.pause();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        videoEl.currentTime = Math.min(videoEl.duration || videoEl.currentTime + 10, videoEl.currentTime + 10);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        videoEl.currentTime = Math.max(0, videoEl.currentTime - 10);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        videoEl.volume = Math.min(1, Number((videoEl.volume + 0.1).toFixed(2)));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        videoEl.volume = Math.max(0, Number((videoEl.volume - 0.1).toFixed(2)));
      } else if (key === 'm') {
        e.preventDefault();
        videoEl.muted = !videoEl.muted;
      } else if (key === 'f') {
        e.preventDefault();
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        } else {
          void videoEl.requestFullscreen?.().catch(() => {});
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adUnlocked]);

  const handleSkipIntro = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    introAutoSkippedRef.current = true;
    try {
      videoEl.currentTime = Math.min(
        Number.isFinite(videoEl.duration) ? Math.max(0, videoEl.duration - 5) : playerPrefs.introSkipSeconds,
        playerPrefs.introSkipSeconds
      );
    } catch {
      // ignore seek failure
    }
    setShowSkipIntro(false);
  };

  const handleSkipEnding = () => {
    const videoEl = videoRef.current;
    if (videoEl && Number.isFinite(videoEl.duration) && videoEl.duration > 30) {
      if (videoEl.currentTime < videoEl.duration - 95) {
        try {
          videoEl.currentTime = Math.min(videoEl.duration - 2, videoEl.currentTime + 90);
          return;
        } catch {
          // fallback below
        }
      }
    }
    if (stream?.nextEpisode) {
      handleSwitchEpisode(stream.nextEpisode.episodeId);
    }
  };

  const handleTogglePiP = async () => {
    const videoEl = videoRef.current;
    if (!videoEl || !pipSupported) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await videoEl.requestPictureInPicture();
      }
    } catch {
      setAutoSwitchNotice('Mode Picture-in-Picture belum tersedia untuk video ini.');
    }
  };

  const handleProbeServerLatency = useCallback(async () => {
    const list = (streamRef.current?.servers || []).filter((s) => s.url && !isFrameBlockedHost(s.url));
    if (list.length === 0 || probingLatency) return;
    setProbingLatency(true);
    try {
      const targets = list.slice(0, 8).map((s) => ({ name: s.name, url: s.url! }));
      const t0 = performance.now();
      const resp = await fetch('/api/stream/cdn-probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targets }),
      });
      recordRttSample(performance.now() - t0, 'CDN Probe');
      const json = await resp.json().catch(() => null);
      if (Array.isArray(json?.results)) {
        setCdnProbes(json.results);
      }
    } catch {
      // ignore probe failure
    } finally {
      setProbingLatency(false);
    }
  }, [probingLatency, recordRttSample]);

  // Styled & Dual Subtitle Cue Sync for native <video>
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !useNativeVideoTag || subLang === 'off') {
      setDualCueText({ primary: '', secondary: '' });
      return;
    }

    const extractCueText = (track: TextTrack | undefined): string => {
      if (!track || !track.activeCues || track.activeCues.length === 0) return '';
      const texts: string[] = [];
      for (let i = 0; i < track.activeCues.length; i++) {
        const cue = track.activeCues[i] as VTTCue;
        if (cue?.text) {
          texts.push(String(cue.text).replace(/<[^>]+>/g, '').trim());
        }
      }
      return texts.filter(Boolean).join(' ');
    };

    const listeners: Array<() => void> = [];
    const bindTracks = () => {
      const tracks = videoEl.textTracks;
      const secondaryLang = playerPrefs.subtitleStyle.dualEnabled
        ? playerPrefs.subtitleStyle.secondaryLang
        : '';

      const updateCues = () => {
        let pTrack: TextTrack | undefined;
        let sTrack: TextTrack | undefined;
        for (let i = 0; i < tracks.length; i++) {
          const tr = tracks[i];
          if (tr.language === subLang) pTrack = tr;
          else if (secondaryLang && tr.language === secondaryLang) sTrack = tr;
        }
        setDualCueText({
          primary: extractCueText(pTrack),
          secondary: secondaryLang ? extractCueText(sTrack) : '',
        });
      };

      for (let i = 0; i < tracks.length; i++) {
        const tr = tracks[i];
        // Keep tracks 'hidden' so cues stay active for our custom styled/dual overlay without double browser rendering
        tr.mode =
          tr.language === subLang || (secondaryLang && tr.language === secondaryLang)
            ? 'hidden'
            : 'disabled';
        const handler = () => updateCues();
        tr.addEventListener('cuechange', handler);
        listeners.push(() => tr.removeEventListener('cuechange', handler));
      }
      updateCues();
    };

    bindTracks();
    const timer = window.setTimeout(bindTracks, 450);
    return () => {
      window.clearTimeout(timer);
      for (const off of listeners) off();
    };
  }, [
    subLang,
    activeUrl,
    useNativeVideoTag,
    stream?.subtitles,
    playerPrefs.subtitleStyle.dualEnabled,
    playerPrefs.subtitleStyle.secondaryLang,
  ]);

  const activeSubObj = APP_LANGUAGES.find((l) => l.code === subLang);
  const isFullHdActive = is1080pServer({
    name: activeServerName,
    quality: activeServerQuality,
    url: activeUrl,
  });

  return (
    <Layout hideBottomNav>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-10">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBack}
              className="min-h-[40px] px-3 rounded-xl bg-white hover:bg-slate-100 dark:bg-[#15171F] dark:hover:bg-[#1E212B] text-slate-900 dark:text-white text-xs font-semibold flex items-center gap-2 border border-slate-200 dark:border-white/5 shadow-sm dark:shadow-none"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t.backToDetail}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleEpisodeBookmark}
              title={isEpisodeBookmarked ? 'Hapus dari Watch Later' : 'Simpan ke Watch Later'}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                isEpisodeBookmarked
                  ? 'bg-[#E84A18] text-white border-[#E84A18]'
                  : 'bg-white hover:bg-slate-100 dark:bg-[#15171F] dark:hover:bg-[#1E212B] text-slate-700 dark:text-gray-200 border-slate-200 dark:border-white/5'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isEpisodeBookmarked ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">
                {isEpisodeBookmarked ? 'Tersimpan' : 'Watch Later'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowWatchParty((s) => !s)}
              title="Watch Party (Nobar Bersama)"
              className={`min-h-[40px] px-2.5 sm:px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                showWatchParty
                  ? 'bg-emerald-500 text-white border-emerald-500'
                  : 'bg-white hover:bg-slate-100 dark:bg-[#15171F] dark:hover:bg-[#1E212B] text-slate-700 dark:text-gray-200 border-slate-200 dark:border-white/5'
              }`}
            >
              <Radio className={`w-4 h-4 ${showWatchParty ? 'text-white' : 'text-emerald-500'}`} />
              <span className="hidden sm:inline">Watch Party</span>
            </button>
            <SleepTimerButton
              mode={sleepMode}
              remainingSeconds={sleepRemainingSec}
              onChangeMode={setSleepMode}
            />
            <button
              type="button"
              onClick={() => handleUpdatePlayerPrefs({ autoPlayNext: !playerPrefs.autoPlayNext })}
              title={playerPrefs.autoPlayNext ? 'Auto-Next Aktif (klik untuk matikan)' : 'Auto-Next Nonaktif (klik untuk aktifkan)'}
              aria-pressed={playerPrefs.autoPlayNext}
              className={`min-h-[40px] px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-colors border whitespace-nowrap shrink-0 ${
                playerPrefs.autoPlayNext
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                  : 'bg-white hover:bg-slate-100 dark:bg-[#15171F] dark:hover:bg-[#1E212B] text-slate-600 dark:text-gray-300 border-slate-200 dark:border-white/5'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Auto-Next</span>
              <span className="sr-only sm:hidden">{playerPrefs.autoPlayNext ? 'On' : 'Off'}</span>
            </button>
            <div className="relative inline-flex items-center shrink-0">
              <Gauge className="w-3.5 h-3.5 text-[#E84A18] absolute left-2.5 pointer-events-none" />
              <select
                value={playerPrefs.playbackRate}
                onChange={(e) => handleUpdatePlayerPrefs({ playbackRate: Number(e.target.value) })}
                aria-label="Kecepatan Putar"
                title="Kecepatan Putar Video"
                className="min-h-[40px] pl-7 pr-2 rounded-xl bg-white hover:bg-slate-100 dark:bg-[#15171F] dark:hover:bg-[#1E212B] border border-slate-200 dark:border-white/5 text-[11px] font-bold font-mono-tabular text-slate-700 dark:text-gray-200 focus:outline-none focus:border-[#E84A18] cursor-pointer"
              >
                {PLAYBACK_SPEEDS.map((spd) => (
                  <option key={spd} value={spd}>
                    {spd}x
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              title="Shortcut Keyboard (?)"
              aria-label="Buka panduan shortcut keyboard"
              className="hidden md:inline-flex min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-[#15171F] dark:hover:bg-[#1E212B] text-slate-700 dark:text-gray-200 border border-slate-200 dark:border-white/5 items-center justify-center transition-colors"
            >
              <Keyboard className="w-4 h-4" />
            </button>
            {useNativeVideoTag && adUnlocked && !loading && (
              <>
                <button
                  type="button"
                  onClick={handleSkipIntro}
                  title={`Skip OP / Intro (${playerPrefs.introSkipSeconds}d)`}
                  className="min-h-[40px] px-2.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-[#15171F] dark:hover:bg-[#1E212B] text-slate-700 dark:text-gray-200 border border-slate-200 dark:border-white/5 text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                >
                  <FastForward className="w-3.5 h-3.5 text-[#E84A18]" />
                  <span>Skip OP</span>
                </button>
                <button
                  type="button"
                  onClick={handleSkipEnding}
                  title={stream?.nextEpisode ? 'Skip ED / Lanjut Episode Berikutnya' : 'Skip ED (+90d)'}
                  className="min-h-[40px] px-2.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-[#15171F] dark:hover:bg-[#1E212B] text-slate-700 dark:text-gray-200 border border-slate-200 dark:border-white/5 text-[11px] font-bold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                >
                  <FastForward className="w-3.5 h-3.5 text-sky-500" />
                  <span>Skip ED</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setTheaterMode((v) => !v)}
              title={theaterMode ? 'Keluar Mode Theater' : 'Mode Theater'}
              aria-label={theaterMode ? 'Keluar Mode Theater' : 'Mode Theater'}
              className={`hidden lg:inline-flex min-h-[40px] px-3 rounded-xl text-[11px] font-bold items-center justify-center gap-1.5 transition-colors border whitespace-nowrap shrink-0 ${
                theaterMode
                  ? 'bg-[#E84A18] text-white border-[#E84A18]'
                  : 'bg-white hover:bg-slate-100 dark:bg-[#15171F] dark:hover:bg-[#1E212B] text-slate-700 dark:text-gray-200 border-slate-200 dark:border-white/5'
              }`}
            >
              {theaterMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{theaterMode ? 'Normal' : 'Theater'}</span>
            </button>
            <button
              type="button"
              onClick={() => setLightsOff((v) => !v)}
              title={lightsOff ? 'Nyalakan Lampu' : 'Lampu Redup'}
              aria-label={lightsOff ? 'Nyalakan Lampu' : 'Lampu Redup'}
              className={`inline-flex min-h-[40px] min-w-[40px] px-2.5 rounded-xl text-xs font-semibold items-center justify-center gap-1.5 transition-colors border ${
                lightsOff
                  ? 'bg-amber-500 text-slate-950 border-amber-500 relative z-40'
                  : 'bg-white hover:bg-slate-100 dark:bg-[#15171F] dark:hover:bg-[#1E212B] text-slate-700 dark:text-gray-200 border-slate-200 dark:border-white/5'
              }`}
            >
              <Lightbulb className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setReportModalOpen(true)}
              title="Lapor Stream Rusak"
              aria-label="Lapor stream rusak"
              className="inline-flex min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-white hover:bg-rose-50 dark:bg-[#15171F] dark:hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-slate-200 dark:border-white/5 text-xs font-semibold items-center gap-1.5 transition-colors"
            >
              <Flag className="w-4 h-4" />
              <span className="hidden sm:inline">Lapor</span>
            </button>
          </div>

          {isPremium ? (
            <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-300 text-xs font-bold flex items-center gap-1.5 shrink-0">
              <Crown className="w-3.5 h-3.5" />
              <span>{t.adFreeVip}</span>
            </span>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              {adUnlocked && adPassLabel && (
                <span
                  className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-mono-tabular font-semibold ${
                    adPassExpiringSoon
                      ? 'bg-amber-500/15 border-amber-500/35 text-amber-700 dark:text-amber-300'
                      : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>Pass: {adPassLabel}</span>
                </span>
              )}
              <button
                type="button"
                onClick={() => setVipModalOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-[#E84A18]/15 hover:bg-[#E84A18]/25 text-[#E84A18] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>{t.removeAds}</span>
              </button>
            </div>
          )}
        </div>

        {/* Gentle Ad Pass Expiring Soon Banner (< 5 menit tersisa) */}
        {!isPremium && adUnlocked && adPassExpiringSoon && adPassLabel && (
          <div className="mb-3 px-4 py-2 rounded-xl bg-amber-500/12 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Timer className="w-4 h-4 shrink-0" />
              <span>
                Pass Free tersisa <strong className="font-mono-tabular">{adPassLabel}</strong> — perpanjang nanti atau upgrade VIP agar bebas iklan.
              </span>
            </span>
            <Link to="/profile" className="text-[11px] font-extrabold underline shrink-0">
              Lihat VIP
            </Link>
          </div>
        )}

        {/* Resume Playback Toast */}
        {resumeToastSec !== null && (
          <div className="mb-3 px-4 py-2 rounded-xl bg-slate-900 text-white border border-white/10 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 shadow-lg">
            <span>
              Dilanjutkan dari menit terakhir{' '}
              <strong className="font-mono-tabular text-amber-400">
                {String(Math.floor(resumeToastSec / 60)).padStart(2, '0')}:
                {String(resumeToastSec % 60).padStart(2, '0')}
              </strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (videoRef.current) videoRef.current.currentTime = 0;
                  embedElapsedRef.current = 0;
                  setEmbedElapsedSec(0);
                  if (stream) {
                    updateWatchProgress({
                      id: stream.seriesId || episodeId,
                      type: stream.type,
                      episodeId: stream.episodeId,
                      title: stream.seriesTitle || navState?.seriesTitle || stream.title,
                      poster: stream.poster || navState?.poster || '',
                      episodeTitle: stream.title,
                      episodeNumber: stream.episodeNumber || '1',
                      progress: 1,
                      currentTimeSec: 0,
                    });
                  }
                  setResumeToastSec(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold"
              >
                Mulai Awal
              </button>
              <button
                type="button"
                onClick={() => setResumeToastSec(null)}
                className="px-2 py-1 rounded-lg text-gray-400 hover:text-white text-[11px]"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        {/* Lights Off Overlay */}
        {lightsOff && (
          <div
            className="fixed inset-0 z-30 bg-black/88 transition-opacity"
            onClick={() => setLightsOff(false)}
            aria-label="Klik untuk menyalakan lampu"
          />
        )}

        {/* Daily EXP & Streak Reward Notification */}
        {reward && reward.expGained > 0 && (
          <div className="mb-3 px-4 py-2.5 rounded-xl bg-blue-500/10 dark:bg-blue-500/15 border border-blue-500/30 text-blue-700 dark:text-blue-300 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Sparkles className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0" />
              <span>
                <strong>+{reward.expGained} EXP</strong> ditambahkan!
                {reward.dailyBonusGained > 0
                  ? ` (Termasuk Bonus Nonton Harian +${reward.dailyBonusGained} EXP)`
                  : ''}
                {reward.levelUp
                  ? ` · NAIK LEVEL ke Lv.${reward.newLevel >= 999999 ? '∞' : reward.newLevel}!${
                      reward.coinsGained && reward.coinsGained > 0
                        ? ` (+${reward.coinsGained.toLocaleString('id-ID')} Koin)`
                        : ''
                    }`
                  : ''}
              </span>
              {reward.isDoubleExp && (
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-600 dark:text-amber-300 text-[10px] font-extrabold">
                  2x VIP EXP
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {reward.newlyUnlockedFrame && (
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/35 text-emerald-600 dark:text-emerald-300 font-extrabold hover:underline"
                >
                  <span>Frame Baru: {reward.newlyUnlockedFrame.name}</span>
                </Link>
              )}
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-600 dark:text-amber-300 font-bold font-mono-tabular">
                <Flame className="w-3.5 h-3.5" />
                Streak {reward.streak} Hari
              </span>
            </div>
          </div>
        )}

        {/* Dual-Engine Video Player Container */}
        <div
          className={`grid grid-cols-1 gap-6 ${
            theaterMode ? 'lg:grid-cols-1' : 'lg:grid-cols-3'
          }`}
        >
          <div
            className={`${
              theaterMode
                ? 'lg:col-span-1'
                : showWatchParty
                  ? 'lg:col-span-2'
                  : 'lg:col-span-2'
            } space-y-4`}
          >
            <SectionErrorBoundary
              label="pemutar video"
              resetKey={`${episodeId}-${activeUrl || activeServerName}-${reloadNonce}`}
            >
            <div
              className={`relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-slate-200 dark:border-white/10 shadow-2xl ${
                lightsOff ? 'z-40 ring-1 ring-amber-400/20' : ''
              }`}
            >
              {loading || switchingMirror ? (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-xs text-gray-300">
                  <RefreshCw className="w-6 h-6 text-[#E84A18] animate-spin" />
                  <span>
                    {switchingMirror
                      ? 'Mengalihkan ke server cadangan...'
                      : 'Menyiapkan video player HD...'}
                  </span>
                </div>
              ) : !authLoading && !adUnlocked && !isPremium ? (
                <InStreamPreRollAd
                  poster={
                    stream?.poster
                      ? resolveFallbackPosterUrl(
                          stream.poster,
                          0,
                          stream.seriesTitle || stream.title,
                          stream.episodeId || episodeId,
                          stream.type
                        )
                      : navState?.poster
                  }
                  episodeTitle={stream?.title || navState?.seriesTitle || 'Episode HD'}
                  onComplete={() => {
                    setNextAdSeconds(MIDROLL_INTERVAL_SECONDS);
                    setAdPassLabel(getAdPassRemainingLabel());
                    setAdUnlocked(true);
                  }}
                  onUpgradeVip={() => navigate('/profile', { replace: true })}
                />
              ) : isCurrentBlockedInIframe ? (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center bg-[#111319]">
                  <p className="text-xs sm:text-sm text-gray-200 font-semibold max-w-md">
                    Mirror ini tidak mendukung pemutaran di dalam player. Silakan pindah ke server mirror lain:
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    {stream && stream.servers.length > 1 && (
                      <button
                        type="button"
                        onClick={handleCycleMirror}
                        className="px-4 py-2 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Pindah Server Lain</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setReloadNonce((n) => n + 1)}
                      className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Muat Ulang Episode</span>
                    </button>
                  </div>
                </div>
              ) : allSourcesExhausted ? (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center bg-[#111319]">
                  <p className="text-xs sm:text-sm text-gray-200 font-semibold max-w-md">
                    Semua sumber video gagal dimuat untuk episode ini. Silakan ambil Mirror Source dari CDN alternatif atau muat ulang episode.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={fetchingMirrorSource}
                      onClick={() =>
                        void fetchMirrorSourceFromAlternativeCdn({
                          targetQuality: selectedResolution === 'auto' ? '1080p' : selectedResolution,
                          reason: 'Manual Mirror Source recovery from exhausted state',
                          autoActivate: true,
                          forceManual: true,
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Layers className={`w-3.5 h-3.5 ${fetchingMirrorSource ? 'animate-spin' : ''}`} />
                      <span>{fetchingMirrorSource ? 'Mencari CDN...' : 'Mirror Source'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setQualityDrawerOpen(true)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Kualitas &amp; Mirror</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setReloadNonce((n) => n + 1)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Muat Ulang Episode</span>
                    </button>
                  </div>
                </div>
              ) : activeUrl && useNativeVideoTag ? (
                <div
                  className="relative w-full h-full bg-black"
                  style={
                    playerBrightness !== 1
                      ? { filter: `brightness(${playerBrightness})` }
                      : undefined
                  }
                >
                  <video
                    ref={videoRef}
                    key={activeUrl}
                    src={useHlsEngine ? undefined : resolveApiUrl(activeUrl)}
                    poster={
                      stream?.poster
                        ? resolveFallbackPosterUrl(
                            stream.poster,
                            0,
                            stream.seriesTitle || stream.title,
                            stream.episodeId || episodeId,
                            stream.type
                          )
                        : undefined
                    }
                    controls
                    playsInline
                    autoPlay
                    crossOrigin={useHlsEngine ? 'anonymous' : undefined}
                    onLoadedMetadata={handleNativeVideoReady}
                    onCanPlay={handleNativeVideoReady}
                    onPlaying={() => {
                      setWatchPartyIsPlaying(true);
                      handleNativeVideoReady();
                    }}
                    onTimeUpdate={() => syncVideoPlaybackProgress(false, false)}
                    onPause={() => {
                      setWatchPartyIsPlaying(false);
                      clearRebufferingState();
                      syncVideoPlaybackProgress(true, false);
                    }}
                    onEnded={() => {
                      setWatchPartyIsPlaying(false);
                      clearRebufferingState();
                      syncVideoPlaybackProgress(true, true);
                    }}
                    onWaiting={() => markRebufferingStart('video waiting event')}
                    onStalled={() => markRebufferingStart('video stalled event')}
                    onError={useHlsEngine && Hls.isSupported() ? undefined : handleNativeVideoError}
                    className="w-full h-full object-contain bg-black"
                  >
                    {subLang !== 'off' &&
                      APP_LANGUAGES.map((l) => {
                        const realSub = stream?.subtitles?.find((s) => s.lang === l.code);
                        return (
                          <track
                            key={`${l.code}-${realSub ? 'real' : 'gen'}`}
                            kind="subtitles"
                            srcLang={l.code}
                            label={l.subLabel}
                            default={subLang === l.code}
                            src={
                              realSub
                                ? resolveApiUrl(realSub.url)
                                : buildWebVttDataUrl(
                                    l.code,
                                    stream?.seriesTitle || stream?.title || 'ZoneStream',
                                    stream?.episodeNumber || '1'
                                  )
                            }
                          />
                        );
                      })}
                  </video>

                  {/* Custom Styled & Dual Subtitle Overlay */}
                  {subLang !== 'off' && (dualCueText.primary || dualCueText.secondary) && (
                    <div
                      aria-live="polite"
                      className="absolute inset-x-4 z-[15] pointer-events-none flex flex-col items-center gap-1 text-center"
                      style={{ bottom: `${playerPrefs.subtitleStyle.bottomOffsetPx}px` }}
                    >
                      {dualCueText.primary && (
                        <span
                          className="px-2.5 py-0.5 rounded-md font-semibold leading-snug max-w-[92%]"
                          style={{
                            fontSize: SUBTITLE_FONT_SIZE_MAP[playerPrefs.subtitleStyle.fontSize].cssPx,
                            color: playerPrefs.subtitleStyle.color,
                            backgroundColor: `rgba(0, 0, 0, ${playerPrefs.subtitleStyle.bgOpacity / 100})`,
                            textShadow: '0 1px 3px rgba(0,0,0,0.95)',
                          }}
                        >
                          {dualCueText.primary}
                        </span>
                      )}
                      {playerPrefs.subtitleStyle.dualEnabled &&
                        dualCueText.secondary &&
                        playerPrefs.subtitleStyle.secondaryLang !== subLang && (
                          <span
                            className="px-2 py-0.5 rounded-md font-medium leading-snug max-w-[90%] opacity-95"
                            style={{
                              fontSize: `calc(${SUBTITLE_FONT_SIZE_MAP[playerPrefs.subtitleStyle.fontSize].cssPx} * 0.82)`,
                              color: '#E2E8F0',
                              backgroundColor: `rgba(0, 0, 0, ${Math.max(20, playerPrefs.subtitleStyle.bgOpacity - 10) / 100})`,
                              textShadow: '0 1px 2px rgba(0,0,0,0.95)',
                            }}
                          >
                            {dualCueText.secondary}
                          </span>
                        )}
                    </div>
                  )}

                  {/* Mobile Touch Gesture Overlay (double-tap ±10s, vertical swipe brightness/volume) */}
                  <PlayerGestureLayer
                    videoRef={videoRef}
                    brightness={playerBrightness}
                    onChangeBrightness={setPlayerBrightness}
                    disabled={!adUnlocked || loading || switchingMirror}
                  />

                  {/* Skip Intro Button */}
                  <SkipIntroButton
                    visible={adUnlocked && !loading && showSkipIntro && nextEpCountdown === null}
                    skipSeconds={playerPrefs.introSkipSeconds}
                    onSkip={handleSkipIntro}
                  />

                  {/* Next Episode Autoplay Countdown */}
                  {stream?.nextEpisode && (
                    <NextEpisodeCountdownCard
                      visible={nextEpCountdown !== null}
                      nextTitle={stream.nextEpisode.title}
                      nextNumber={
                        stream.episodesList?.find(
                          (e) => e.episodeId === stream.nextEpisode?.episodeId
                        )?.episodeNumber
                      }
                      countdown={nextEpCountdown ?? 0}
                      totalSeconds={playerPrefs.nextEpisodeCountdownSec}
                      onPlayNow={() => {
                        const targetId = stream.nextEpisode!.episodeId;
                        setNextEpCountdown(null);
                        handleSwitchEpisode(targetId);
                      }}
                      onCancel={() => {
                        nextEpCancelledRef.current = true;
                        setNextEpCountdown(null);
                      }}
                    />
                  )}
                </div>
              ) : activeUrl ? (
                <iframe
                  key={activeUrl}
                  src={activeUrl}
                  title={stream?.title || 'ZoneStream Player'}
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                  onLoad={handleNativeVideoReady}
                  onError={() =>
                    void triggerAutoSwitchSource({
                      category: 'iframe_error',
                      reason: 'Pemutar embed gagal dimuat di dalam frame',
                      sourceUrl: activeUrl,
                    })
                  }
                  className="w-full h-full border-0"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-xs text-gray-300 p-6 text-center bg-[#111319]">
                  <p className="max-w-md font-medium">
                    {stream && stream.servers.length > 0
                      ? 'Server utama sedang sibuk. Silakan klik tombol di bawah untuk beralih ke mirror cadangan:'
                      : 'Video untuk episode ini sedang diproses atau belum tersedia di server mirror saat ini.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={fetchingMirrorSource}
                      onClick={() =>
                        void fetchMirrorSourceFromAlternativeCdn({
                          targetQuality: selectedResolution === 'auto' ? '1080p' : selectedResolution,
                          reason: 'Manual Mirror Source recovery from empty player',
                          autoActivate: true,
                          forceManual: true,
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-bold inline-flex items-center gap-1.5"
                    >
                      <Layers className={`w-3.5 h-3.5 ${fetchingMirrorSource ? 'animate-spin' : ''}`} />
                      <span>{fetchingMirrorSource ? 'Mengambil Mirror CDN...' : 'Mirror Source'}</span>
                    </button>
                    {stream && stream.servers.length > 0 && (
                      <button
                        type="button"
                        onClick={handleCycleMirror}
                        className="px-4 py-2 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white font-bold inline-flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Coba Mirror Cadangan</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setReloadNonce((n) => n + 1)}
                      className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Muat Ulang</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Active Subtitle Badge Indicator in Top-Left of Video */}
              {adUnlocked && !loading && activeSubObj && (
                <div className="absolute top-3 left-3 z-10 pointer-events-none px-2.5 py-1 rounded-lg bg-black/80 border border-white/15 text-[11px] font-bold text-white flex items-center gap-1.5 shadow-lg">
                  <CountryFlagBadge countryCode={activeSubObj.countryCode} size="xs" />
                  <span>{activeSubObj.subLabel} Aktif</span>
                </div>
              )}

              {/* Live Flying Danmaku Bullet Comments Overlay */}
              {adUnlocked && !loading && (
                <DanmakuVideoOverlay bullets={danmakuBullets} enabled={danmakuEnabled} />
              )}

              {/* Development-Only Stream Health Diagnostics Debug Overlay */}
              {import.meta.env.DEV && (
                <StreamDiagnosticsOverlay
                  episodeId={episodeId}
                  mediaType={type}
                  activeServerName={activeServerName}
                  activeServerQuality={activeServerQuality}
                  activeStreamType={activeStreamType}
                  activeUrl={activeUrl}
                  totalServers={stream?.servers?.length ?? 0}
                  failedServersCount={failedServersCount}
                  allSourcesExhausted={allSourcesExhausted}
                  loading={loading}
                  switchingMirror={switchingMirror}
                  videoRef={videoRef}
                  hlsLevelLabel={hlsLevelLabel}
                  hlsBandwidthKbps={hlsBandwidthKbps}
                  streamRttMs={streamRttMs}
                  streamAvgRttMs={streamAvgRttMs}
                  lastRttSource={lastRttSource}
                  isOnline={isOnline}
                  connectionType={connectionType}
                  downlinkMbps={downlinkMbps}
                  isRebuffering={isRebuffering}
                  rebufferingElapsedMs={rebufferingElapsedMs}
                  rebufferThresholdMs={REBUFFER_SWITCH_THRESHOLD_MS}
                  rebufferSwitchCount={rebufferSwitchCount}
                  nearestCdnSummary={nearestCdnSummary}
                  cdnProbes={cdnProbes}
                  events={diagnosticEvents}
                  onClearEvents={() => setDiagnosticEvents([])}
                />
              )}
            </div>
            </SectionErrorBoundary>

            {adUnlocked && !loading && activeUrl && !useNativeVideoTag && !allSourcesExhausted && (
              <div className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-2 min-w-0">
                  <Server className="w-3.5 h-3.5 text-[#E84A18] shrink-0" />
                  <span className="text-slate-600 dark:text-gray-300 truncate">
                    Server <strong className="text-slate-900 dark:text-white">{activeServerName || 'Embed'}</strong> error atau tidak bisa diputar?
                  </span>
                  {embedElapsedSec > 0 && (
                    <span
                      title="Waktu tonton tersimpan otomatis untuk Lanjutkan Menonton"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-mono-tabular font-bold shrink-0"
                    >
                      <Timer className="w-3 h-3" />
                      <span>
                        {String(Math.floor(embedElapsedSec / 60)).padStart(2, '0')}:
                        {String(embedElapsedSec % 60).padStart(2, '0')}
                      </span>
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleCycleMirror()}
                    className="min-h-[32px] px-2.5 rounded-lg bg-[#E84A18] hover:bg-[#F35B2B] text-white font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Ganti Mirror</span>
                  </button>
                  <button
                    type="button"
                    disabled={fetchingMirrorSource}
                    onClick={() =>
                      void fetchMirrorSourceFromAlternativeCdn({
                        targetQuality: selectedResolution === 'auto' ? '1080p' : selectedResolution,
                        reason: 'Manual CDN mirror lookup from embed fallback bar',
                        autoActivate: true,
                        forceManual: true,
                      })
                    }
                    className="min-h-[32px] px-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Layers className={`w-3 h-3 ${fetchingMirrorSource ? 'animate-spin' : ''}`} />
                    <span>{fetchingMirrorSource ? 'Mencari...' : 'Cari CDN'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(true)}
                    className="min-h-[32px] px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-gray-200 font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Flag className="w-3 h-3 text-rose-500" />
                    <span>Lapor</span>
                  </button>
                  <a
                    href={activeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[32px] px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-gray-200 font-bold inline-flex items-center gap-1 transition-colors"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Buka Sumber</span>
                  </a>
                </div>
              </div>
            )}

            {/* Live Danmaku (Bullet Comments) Control & Input Bar */}
            {adUnlocked && !loading && (
              <DanmakuControlBar
                episodeId={episodeId}
                enabled={danmakuEnabled}
                onToggleEnabled={toggleDanmaku}
                onBulletSent={appendDanmakuBullet}
              />
            )}

            {/* Stream Control Strip, Mobile-Friendly Quality Drawer Trigger & 4-Language Subtitle Bar */}
            {adUnlocked && !loading && (
              <div className="space-y-2.5">
                {autoSwitchNotice && (
                  <div className="px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-semibold flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    <span>{autoSwitchNotice}</span>
                  </div>
                )}

                {/* Unified Stream Quality, Bitrate & Mirror Control Bar */}
                <div className="rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/[0.07] p-3 sm:px-4 sm:py-3 shadow-sm space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                    {/* Active Stream & Bitrate Readout (Tappable to open Quality Drawer on mobile) */}
                    <button
                      type="button"
                      onClick={() => setQualityDrawerOpen(true)}
                      className="min-h-[44px] flex items-center justify-between sm:justify-start gap-2.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-[#1A1D28] dark:hover:bg-[#232735] border border-slate-200/80 dark:border-white/[0.06] text-left transition-colors min-w-0"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <SlidersHorizontal className="w-4 h-4 text-[#E84A18] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {activeServerName || 'Server Utama'}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-mono-tabular truncate">
                            <span className="font-semibold text-[#E84A18]">
                              {selectedResolution === 'auto' ? 'Auto' : selectedResolution}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {hlsBandwidthKbps > 0
                                ? formatBitrate(hlsBandwidthKbps, 'kbps')
                                : measuredThroughputKbps > 0
                                ? formatBitrate(measuredThroughputKbps, 'kbps')
                                : useHlsEngine
                                ? 'Direct HLS'
                                : useNativeVideoTag
                                ? 'Direct MP4'
                                : 'Mirror Embed'}
                            </span>
                            {stream && stream.servers.length > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{stream.servers.length} mirror</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#E84A18] whitespace-nowrap shrink-0">
                        Ubah
                      </span>
                    </button>

                    {/* Thumb-Friendly Primary Controls (Min 44px touch targets) */}
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0 shrink-0">
                      <div className="hidden md:inline-flex items-center rounded-xl bg-slate-100 dark:bg-[#1B1E26] border border-slate-200 dark:border-white/10 p-1 gap-0.5">
                        {(['auto', '1080p', '720p'] as ResolutionOption[]).map((resOpt) => {
                          const isSelected = selectedResolution === resOpt;
                          return (
                            <button
                              key={resOpt}
                              type="button"
                              onClick={() => void handleSelectResolution(resOpt)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                                isSelected
                                  ? 'bg-[#E84A18] text-white'
                                  : 'text-slate-600 dark:text-gray-300 hover:bg-white/60 dark:hover:bg-white/10'
                              }`}
                            >
                              {resOpt === 'auto' ? 'Auto' : resOpt}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => setQualityDrawerOpen(true)}
                        className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Gauge className="w-4 h-4" />
                        <span>Kualitas &amp; Mirror</span>
                      </button>

                      <button
                        type="button"
                        disabled={fetchingMirrorSource || switchingMirror}
                        onClick={() =>
                          void fetchMirrorSourceFromAlternativeCdn({
                            targetQuality:
                              selectedResolution === 'auto' ? '1080p' : selectedResolution,
                            reason: 'Manual Mirror Source CDN button',
                            autoActivate: true,
                            forceManual: true,
                          })
                        }
                        title="Ambil stream dari CDN alternatif jika server 1080p 404 atau gagal dimuat"
                        className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-700 dark:text-sky-300 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
                      >
                        <Layers
                          className={`w-3.5 h-3.5 ${fetchingMirrorSource ? 'animate-spin' : ''}`}
                        />
                        <span>{fetchingMirrorSource ? 'Mencari CDN...' : 'Mirror Source'}</span>
                      </button>

                      {useNativeVideoTag && (
                        <>
                          <select
                            aria-label="Kecepatan Putar"
                            value={playerPrefs.playbackRate}
                            onChange={(e) =>
                              handleUpdatePlayerPrefs({ playbackRate: Number(e.target.value) })
                            }
                            className="min-h-[44px] px-2.5 rounded-xl bg-slate-100 dark:bg-[#1B1E26] border border-slate-200 dark:border-white/10 text-xs font-bold font-mono-tabular text-slate-700 dark:text-gray-200 focus:outline-none focus:border-[#E84A18] shrink-0"
                          >
                            {PLAYBACK_SPEEDS.map((spd) => (
                              <option key={spd} value={spd}>
                                {spd}x
                              </option>
                            ))}
                          </select>

                          {pipSupported && (
                            <button
                              type="button"
                              onClick={() => void handleTogglePiP()}
                              title="Picture-in-Picture"
                              aria-label="Aktifkan Picture-in-Picture"
                              className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#1B1E26] dark:hover:bg-[#242834] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-gray-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                            >
                              <PictureInPicture2 className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">PiP</span>
                            </button>
                          )}
                        </>
                      )}

                      {useHlsEngine && (
                        <button
                          type="button"
                          disabled={offlineCaching}
                          onClick={() => void handleSaveStreamOffline()}
                          title="Simpan manifes & segmen video ke Service Worker untuk ditonton saat offline atau koneksi tidak stabil"
                          className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-colors disabled:opacity-70 whitespace-nowrap shrink-0 ${
                            offlineManifestCached && !offlineCaching
                              ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700 dark:bg-[#1B1E26] dark:hover:bg-[#242834] dark:border-white/10 dark:text-gray-200'
                          }`}
                        >
                          {offlineCaching ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>
                                Cache {offlineCachedSegments}/{offlineTargetSegments || '...'}
                              </span>
                            </>
                          ) : offlineManifestCached ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>
                                Offline Ready
                                {offlineCachedSegments > 0 ? ` (${offlineCachedSegments})` : ''}
                              </span>
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" />
                              <span>Simpan Offline</span>
                            </>
                          )}
                        </button>
                      )}

                      {(() => {
                        const externalPlayerUrl = useHlsEngine
                          ? stream?.servers?.find(
                              (s) =>
                                s.url &&
                                /^https?:\/\//i.test(s.url) &&
                                !isHlsStream(s.url, s.streamType)
                            )?.url || ''
                          : /^https?:\/\//i.test(activeUrl)
                          ? activeUrl
                          : '';
                        if (!externalPlayerUrl) return null;
                        return (
                          <a
                            href={externalPlayerUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#1B1E26] dark:hover:bg-[#232732] text-slate-700 dark:text-gray-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Eksternal</span>
                          </a>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                {/* 4-Language Subtitle Selector Bar (Sub Indo, Sub English, Sub Jepang, Sub Mandarin) */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/[0.07] text-xs shadow-sm">
                  <div className="flex items-center gap-2 text-slate-800 dark:text-gray-200 font-bold">
                    <Subtitles className="w-4 h-4 text-[#E84A18]" />
                    <span>{t.subtitleLabel}:</span>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
                    {APP_LANGUAGES.map((l) => {
                      const active = subLang === l.code;
                      return (
                        <button
                          key={l.code}
                          type="button"
                          onClick={() => changeSubtitle(l.code)}
                          className={`min-h-[40px] px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-[#E84A18] text-white shadow-sm shadow-[#E84A18]/30'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-[#1B1E26] dark:hover:bg-[#242834] dark:text-gray-300'
                          }`}
                        >
                          <CountryFlagBadge countryCode={l.countryCode} size="xs" />
                          <span>{l.subLabel}</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => changeSubtitle('off')}
                      className={`min-h-[40px] px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 transition-all whitespace-nowrap shrink-0 ${
                        subLang === 'off'
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-[#1B1E26] dark:text-gray-400'
                      }`}
                    >
                      <Globe className="w-3 h-3" />
                      <span>{t.subOff}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubtitlePanelOpen(true)}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 bg-[#E84A18]/12 hover:bg-[#E84A18]/20 text-[#E84A18] transition-colors whitespace-nowrap shrink-0"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>Gaya &amp; Skip</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Series Avatar, Title & Episode Info + Action Row (Matching Reference Screenshot) */}
            <div className="pt-1 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  {stream?.poster && (
                    <img
                      src={resolveFallbackPosterUrl(
                        stream.poster,
                        0,
                        stream.seriesTitle || stream.title,
                        stream.episodeId || episodeId,
                        stream.type
                      )}
                      alt={stream.seriesTitle || stream.title}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover shrink-0 border border-white/15 shadow-md"
                    />
                  )}
                  <div className="min-w-0">
                    <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate">
                      {stream?.seriesTitle || stream?.title || episodeId}
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-[#9CA3AF] font-medium mt-0.5">
                      {stream?.type === 'movie'
                        ? 'Full Movie HD • Film • Siap Diputar'
                        : `Episode ${stream?.episodeNumber || '1'} • Sub Indo HD • Update Real-Time`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={!stream?.prevEpisode}
                    onClick={() =>
                      stream?.prevEpisode && handleSwitchEpisode(stream.prevEpisode.episodeId)
                    }
                    className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#1D202A] dark:hover:bg-[#272B38] disabled:opacity-40 text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span className="hidden sm:inline">Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={!stream?.nextEpisode}
                    onClick={() =>
                      stream?.nextEpisode && handleSwitchEpisode(stream.nextEpisode.episodeId)
                    }
                    className="min-h-[38px] px-3 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] disabled:opacity-40 text-xs font-bold text-white flex items-center gap-1"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Episode Progress Indicator & Compact Auto-Next Status */}
              {adUnlocked && !loading && (useNativeVideoTag || episodeProgressPct > 0) && (
                <div className="rounded-xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/[0.06] px-3 py-2 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="font-semibold text-slate-600 dark:text-gray-300">
                        Progres Episode {stream?.episodeNumber || '1'}
                      </span>
                      <span className="font-mono-tabular font-bold text-[#E84A18]">
                        {episodeProgressPct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#E84A18] rounded-full transition-all duration-300"
                        style={{ width: `${episodeProgressPct}%` }}
                      />
                    </div>
                  </div>
                  {stream?.nextEpisode && (
                    <button
                      type="button"
                      onClick={() => handleSwitchEpisode(stream.nextEpisode!.episodeId)}
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#E84A18]/15 hover:bg-[#E84A18] text-[#E84A18] hover:text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors shrink-0"
                    >
                      <span>Lanjut</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Compact Horizontal Numbered Episode List Bar */}
              {stream && stream.episodesList.length > 0 && (
                <div className="pt-1">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                      Episode ({stream.episodesList.length})
                    </h2>
                    <button
                      type="button"
                      onClick={handleBack}
                      className="text-xs font-extrabold text-[#E84A18] hover:underline"
                    >
                      Lihat Semua
                    </button>
                  </div>

                  <div className="flex items-center gap-2 overflow-x-auto pb-1.5 no-scrollbar">
                    {stream.episodesList.map((ep, idx) => {
                      const current = ep.episodeId === episodeId;
                      const watched = watchedSet.has(ep.episodeId);
                      const epNum = ep.episodeNumber || String(idx + 1);
                      return (
                        <button
                          key={`${ep.episodeId}-${idx}`}
                          type="button"
                          onClick={() => handleSwitchEpisode(ep.episodeId)}
                          title={watched ? `Episode ${epNum} (Sudah ditonton)` : `Episode ${epNum}`}
                          className={`relative min-w-[44px] sm:min-w-[50px] h-[38px] sm:h-[42px] px-2.5 rounded-xl text-xs sm:text-sm font-extrabold shrink-0 transition-colors flex items-center justify-center ${
                            current
                              ? 'bg-white text-slate-950 border-2 border-white shadow-md'
                              : watched
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/25'
                                : 'bg-slate-900/90 dark:bg-[#15171E] text-white border border-[#E84A18]/70 hover:bg-[#E84A18]/20'
                          }`}
                        >
                          {epNum}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Compact Quick Mirror Strip (Drawer handles detailed bitrate & full mirror list) */}
            {stream && stream.servers.length > 0 && (
              <div className="rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/5 p-3.5 sm:p-4 shadow-sm dark:shadow-none">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <Server className="w-4 h-4 text-[#E84A18]" />
                    <span>Mirror Cepat ({stream.servers.length})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQualityDrawerOpen(true)}
                    className="text-xs font-bold text-[#E84A18] hover:underline inline-flex items-center gap-1"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Semua Kualitas &amp; Bitrate</span>
                  </button>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                  {stream.servers.map((srv, idx) => {
                    const active = activeServerName === srv.name;
                    const qText =
                      srv.quality ||
                      (srv.streamType === 'mp4' || srv.streamType === 'hls' ? 'HD' : '');
                    return (
                      <button
                        key={`${srv.name}-${idx}`}
                        type="button"
                        onClick={() => handleSelectServer(srv, idx)}
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#E84A18] text-white shadow-md shadow-[#E84A18]/25'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-[#1B1E26] dark:hover:bg-[#232732] dark:text-gray-200 border border-transparent dark:border-white/5'
                        }`}
                      >
                        <span>{srv.name}</span>
                        {qText && !srv.name.toLowerCase().includes(qText.toLowerCase()) && (
                          <span className="text-[11px] font-semibold opacity-80">· {qText}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Community Comments under Video Player (lazy loaded) */}
            <SectionErrorBoundary label="Komentar">
              <Suspense
                fallback={
                  <div className="rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/5 p-5 text-xs text-slate-400 text-center">
                    Memuat komentar...
                  </div>
                }
              >
                <CommentSection
                  mediaKey={`${type}:${stream?.seriesId || episodeId}`}
                  mediaTitle={stream?.seriesTitle || stream?.title || episodeId}
                  episodeTitle={stream?.title}
                />
              </Suspense>
            </SectionErrorBoundary>
          </div>

          {/* Right Sidebar: Adsterra 300x250 + Searchable Episode Picker */}
          {!theaterMode && !showWatchParty && (
            <div className="space-y-4">
              {!isPremium && <AdsterraBanner300x250 />}

              {stream && stream.episodesList.length > 0 && (
                <WatchEpisodeSidebar
                  episodes={stream.episodesList}
                  currentEpisodeId={episodeId}
                  watchedSet={watchedSet}
                  onSelectEpisode={handleSwitchEpisode}
                  showVipBadge={type !== 'movie'}
                />
              )}
            </div>
          )}

          {/* Watch Party Sidebar (lazy loaded) */}
          {showWatchParty && (
            <SectionErrorBoundary label="Watch Party">
              <Suspense fallback={null}>
                <WatchPartySidebar
                  episodeId={episodeId}
                  seriesTitle={stream?.seriesTitle || stream?.title || 'Watch Party'}
                  mediaType={type === 'anime' ? 'anime' : type === 'movie' ? 'movie' : 'donghua'}
                  poster={stream?.poster || navState?.poster || ''}
                  roomId={customRoomId}
                  isOpen={showWatchParty}
                  onClose={() => setShowWatchParty(false)}
                  currentTimeSeconds={watchPartyVideoTime}
                  isPlayingVideo={watchPartyIsPlaying}
                  onRemoteSync={({ isPlaying, currentTime }) => {
                    const videoEl = videoRef.current;
                    if (!videoEl || !useNativeVideoTag) return;
                    try {
                      if (Math.abs(videoEl.currentTime - currentTime) > 3) {
                        videoEl.currentTime = currentTime;
                      }
                      if (isPlaying) void videoEl.play().catch(() => {});
                      else videoEl.pause();
                    } catch {
                      // ignore sync failure
                    }
                  }}
                />
              </Suspense>
            </SectionErrorBoundary>
          )}
        </div>
      </div>

      {/* Dedicated Quality & Mirror Selector Drawer (lazy loaded) */}
      {qualityDrawerOpen && (
        <SectionErrorBoundary label="Pilihan Kualitas">
          <Suspense fallback={null}>
            <QualitySelectorDrawer
              open={qualityDrawerOpen}
              onClose={() => setQualityDrawerOpen(false)}
              selectedResolution={selectedResolution}
              onSelectResolution={(resOpt) => void handleSelectResolution(resOpt)}
              onSelectHlsLevel={handleSelectHlsLevel}
              activeHlsLevelIndex={activeHlsLevelIndex}
              hlsLevels={hlsLevels}
              hlsLevelLabel={hlsLevelLabel}
              activeBitrateKbps={hlsBandwidthKbps}
              measuredThroughputKbps={measuredThroughputKbps}
              activeStreamType={activeStreamType}
              activeServerName={activeServerName}
              activeServerQuality={activeServerQuality}
              servers={stream?.servers || []}
              failedServerKeys={failedServerKeys}
              switchingMirror={switchingMirror}
              fetchingMirrorSource={fetchingMirrorSource}
              onSelectServer={(srv, idx) => void handleSelectServer(srv, idx)}
              onFetchMirrorSource={() =>
                void fetchMirrorSourceFromAlternativeCdn({
                  targetQuality: selectedResolution === 'auto' ? '1080p' : selectedResolution,
                  reason: 'Manual Mirror Source from Quality Drawer',
                  autoActivate: true,
                  forceManual: true,
                })
              }
              onCycleMirror={() => void handleCycleMirror()}
              cdnProbes={cdnProbes}
              streamRttMs={streamRttMs}
              probingLatency={probingLatency}
              onProbeLatency={() => void handleProbeServerLatency()}
            />
          </Suspense>
        </SectionErrorBoundary>
      )}

      {/* Subtitle Styling, Dual Subtitles & Auto-Skip Settings Panel (lazy loaded) */}
      {subtitlePanelOpen && (
        <SectionErrorBoundary label="Pengaturan Subtitle">
          <Suspense fallback={null}>
            <SubtitleSettingsPanel
              open={subtitlePanelOpen}
              onClose={() => setSubtitlePanelOpen(false)}
              primaryLang={subLang}
              onChangePrimaryLang={(code) => changeSubtitle(code as typeof subLang)}
              prefs={playerPrefs}
              onUpdatePrefs={handleUpdatePlayerPrefs}
              onUpdateSubtitleStyle={handleUpdateSubtitleStyle}
              onResetDefaults={handleResetPlayerPrefs}
            />
          </Suspense>
        </SectionErrorBoundary>
      )}

      {/* Keyboard Shortcuts Cheat Sheet Modal */}
      <KeyboardShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {/* Report Broken Stream Modal */}
      <ReportStreamModal
        open={reportModalOpen}
        episodeId={episodeId}
        mediaType={type}
        title={stream?.seriesTitle || stream?.title || episodeId}
        serverName={activeServerName}
        onClose={() => setReportModalOpen(false)}
      />

      <DokuCheckoutModal
        open={vipModalOpen}
        onClose={() => setVipModalOpen(false)}
      />
    </Layout>
  );
}
