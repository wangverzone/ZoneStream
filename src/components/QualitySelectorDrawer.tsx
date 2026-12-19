import { useEffect } from 'react';
import {
  AlertCircle,
  Check,
  ChevronRight,
  Gauge,
  Layers,
  RefreshCw,
  Server,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { CdnLatencyProbeResult } from './StreamDiagnosticsOverlay';
import type { StreamServer } from '../types';

export interface HlsQualityLevel {
  index: number;
  height: number;
  width: number;
  bitrate: number; // bits per second
  label: string;
}

export type ResolutionOption = 'auto' | '1080p' | '720p' | '480p';

export function formatBitrate(bpsOrKbps: number, unit: 'bps' | 'kbps' = 'kbps'): string {
  if (!Number.isFinite(bpsOrKbps) || bpsOrKbps <= 0) return '-';
  const kbps = unit === 'bps' ? bpsOrKbps / 1000 : bpsOrKbps;
  if (kbps >= 1000) {
    return `${(kbps / 1000).toFixed(2)} Mbps`;
  }
  return `${Math.round(kbps)} kbps`;
}

export function getServerKeyForDrawer(
  srv: Pick<StreamServer, 'name' | 'url' | 'serverId'>,
  index = 0
): string {
  return `${srv.name || 'server'}::${srv.url || srv.serverId || index}`;
}

interface QualitySelectorDrawerProps {
  open: boolean;
  onClose: () => void;
  selectedResolution: ResolutionOption;
  onSelectResolution: (res: ResolutionOption) => void;
  onSelectHlsLevel?: (levelIndex: number) => void;
  activeHlsLevelIndex: number;
  hlsLevels: HlsQualityLevel[];
  hlsLevelLabel: string;
  activeBitrateKbps: number;
  measuredThroughputKbps: number;
  activeStreamType: 'mp4' | 'hls' | 'embed';
  activeServerName: string;
  activeServerQuality: string;
  servers: StreamServer[];
  failedServerKeys: string[];
  switchingMirror: boolean;
  fetchingMirrorSource: boolean;
  onSelectServer: (srv: StreamServer, index: number) => void;
  onFetchMirrorSource: () => void;
  onCycleMirror: () => void;
  cdnProbes?: CdnLatencyProbeResult[];
  streamRttMs?: number | null;
  probingLatency?: boolean;
  onProbeLatency?: () => void;
}

const STANDARD_TIERS: Array<{ value: ResolutionOption; label: string; hint: string; targetH: number }> = [
  { value: 'auto', label: 'Auto (ABR)', hint: 'Adaptif sesuai koneksi', targetH: 0 },
  { value: '1080p', label: '1080p Full HD', hint: 'Ketajaman maksimal', targetH: 1080 },
  { value: '720p', label: '720p HD', hint: 'Seimbang & lancar', targetH: 720 },
  { value: '480p', label: '480p SD', hint: 'Hemat kuota seluler', targetH: 480 },
];

function describeStreamKind(srv: StreamServer): string {
  if (srv.streamType === 'hls' || /\.m3u8(\?|#|$)/i.test(srv.url || '') || (srv.url || '').includes('/api/stream/hls-proxy')) {
    return 'Direct HLS';
  }
  if (srv.streamType === 'mp4' || /\.mp4(\?|$)/i.test(srv.url || '') || (srv.url || '').includes('pixeldrain.com/api/file/')) {
    return 'Direct MP4';
  }
  return 'Mirror Embed';
}

export function QualitySelectorDrawer({
  open,
  onClose,
  selectedResolution,
  onSelectResolution,
  onSelectHlsLevel,
  activeHlsLevelIndex,
  hlsLevels,
  hlsLevelLabel,
  activeBitrateKbps,
  measuredThroughputKbps,
  activeStreamType,
  activeServerName,
  activeServerQuality,
  servers,
  failedServerKeys,
  switchingMirror,
  fetchingMirrorSource,
  onSelectServer,
  onFetchMirrorSource,
  onCycleMirror,
  cdnProbes = [],
  streamRttMs = null,
  probingLatency = false,
  onProbeLatency,
}: QualitySelectorDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const failedSet = new Set(failedServerKeys);
  const probeByUrl = new Map(cdnProbes.map((p) => [p.url, p]));
  const sortedHlsLevels = [...hlsLevels].sort((a, b) => (b.height || b.bitrate) - (a.height || a.bitrate));
  const activeLevelObj =
    activeHlsLevelIndex >= 0
      ? hlsLevels.find((l) => l.index === activeHlsLevelIndex) || null
      : sortedHlsLevels[0] || null;

  const declaredBitrateKbps = activeLevelObj?.bitrate
    ? Math.round(activeLevelObj.bitrate / 1000)
    : activeBitrateKbps;

  const primaryBitrateText =
    declaredBitrateKbps > 0
      ? formatBitrate(declaredBitrateKbps, 'kbps')
      : measuredThroughputKbps > 0
      ? formatBitrate(measuredThroughputKbps, 'kbps')
      : activeStreamType === 'embed'
      ? 'Dikelola Embed'
      : 'Mengukur...';

  const engineLabel =
    activeStreamType === 'hls'
      ? 'Direct HLS'
      : activeStreamType === 'mp4'
      ? 'Direct MP4'
      : 'Mirror Embed';

  const resolutionSummary =
    hlsLevelLabel && hlsLevelLabel !== '-'
      ? hlsLevelLabel
      : activeServerQuality || (selectedResolution === 'auto' ? 'Auto HD' : selectedResolution);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quality-drawer-title"
    >
      {/* Backdrop Scrim */}
      <button
        type="button"
        aria-label="Tutup panel kualitas"
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-sm transition-opacity"
      />

      {/* Responsive Bottom Sheet (Mobile) / Right Drawer (Desktop) */}
      <div className="relative z-10 w-full md:w-[440px] md:m-4 max-h-[88vh] md:max-h-[calc(100vh-2rem)] flex flex-col rounded-t-3xl md:rounded-2xl bg-white dark:bg-[#12141C] border-t md:border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden">
        {/* Mobile Drag Handle Affordance */}
        <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-white/20" />
        </div>

        {/* Sticky Drawer Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E84A18]/12 text-[#E84A18] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="quality-drawer-title"
                className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate"
              >
                Kualitas &amp; Mirror Stream
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Atur resolusi, pantau bitrate, atau pindah server mirror
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Bitrate & Active Stream Summary Strip (Unboxed Tabular Figures) */}
        <div className="px-4 sm:px-5 py-3 bg-slate-50 dark:bg-[#181B25] border-b border-slate-200 dark:border-white/10 shrink-0">
          <div className="grid grid-cols-3 gap-3 text-left">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Bitrate Saat Ini
              </div>
              <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white font-mono-tabular truncate flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-[#E84A18] shrink-0" />
                <span>{primaryBitrateText}</span>
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Resolusi Aktif
              </div>
              <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white font-mono-tabular truncate">
                {resolutionSummary}
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Kecepatan Unduh
              </div>
              <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white font-mono-tabular truncate">
                {measuredThroughputKbps > 0
                  ? formatBitrate(measuredThroughputKbps, 'kbps')
                  : engineLabel}
              </div>
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-200/80 dark:border-white/[0.06] flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 truncate">
            <span className="font-semibold text-slate-900 dark:text-white truncate">
              {activeServerName || 'Server Utama'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">{engineLabel}</span>
            {activeStreamType === 'hls' && sortedHlsLevels.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="shrink-0 font-mono-tabular">
                  {sortedHlsLevels.length} level ABR
                </span>
              </>
            )}
            {streamRttMs !== null && streamRttMs > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={`shrink-0 font-mono-tabular font-semibold ${
                    streamRttMs < 250
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : streamRttMs < 700
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {streamRttMs} ms
                </span>
              </>
            )}
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-6">
          {/* Quality & Bitrate Selection */}
          <section aria-labelledby="quality-section-heading">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h3
                id="quality-section-heading"
                className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5 text-[#E84A18]" />
                <span>Resolusi &amp; Bitrate Video</span>
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {sortedHlsLevels.length > 1 ? 'Manifest HLS Multi-Bitrate' : 'Pilih target kualitas'}
              </span>
            </div>

            {activeStreamType === 'hls' && sortedHlsLevels.length > 1 && onSelectHlsLevel ? (
              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  disabled={switchingMirror || fetchingMirrorSource}
                  onClick={() => {
                    onSelectResolution('auto');
                    onClose();
                  }}
                  className={`min-h-[48px] w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left transition-colors ${
                    selectedResolution === 'auto' || activeHlsLevelIndex === -1
                      ? 'bg-[#E84A18] text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-[#1A1D28] dark:hover:bg-[#232735] dark:text-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold">Auto (Adaptif Bitrate)</div>
                    <div
                      className={`text-[11px] ${
                        selectedResolution === 'auto' || activeHlsLevelIndex === -1
                          ? 'text-white/85'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      Otomatis menyesuaikan kecepatan jaringan
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 text-xs font-bold font-mono-tabular">
                    {declaredBitrateKbps > 0 && (selectedResolution === 'auto' || activeHlsLevelIndex === -1) && (
                      <span>{formatBitrate(declaredBitrateKbps, 'kbps')}</span>
                    )}
                    {(selectedResolution === 'auto' || activeHlsLevelIndex === -1) && (
                      <Check className="w-4 h-4" />
                    )}
                  </div>
                </button>

                {sortedHlsLevels.map((lvl) => {
                  const isActiveLevel =
                    selectedResolution !== 'auto' &&
                    (activeHlsLevelIndex === lvl.index ||
                      (activeHlsLevelIndex === -1 &&
                        selectedResolution.replace(/[^\d]/g, '') === String(lvl.height)));
                  const bitrateStr =
                    lvl.bitrate > 0 ? formatBitrate(lvl.bitrate, 'bps') : 'VBR';
                  return (
                    <button
                      key={`hls-lvl-${lvl.index}`}
                      type="button"
                      disabled={switchingMirror || fetchingMirrorSource}
                      onClick={() => {
                        onSelectHlsLevel(lvl.index);
                        onClose();
                      }}
                      className={`min-h-[48px] w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left transition-colors ${
                        isActiveLevel
                          ? 'bg-[#E84A18] text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-[#1A1D28] dark:hover:bg-[#232735] dark:text-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold flex items-center gap-1.5">
                          <span>{lvl.label}</span>
                          {lvl.height >= 1000 && (
                            <span className="text-[11px] font-semibold opacity-90">Full HD</span>
                          )}
                        </div>
                        <div
                          className={`text-[11px] font-mono-tabular ${
                            isActiveLevel
                              ? 'text-white/85'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {lvl.width && lvl.height ? `${lvl.width}x${lvl.height}` : lvl.label} ·{' '}
                          {bitrateStr}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 text-xs font-bold font-mono-tabular">
                        <span>{bitrateStr}</span>
                        {isActiveLevel && <Check className="w-4 h-4" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {STANDARD_TIERS.map((tier) => {
                  const isActive = selectedResolution === tier.value;
                  const matchedHls =
                    tier.targetH > 0
                      ? sortedHlsLevels.find((l) => Math.abs(l.height - tier.targetH) <= 140)
                      : null;
                  const tierBitrate = matchedHls?.bitrate
                    ? formatBitrate(matchedHls.bitrate, 'bps')
                    : isActive && declaredBitrateKbps > 0
                    ? formatBitrate(declaredBitrateKbps, 'kbps')
                    : tier.hint;

                  return (
                    <button
                      key={tier.value}
                      type="button"
                      disabled={switchingMirror || fetchingMirrorSource}
                      onClick={() => {
                        onSelectResolution(tier.value);
                        onClose();
                      }}
                      className={`min-h-[56px] px-3.5 py-2.5 rounded-xl flex flex-col justify-center text-left transition-colors ${
                        isActive
                          ? 'bg-[#E84A18] text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-[#1A1D28] dark:hover:bg-[#232735] dark:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 w-full">
                        <span className="text-xs font-bold truncate">{tier.label}</span>
                        {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </div>
                      <span
                        className={`mt-0.5 text-[11px] font-mono-tabular truncate ${
                          isActive ? 'text-white/85' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {tierBitrate}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Manual Stream Mirror Switcher List */}
          <section aria-labelledby="mirror-section-heading">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h3
                id="mirror-section-heading"
                className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5"
              >
                <Server className="w-3.5 h-3.5 text-[#E84A18]" />
                <span>Daftar Mirror Stream ({servers.length})</span>
              </h3>
              {onProbeLatency ? (
                <button
                  type="button"
                  disabled={probingLatency || servers.length === 0}
                  onClick={onProbeLatency}
                  className="text-[11px] font-bold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${probingLatency ? 'animate-spin' : ''}`} />
                  <span>{probingLatency ? 'Mengukur...' : 'Cek Kecepatan'}</span>
                </button>
              ) : (
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Ketuk untuk ganti manual
                </span>
              )}
            </div>

            {servers.length === 0 ? (
              <div className="py-6 px-4 rounded-xl bg-slate-50 dark:bg-[#181B25] text-center text-xs text-slate-500 dark:text-slate-400">
                Belum ada mirror lokal tersedia. Gunakan tombol Cek CDN Alternatif di bawah.
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 divide-y divide-slate-200 dark:divide-white/[0.07] overflow-hidden">
                {servers.map((srv, idx) => {
                  const key = getServerKeyForDrawer(srv, idx);
                  const isActive = activeServerName === srv.name;
                  const isFailed = failedSet.has(key);
                  const kind = describeStreamKind(srv);
                  const qLabel = srv.quality || (kind !== 'Mirror Embed' ? 'HD' : 'Auto');
                  const probe = srv.url ? probeByUrl.get(srv.url) : undefined;
                  const rttText =
                    probe?.reachable && probe.rttMs !== null
                      ? `${probe.rttMs} ms`
                      : probe && !probe.reachable
                      ? 'Timeout'
                      : null;

                  return (
                    <button
                      key={`${key}-${idx}`}
                      type="button"
                      disabled={switchingMirror}
                      onClick={() => {
                        onSelectServer(srv, idx);
                        onClose();
                      }}
                      className={`w-full min-h-[56px] px-3.5 py-3 flex items-center justify-between gap-3 text-left transition-colors ${
                        isActive
                          ? 'bg-[#E84A18]/12 dark:bg-[#E84A18]/18 text-slate-900 dark:text-white'
                          : 'bg-white hover:bg-slate-50 dark:bg-[#141720] dark:hover:bg-[#1B1F2B] text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold truncate flex items-center gap-1.5">
                          <span className={isActive ? 'text-[#E84A18]' : ''}>{srv.name}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate">
                          <span>{kind}</span>
                          <span aria-hidden="true">·</span>
                          <span>{qLabel}</span>
                          {rttText && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`font-mono-tabular font-semibold ${
                                  probe?.reachable && (probe.rttMs ?? 9999) < 300
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : probe?.reachable
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                {rttText}
                              </span>
                            </>
                          )}
                          {isFailed && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-600 dark:text-amber-400 font-semibold">
                                Sempat gagal (coba lagi)
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 flex items-center gap-1.5">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E84A18]">
                            <Check className="w-4 h-4" />
                            <span>Aktif</span>
                          </span>
                        ) : isFailed ? (
                          <AlertCircle className="w-4 h-4 text-amber-500" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Sticky Bottom Action Bar (Thumb Zone) */}
        <div className="px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#12141C]/95 backdrop-blur-md flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={fetchingMirrorSource || switchingMirror}
            onClick={onFetchMirrorSource}
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${fetchingMirrorSource ? 'animate-spin' : ''}`} />
            <span className="whitespace-nowrap">
              {fetchingMirrorSource ? 'Mencari CDN...' : 'Cek CDN Alternatif'}
            </span>
          </button>

          {servers.length > 1 ? (
            <button
              type="button"
              disabled={switchingMirror}
              onClick={() => {
                onCycleMirror();
                onClose();
              }}
              className="min-h-[48px] px-4 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${switchingMirror ? 'animate-spin' : ''}`} />
              <span>Mirror Lain</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#1E2230] dark:hover:bg-[#272C3D] text-slate-800 dark:text-slate-100 text-xs font-bold whitespace-nowrap shrink-0"
            >
              Tutup
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
