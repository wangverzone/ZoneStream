import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bug,
  Check,
  Copy,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';

export type DiagnosticEventLevel = 'error' | 'warn' | 'switch' | 'info';

export interface StreamDiagnosticEvent {
  id: string;
  timestamp: string;
  level: DiagnosticEventLevel;
  category: string;
  message: string;
  serverName?: string;
  httpStatus?: number;
  code?: string | number;
  url?: string;
}

export interface StreamHealthMetrics {
  readyState: number;
  readyStateLabel: string;
  networkState: number;
  networkStateLabel: string;
  bufferedAheadSec: number;
  currentTimeSec: number;
  durationSec: number;
  resolution: string;
  droppedFrames: number;
  totalFrames: number;
  paused: boolean;
  ended: boolean;
  hlsLevelLabel: string;
  hlsBandwidthKbps: number;
}

export interface CdnLatencyProbeResult {
  name: string;
  url: string;
  rttMs: number | null;
  reachable: boolean;
  status?: number;
}

export interface StreamDiagnosticsOverlayProps {
  episodeId: string;
  mediaType: string;
  activeServerName: string;
  activeServerQuality: string;
  activeStreamType: 'mp4' | 'hls' | 'embed';
  activeUrl: string;
  totalServers: number;
  failedServersCount: number;
  allSourcesExhausted: boolean;
  loading: boolean;
  switchingMirror: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  hlsLevelLabel: string;
  hlsBandwidthKbps: number;
  streamRttMs: number | null;
  streamAvgRttMs: number | null;
  lastRttSource?: string;
  isOnline?: boolean;
  connectionType?: string;
  downlinkMbps?: number | null;
  isRebuffering?: boolean;
  rebufferingElapsedMs?: number;
  rebufferThresholdMs?: number;
  rebufferSwitchCount?: number;
  nearestCdnSummary?: string;
  cdnProbes?: CdnLatencyProbeResult[];
  events: StreamDiagnosticEvent[];
  onClearEvents: () => void;
}

const READY_STATE_LABELS = [
  'HAVE_NOTHING',
  'HAVE_METADATA',
  'HAVE_CURRENT_DATA',
  'HAVE_FUTURE_DATA',
  'HAVE_ENOUGH_DATA',
];

const NETWORK_STATE_LABELS = [
  'NETWORK_EMPTY',
  'NETWORK_IDLE',
  'NETWORK_LOADING',
  'NETWORK_NO_SOURCE',
];

function computeBufferedAhead(video: HTMLVideoElement): number {
  const { buffered, currentTime } = video;
  if (!buffered || buffered.length === 0) return 0;
  for (let i = 0; i < buffered.length; i++) {
    const start = buffered.start(i);
    const end = buffered.end(i);
    if (currentTime >= start - 0.5 && currentTime <= end) {
      return Math.max(0, Number((end - currentTime).toFixed(1)));
    }
  }
  const lastEnd = buffered.end(buffered.length - 1);
  return Math.max(0, Number((lastEnd - currentTime).toFixed(1)));
}

function formatClockTime(iso: string): string {
  try {
    const d = new Date(iso);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    const ms = String(d.getMilliseconds()).padStart(3, '0');
    return `${hh}:${mm}:${ss}.${ms}`;
  } catch {
    return iso;
  }
}

function formatStreamHost(rawUrl: string): string {
  if (!rawUrl) return '(empty)';
  try {
    const parsed = new URL(rawUrl, 'http://localhost');
    if (parsed.pathname === '/api/stream/hls-proxy') {
      const inner = parsed.searchParams.get('url');
      if (inner) {
        const innerUrl = new URL(inner);
        return `hls-proxy -> ${innerUrl.hostname}`;
      }
    }
    return parsed.hostname === 'localhost' ? parsed.pathname : parsed.hostname;
  } catch {
    return rawUrl;
  }
}

