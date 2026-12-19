import type { StreamServer } from '../types';

export const MIDROLL_INTERVAL_SECONDS = 120; // Iklan muncul setiap 2 menit untuk user gratis
export const STREAM_LOAD_TIMEOUT_MS = 14_000; // Batas waktu muat MP4/embed sebelum Auto-Switch Source aktif
export const HLS_IDLE_TIMEOUT_MS = 24_000; // Batas diam jaringan HLS (diselaraskan dengan fragLoadingTimeOut 26s)
export const HLS_HARD_CAP_MS = 40_000; // Batas maksimum inisialisasi segmen 1080p sebelum Auto-Switch Source
export const REBUFFER_SWITCH_THRESHOLD_MS = 3_000; // Pindah otomatis ke CDN terdekat jika rebuffering > 3 detik

export type PlaybackErrorCategory =
  | 'episode_fetch'
  | 'server_resolve'
  | 'hls_network'
  | 'hls_media'
  | 'hls_other'
  | 'media_element'
  | 'load_timeout'
  | 'rebuffering_timeout'
  | 'iframe_error'
  | 'blocked_host'
  | 'unsupported_hls';

export interface PlaybackErrorDetails {
  category: PlaybackErrorCategory;
  reason: string;
  serverName?: string;
  serverQuality?: string;
  streamType?: 'mp4' | 'hls' | 'embed';
  sourceUrl?: string;
  httpStatus?: number;
  mediaErrorCode?: number;
  mediaErrorLabel?: string;
  networkState?: number;
  readyState?: number;
  hlsErrorType?: string;
  hlsErrorDetails?: string;
  hlsFatal?: boolean;
  rawError?: unknown;
}

export function getServerKey(srv: Pick<StreamServer, 'name' | 'url' | 'serverId'>, index = 0): string {
  return `${srv.name || 'server'}::${srv.url || srv.serverId || index}`;
}

export function describeMediaError(err?: MediaError | null): {
  code: number;
  label: string;
  userMessage: string;
} {
  const code = err?.code || 0;
  switch (code) {
    case 1:
      return {
        code,
        label: 'MEDIA_ERR_ABORTED',
        userMessage: 'Pemutaran video dibatalkan sebelum selesai dimuat',
      };
    case 2:
      return {
        code,
        label: 'MEDIA_ERR_NETWORK',
        userMessage: 'Koneksi ke server video terputus',
      };
    case 3:
      return {
        code,
        label: 'MEDIA_ERR_DECODE',
        userMessage: 'Stream video korup atau gagal didekode browser',
      };
    case 4:
      return {
        code,
        label: 'MEDIA_ERR_SRC_NOT_SUPPORTED',
        userMessage: 'Format atau sumber stream tidak didukung/tidak ditemukan',
      };
    default:
      return {
        code,
        label: 'MEDIA_ERR_UNKNOWN',
        userMessage: err?.message || 'Terjadi kesalahan pemutaran video',
      };
  }
}

export function isFrameBlockedHost(url?: string): boolean {
  const u = String(url || '').toLowerCase();
  return (
    u.includes('youtube.com') ||
    u.includes('youtu.be') ||
    u.includes('youtube-nocookie.com') ||
    u.includes('commondatastorage.googleapis.com/gtv-videos-bucket') ||
    u.includes('desustream.net') ||
    u.includes('desustream.com') ||
    u.includes('desustream.info') ||
    u.includes('ondesuhd') ||
    u.includes('odcdn') ||
    u.includes('blogger.com/video.g') ||
    u.includes('googlevideo.com/videoplayback') ||
    // Anti-sandbox movie embeds that throw "can't be embedded in a sandboxed frame"
    u.includes('vidfast.pro') ||
    u.includes('vidlink.pro') ||
    u.includes('moviesapi.to') ||
    u.includes('vidsrc.sh') ||
    u.includes('vidsrc.me') ||
    u.includes('vidsrc.su') ||
    u.includes('2embed.cc') ||
    u.includes('2embed.skin') ||
    u.includes('cinemaos.tech') ||
    u.includes('vidrock.net') ||
    u.includes('vidnest.fun') ||
    u.includes('autoembed.me')
  );
}

export function isHlsStream(url?: string, streamType?: string): boolean {
  if (streamType === 'hls') return true;
  const u = String(url || '').toLowerCase();
  return /\.m3u8(\?|#|$)/i.test(u) || u.includes('/api/stream/hls-proxy');
}

export function isDirectMp4File(url?: string, streamType?: string): boolean {
  if (streamType === 'mp4') return true;
  const u = String(url || '').toLowerCase();
  return /\.mp4(\?|$)/i.test(u) || u.includes('pixeldrain.com/api/file/');
}

export function detectStreamKind(url?: string, streamType?: string): 'mp4' | 'hls' | 'embed' {
  if (isHlsStream(url, streamType)) return 'hls';
  if (isDirectMp4File(url, streamType)) return 'mp4';
  return 'embed';
}

export function is1080pServer(srv?: Pick<StreamServer, 'name' | 'quality' | 'url'> | null): boolean {
  if (!srv) return false;
  const label = `${srv.name || ''} ${srv.quality || ''} ${srv.url || ''}`.toLowerCase();
  return /\b(1080p?|fhd|full\s*hd|2160p?|4k)\b/i.test(label);
}

export function scoreServerQuality(srv: StreamServer): number {
  if (!srv.url && !srv.serverId) return -999;
  if (srv.url && isFrameBlockedHost(srv.url)) return -500;
  let score = 0;

  // Strongly prioritize 1080p / Full HD streams automatically over lower resolutions
  const label = `${srv.name || ''} ${srv.quality || ''}`.toLowerCase();
  if (/\b(2160p?|4k)\b/i.test(label)) score += 340;
  else if (/\b(1080p?|fhd|full\s*hd)\b/i.test(label)) score += 300;
  else if (/\b720p?\b/i.test(label) || /\bhd\b/i.test(label)) score += 140;
  else if (/\b480p?\b/i.test(label)) score += 60;
  else if (/\b360p?\b/i.test(label)) score += 20;
  else score += 90;

  // Always prioritize native HTML5 Direct HLS / MP4 (100% sandbox-proof, zero pop-ups) over third-party iframes
  if (srv.url && isHlsStream(srv.url, srv.streamType)) score += 420;
  else if (srv.url && isDirectMp4File(srv.url, srv.streamType)) score += 400;
  else if (srv.url) score += 40;

  const u = String(srv.url || '').toLowerCase();
  if (u.includes('/api/stream/hls-proxy')) score += 40;
  else if (u.includes('nontongo.win')) score += 30;
  else if (u.includes('111movies.net')) score += 26;
  else if (u.includes('2embed.stream')) score += 22;
  else if (u.includes('odysee.com')) score += 24;
  else if (u.includes('dailymotion.com')) score += 22;
  else if (u.includes('ok.ru')) score += 20;
  else if (u.includes('filedon') || u.includes('morencius') || u.includes('vidhide')) score += 18;

  return score;
}

export function formatCountdown(totalSeconds: number): string {
  const m = Math.floor(Math.max(0, totalSeconds) / 60);
  const s = Math.max(0, totalSeconds) % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