export function StreamDiagnosticsOverlay({
  episodeId,
  mediaType,
  activeServerName,
  activeServerQuality,
  activeStreamType,
  activeUrl,
  totalServers,
  failedServersCount,
  allSourcesExhausted,
  loading,
  switchingMirror,
  videoRef,
  hlsLevelLabel,
  hlsBandwidthKbps,
  streamRttMs,
  streamAvgRttMs,
  lastRttSource,
  isOnline = true,
  connectionType = 'unknown',
  downlinkMbps = null,
  isRebuffering = false,
  rebufferingElapsedMs = 0,
  rebufferThresholdMs = 3000,
  rebufferSwitchCount = 0,
  nearestCdnSummary = '',
  cdnProbes = [],
  events,
  onClearEvents,
}: StreamDiagnosticsOverlayProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [metrics, setMetrics] = useState<StreamHealthMetrics>({
    readyState: 0,
    readyStateLabel: READY_STATE_LABELS[0],
    networkState: 0,
    networkStateLabel: NETWORK_STATE_LABELS[0],
    bufferedAheadSec: 0,
    currentTimeSec: 0,
    durationSec: 0,
    resolution: '-',
    droppedFrames: 0,
    totalFrames: 0,
    paused: true,
    ended: false,
    hlsLevelLabel: '-',
    hlsBandwidthKbps: 0,
  });

  // Poll live HTML5 <video> stream health metrics every 1s in development mode
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const sampleMetrics = () => {
      const video = videoRef.current;
      if (!video) {
        setMetrics((prev) => ({
          ...prev,
          readyState: 0,
          readyStateLabel: activeStreamType === 'embed' ? 'IFRAME_EMBED' : READY_STATE_LABELS[0],
          networkState: 0,
          networkStateLabel:
            activeStreamType === 'embed' ? 'EXTERNAL_FRAME' : NETWORK_STATE_LABELS[0],
          bufferedAheadSec: 0,
          resolution: activeStreamType === 'embed' ? 'Iframe' : '-',
          hlsLevelLabel: hlsLevelLabel || '-',
          hlsBandwidthKbps,
        }));
        return;
      }

      const playbackQuality =
        typeof video.getVideoPlaybackQuality === 'function'
          ? video.getVideoPlaybackQuality()
          : null;

      setMetrics({
        readyState: video.readyState,
        readyStateLabel: READY_STATE_LABELS[video.readyState] || String(video.readyState),
        networkState: video.networkState,
        networkStateLabel: NETWORK_STATE_LABELS[video.networkState] || String(video.networkState),
        bufferedAheadSec: computeBufferedAhead(video),
        currentTimeSec: Number.isFinite(video.currentTime)
          ? Number(video.currentTime.toFixed(1))
          : 0,
        durationSec: Number.isFinite(video.duration) ? Number(video.duration.toFixed(1)) : 0,
        resolution:
          video.videoWidth > 0 && video.videoHeight > 0
            ? `${video.videoWidth}x${video.videoHeight}`
            : '-',
        droppedFrames: playbackQuality?.droppedVideoFrames ?? 0,
        totalFrames: playbackQuality?.totalVideoFrames ?? 0,
        paused: video.paused,
        ended: video.ended,
        hlsLevelLabel: hlsLevelLabel || '-',
        hlsBandwidthKbps,
      });
    };

    sampleMetrics();
    const timer = window.setInterval(sampleMetrics, 1000);
    return () => window.clearInterval(timer);
  }, [videoRef, activeStreamType, hlsLevelLabel, hlsBandwidthKbps]);

  // Strictly development mode only
  if (!import.meta.env.DEV) {
    return null;
  }

  const errorCount = events.filter((e) => e.level === 'error').length;
  const switchCount = events.filter((e) => e.level === 'switch').length;

  const navConnectionRtt =
    typeof navigator !== 'undefined'
      ? Number((navigator as unknown as { connection?: { rtt?: number } }).connection?.rtt || 0)
      : 0;
  const effectiveRttMs =
    streamRttMs !== null ? streamRttMs : navConnectionRtt > 0 ? navConnectionRtt : null;
  const effectiveRttSource =
    streamRttMs !== null ? lastRttSource || 'Stream' : navConnectionRtt > 0 ? 'NetInfo' : '-';

  const connectionStatusBadge = !isOnline
    ? { label: 'OFFLINE', style: 'text-red-300 bg-red-500/20 border-red-500/40' }
    : isRebuffering
    ? {
        label: `REBUFFER ${(rebufferingElapsedMs / 1000).toFixed(1)}s`,
        style: 'text-amber-300 bg-amber-500/20 border-amber-500/40',
      }
    : effectiveRttMs !== null && effectiveRttMs > 800
    ? { label: 'SLOW NET', style: 'text-orange-300 bg-orange-500/20 border-orange-500/40' }
    : effectiveRttMs !== null && effectiveRttMs <= 180
    ? { label: 'OPTIMAL', style: 'text-emerald-300 bg-emerald-500/20 border-emerald-500/40' }
    : { label: 'ONLINE', style: 'text-sky-300 bg-sky-500/20 border-sky-500/40' };

  const bufferHealth =
    activeStreamType === 'embed'
      ? { label: 'Iframe', style: 'text-sky-300 bg-sky-500/15 border-sky-500/35' }
      : metrics.ended
      ? { label: 'Ended', style: 'text-slate-300 bg-white/10 border-white/20' }
      : metrics.bufferedAheadSec >= 10
      ? { label: 'Optimal', style: 'text-emerald-300 bg-emerald-500/20 border-emerald-500/40' }
      : metrics.bufferedAheadSec >= 4
      ? { label: 'Healthy', style: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/35' }
      : metrics.bufferedAheadSec >= 1
      ? { label: 'Low', style: 'text-amber-300 bg-amber-500/20 border-amber-500/40' }
      : metrics.readyState >= 2
      ? { label: 'Critical', style: 'text-orange-300 bg-orange-500/20 border-orange-500/40' }
      : { label: 'Empty', style: 'text-red-300 bg-red-500/20 border-red-500/35' };

  const rttBadge =
    effectiveRttMs === null
      ? { label: 'Pending', style: 'text-slate-300 bg-white/10 border-white/20' }
      : effectiveRttMs <= 120
      ? { label: 'Fast', style: 'text-emerald-300 bg-emerald-500/20 border-emerald-500/40' }
      : effectiveRttMs <= 350
      ? { label: 'Normal', style: 'text-sky-300 bg-sky-500/15 border-sky-500/35' }
      : effectiveRttMs <= 800
      ? { label: 'Slow', style: 'text-amber-300 bg-amber-500/20 border-amber-500/40' }
      : { label: 'High', style: 'text-red-300 bg-red-500/20 border-red-500/35' };

  const healthStatus = !isOnline
    ? { label: 'OFFLINE', color: 'text-red-400 bg-red-500/20 border-red-500/40' }
    : allSourcesExhausted
    ? { label: 'EXHAUSTED', color: 'text-red-400 bg-red-500/20 border-red-500/40' }
    : loading || switchingMirror
    ? { label: 'SWITCHING', color: 'text-amber-300 bg-amber-500/20 border-amber-500/40' }
    : isRebuffering
    ? { label: 'REBUFFERING', color: 'text-amber-300 bg-amber-500/20 border-amber-500/40' }
    : activeStreamType === 'embed'
    ? { label: 'IFRAME', color: 'text-sky-300 bg-sky-500/20 border-sky-500/40' }
    : metrics.readyState >= 3
    ? { label: 'HEALTHY', color: 'text-emerald-300 bg-emerald-500/20 border-emerald-500/40' }
    : errorCount > 0
    ? { label: 'DEGRADED', color: 'text-orange-300 bg-orange-500/20 border-orange-500/40' }
    : { label: 'LOADING', color: 'text-slate-300 bg-white/10 border-white/20' };

  const handleCopyReport = async () => {
    const report = {
      capturedAt: new Date().toISOString(),
      episodeId,
      mediaType,
      activeServerName,
      activeServerQuality,
      activeStreamType,
      activeUrl,
      totalServers,
      failedServersCount,
      allSourcesExhausted,
      healthStatus: healthStatus.label,
      connection: {
        isOnline,
        connectionType,
        downlinkMbps,
        isRebuffering,
        rebufferingElapsedMs,
        rebufferThresholdMs,
        rebufferSwitchCount,
        nearestCdnSummary,
        cdnProbes,
      },
      rtt: {
        currentMs: effectiveRttMs,
        averageMs: streamAvgRttMs,
        source: effectiveRttSource,
      },
      bufferHealth: bufferHealth.label,
      metrics,
      events,
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(report, null, 2));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      console.info('[StreamDiagnosticsReport]', report);
    }
  };

  return (
    <div className="absolute top-3 right-3 z-30 flex flex-col items-end gap-2 max-w-[calc(100%-1.5rem)]">
      {/* Compact Dev-Only Debug Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`px-2.5 py-1 rounded-lg backdrop-blur-md border text-[11px] font-bold inline-flex items-center gap-1.5 shadow-lg transition-colors ${
          open
            ? 'bg-slate-950/95 border-amber-400/60 text-amber-300'
            : errorCount > 0
            ? 'bg-red-950/85 border-red-400/50 text-red-200 hover:bg-red-950'
            : 'bg-black/75 border-white/20 text-white/90 hover:bg-black/90'
        }`}
        title="Stream Health Diagnostics (Development Mode Only)"
      >
        <Bug className="w-3.5 h-3.5" />
        <span>Debug</span>
        {errorCount > 0 && (
          <span className="px-1.5 py-0.2 rounded bg-red-500 text-white text-[10px] font-mono-tabular">
            {errorCount}
          </span>
        )}
      </button>

      {/* Expandable Stream Health & Failure Log Overlay */}
      {open && (
        <div className="w-[370px] sm:w-[470px] max-w-full max-h-[380px] flex flex-col rounded-xl bg-slate-950/92 backdrop-blur-md border border-white/15 text-slate-100 shadow-2xl overflow-hidden text-[11px]">
          {/* Header */}
          <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between gap-2 bg-white/[0.03]">
            <div className="flex items-center gap-2 min-w-0">
              <Activity className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="font-extrabold tracking-wide uppercase text-[10px] text-amber-300 truncate">
                Stream Diagnostics (DEV)
              </span>
              <span
                className={`px-1.5 py-0.5 rounded border text-[9px] font-extrabold uppercase ${healthStatus.color}`}
              >
                {healthStatus.label}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleCopyReport}
                title="Copy JSON Diagnostics"
                className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={onClearEvents}
                title="Clear Diagnostic Logs"
                className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close Debug Overlay"
                className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Real-Time Stream Source, Buffer Health & RTT Table */}
          <div className="border-b border-white/10 bg-black/35 overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono-tabular text-[10px]">
              <thead>
                <tr className="border-b border-white/10 text-[9px] uppercase tracking-wider text-slate-400 bg-white/[0.02]">
                  <th className="py-1.5 px-3 font-bold">Metric</th>
                  <th className="py-1.5 px-2 font-bold">Real-Time Value</th>
                  <th className="py-1.5 px-3 font-bold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                <tr>
                  <td className="py-1.5 px-3 text-slate-400 whitespace-nowrap font-semibold">
                    Stream Source
                  </td>
                  <td
                    className="py-1.5 px-2 text-white max-w-[230px] truncate"
                    title={`${activeServerName || '-'} · ${activeUrl || '(empty)'}`}
                  >
                    <span className="font-bold">{activeServerName || '-'}</span>
                    <span className="text-slate-400">
                      {' '}
                      · {activeStreamType.toUpperCase()}
                      {activeServerQuality ? ` (${activeServerQuality})` : ''} ·{' '}
                      {formatStreamHost(activeUrl)}
                    </span>
                  </td>
                  <td className="py-1.5 px-3 text-right whitespace-nowrap">
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${
                        failedServersCount > 0
                          ? 'text-amber-300 bg-amber-500/15 border-amber-500/35'
                          : 'text-emerald-300 bg-emerald-500/15 border-emerald-500/35'
                      }`}
                    >
                      {failedServersCount > 0
                        ? `${failedServersCount} fail / ${totalServers}`
                        : `${totalServers} mirror`}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 text-slate-400 whitespace-nowrap font-semibold">
                    Buffer Health
                  </td>
                  <td
                    className="py-1.5 px-2 text-slate-100 whitespace-nowrap"
                    title={`${metrics.readyStateLabel} · ${metrics.networkStateLabel}`}
                  >
                    {activeStreamType === 'embed' ? (
                      <span className="text-slate-300">Managed by Iframe</span>
                    ) : (
                      <>
                        <span className="font-bold text-white">
                          {metrics.bufferedAheadSec.toFixed(1)}s ahead
                        </span>
                        <span className="text-slate-400">
                          {' '}
                          · {metrics.readyStateLabel.replace('HAVE_', '')}
                        </span>
                      </>
                    )}
                  </td>
                  <td className="py-1.5 px-3 text-right whitespace-nowrap">
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${bufferHealth.style}`}
                    >
                      {bufferHealth.label}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 text-slate-400 whitespace-nowrap font-semibold">
                    Round-Trip (RTT)
                  </td>
                  <td className="py-1.5 px-2 text-slate-100 whitespace-nowrap">
                    <span className="font-bold text-white">
                      {effectiveRttMs !== null ? `${effectiveRttMs} ms` : 'Measuring...'}
                    </span>
                    {streamAvgRttMs !== null && (
                      <span className="text-slate-400"> (avg {streamAvgRttMs} ms)</span>
                    )}
                    {effectiveRttSource !== '-' && (
                      <span className="text-sky-300/90"> · {effectiveRttSource}</span>
                    )}
                  </td>
                  <td className="py-1.5 px-3 text-right whitespace-nowrap">
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${rttBadge.style}`}
                    >
                      {rttBadge.label}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 text-slate-400 whitespace-nowrap font-semibold">
                    Video / Rate
                  </td>
                  <td className="py-1.5 px-2 text-slate-200 whitespace-nowrap">
                    <span className="text-sky-300 font-bold">
                      {metrics.resolution !== '-' ? metrics.resolution : metrics.hlsLevelLabel}
                    </span>
                    {metrics.hlsBandwidthKbps > 0 && (
                      <span className="text-indigo-300"> · {metrics.hlsBandwidthKbps} kbps</span>
                    )}
                    <span className="text-slate-400">
                      {' '}
                      · {metrics.droppedFrames}/{metrics.totalFrames} drops
                    </span>
                  </td>
                  <td className="py-1.5 px-3 text-right whitespace-nowrap">
                    <span className="px-1.5 py-0.5 rounded border border-white/15 bg-white/[0.06] text-slate-300 text-[9px] font-bold">
                      {switchCount} switch
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 text-slate-400 whitespace-nowrap font-semibold">
                    Koneksi Real-Time
                  </td>
                  <td className="py-1.5 px-2 text-slate-100 whitespace-nowrap">
                    <span className="font-bold text-white">
                      {isOnline ? 'Terhubung' : 'Terputus'}
                    </span>
                    {connectionType && connectionType !== 'unknown' && (
                      <span className="text-sky-300"> · {connectionType.toUpperCase()}</span>
                    )}
                    {downlinkMbps !== null && downlinkMbps > 0 && (
                      <span className="text-slate-400"> · {downlinkMbps.toFixed(1)} Mbps</span>
                    )}
                  </td>
                  <td className="py-1.5 px-3 text-right whitespace-nowrap">
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${connectionStatusBadge.style}`}
                    >
                      {connectionStatusBadge.label}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 text-slate-400 whitespace-nowrap font-semibold">
                    Rebuffer Guard
                  </td>
                  <td className="py-1.5 px-2 text-slate-100 whitespace-nowrap">
                    <span
                      className={`font-bold ${
                        isRebuffering ? 'text-amber-300' : 'text-emerald-300'
                      }`}
                    >
                      {isRebuffering
                        ? `${(rebufferingElapsedMs / 1000).toFixed(1)}s / ${(
                            rebufferThresholdMs / 1000
                          ).toFixed(1)}s`
                        : '0.0s (Lancar)'}
                    </span>
                    {nearestCdnSummary && (
                      <span className="text-slate-400"> · {nearestCdnSummary}</span>
                    )}
                  </td>
                  <td className="py-1.5 px-3 text-right whitespace-nowrap">
                    <span className="px-1.5 py-0.5 rounded border border-white/15 bg-white/[0.06] text-slate-300 text-[9px] font-bold">
                      {rebufferSwitchCount} CDN hop
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Nearest CDN Probe Ranking (shown after latency probe runs) */}
          {cdnProbes.length > 0 && (
            <div className="px-3 py-1.5 border-b border-white/10 bg-black/25 flex items-center gap-2 overflow-x-auto no-scrollbar text-[10px] font-mono-tabular">
              <span className="text-slate-400 shrink-0 font-semibold">CDN RTT:</span>
              {cdnProbes.slice(0, 4).map((p, idx) => (
                <span
                  key={`${p.url}-${idx}`}
                  className={`px-1.5 py-0.5 rounded border shrink-0 ${
                    p.reachable
                      ? idx === 0
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-white/15 bg-white/[0.04] text-slate-200'
                      : 'border-red-500/30 bg-red-500/10 text-red-300'
                  }`}
                >
                  {p.name}: {p.reachable && p.rttMs !== null ? `${p.rttMs}ms` : 'err'}
                </span>
              ))}
            </div>
          )}

          {/* Full Active Stream URL Preview */}
          <div className="px-3 py-1.5 border-b border-white/10 text-[10px] bg-white/[0.02] flex items-center justify-between gap-2">
            <span className="text-slate-400 shrink-0">Active URL:</span>
            <span className="text-slate-300 font-mono-tabular truncate" title={activeUrl}>
              {activeUrl || '(empty)'}
            </span>
          </div>

          {/* Diagnostic Event Log List */}
          <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-1.5 min-h-[88px]">
            {events.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400 text-[10px] py-4">
                No stream errors or warnings recorded yet.
              </div>
            ) : (
              events.map((ev) => {
                const badgeStyle =
                  ev.level === 'error'
                    ? 'bg-red-500/20 text-red-300 border-red-500/35'
                    : ev.level === 'switch'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/35'
                    : ev.level === 'warn'
                    ? 'bg-yellow-500/15 text-yellow-200 border-yellow-500/30'
                    : 'bg-sky-500/15 text-sky-300 border-sky-500/30';
                return (
                  <div
                    key={ev.id}
                    className="p-1.5 rounded-lg bg-white/[0.04] border border-white/[0.06] space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-1.5 flex-wrap">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {ev.level === 'error' ? (
                          <AlertTriangle className="w-3 h-3 text-red-400 shrink-0" />
                        ) : ev.level === 'switch' ? (
                          <RefreshCw className="w-3 h-3 text-amber-400 shrink-0" />
                        ) : null}
                        <span
                          className={`px-1.5 py-0.2 rounded border text-[9px] font-bold uppercase ${badgeStyle}`}
                        >
                          {ev.category}
                        </span>
                        {ev.httpStatus ? (
                          <span className="text-[9px] font-mono-tabular text-red-300">
                            HTTP {ev.httpStatus}
                          </span>
                        ) : null}
                        {ev.code ? (
                          <span className="text-[9px] font-mono-tabular text-orange-300">
                            {ev.code}
                          </span>
                        ) : null}
                      </div>
                      <span className="text-[9px] font-mono-tabular text-slate-400 shrink-0">
                        {formatClockTime(ev.timestamp)}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-200 leading-snug break-words">
                      {ev.message}
                    </p>
                    {ev.serverName && (
                      <div className="text-[9px] text-slate-400 truncate">
                        Source: {ev.serverName}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
