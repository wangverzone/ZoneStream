import { useEffect, useRef, useState } from 'react';
import { Film, Play, Star } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { resolveApiUrl } from '../utils/apiBase';
import type { MediaCardItem } from '../types';

export function extractUnderlyingImageUrl(raw?: string): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.includes('/api/stream/img')) {
    try {
      const u = new URL(s, 'http://localhost');
      const inner = u.searchParams.get('url');
      if (inner && /^https?:\/\//i.test(inner)) {
        return inner;
      }
    } catch {
      // Regex extraction fallback
      const m = s.match(/[?&]url=([^&]+)/);
      if (m?.[1]) {
        try {
          const dec = decodeURIComponent(m[1]);
          if (/^https?:\/\//i.test(dec)) return dec;
        } catch {
          // ignore
        }
      }
    }
  }
  return s;
}

export function resolveFallbackPosterUrl(
  poster?: string,
  retryStage = 0,
  title?: string,
  id?: string,
  type?: string
): string {
  const raw = String(poster || '').trim();
  if (!raw || raw.includes('donghua_hero_fallback')) return '';

  if (retryStage === 0) {
    if (raw.startsWith('/api/stream/img')) {
      try {
        const u = new URL(raw, 'http://localhost');
        if (title && !u.searchParams.get('title')) u.searchParams.set('title', title);
        if (id && !u.searchParams.get('id')) u.searchParams.set('id', id);
        if (type && !u.searchParams.get('type')) u.searchParams.set('type', type);
        return resolveApiUrl(`${u.pathname}${u.search}`);
      } catch {
        return resolveApiUrl(raw);
      }
    }
    if (/^https?:\/\//i.test(raw)) {
      return resolveApiUrl(raw);
    }
    const params = new URLSearchParams();
    params.set('url', raw);
    if (title) params.set('title', title);
    if (id) params.set('id', id);
    if (type) params.set('type', type);
    return resolveApiUrl(`/api/stream/img?${params.toString()}`);
  }

  const innerUrl = extractUnderlyingImageUrl(raw);

  // Stage 1: Retry with explicit title, id, and type to server proxy
  if (retryStage === 1) {
    const params = new URLSearchParams();
    params.set('url', innerUrl || raw);
    params.set('retry', '1');
    if (title) params.set('title', title);
    if (id) params.set('id', id);
    if (type) params.set('type', type);
    return resolveApiUrl(`/api/stream/img?${params.toString()}`);
  }

  // Stage 2: Direct unblocked global CDN if available
  if (retryStage === 2 && /^https?:\/\//i.test(innerUrl)) {
    try {
      const host = new URL(innerUrl).hostname.toLowerCase();
      if (
        host.endsWith('anilist.co') ||
        host.endsWith('myanimelist.net') ||
        host.endsWith('wikimedia.org') ||
        host.endsWith('metahub.space') ||
        host.endsWith('yts.pw')
      ) {
        return innerUrl;
      }
    } catch {
      // ignore
    }
  }

  return '';
}

export function MediaCard({ item }: { item: MediaCardItem }) {
  const [retryStage, setRetryStage] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const location = useLocation();

  useEffect(() => {
    setRetryStage(0);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [item.poster, item.id, item.type]);

  const currentSrc = resolveFallbackPosterUrl(
    item.poster,
    retryStage,
    item.title,
    item.id,
    item.type
  );
  const epQuery = item.episodeId ? `?ep=${encodeURIComponent(item.episodeId)}` : '';
  const targetHref = `/detail/${item.type}/${encodeURIComponent(item.id)}${epQuery}`;
  const backTo = `${location.pathname}${location.search}` || '/';
  const showShimmer = Boolean(currentSrc && !imgLoaded);

  return (
    <Link
      to={targetHref}
      state={{ backTo, poster: item.poster, seriesTitle: item.title }}
      className={`group relative block rounded-2xl overflow-hidden bg-slate-200 dark:bg-[#161820] aspect-[3/4] border border-slate-200/80 dark:border-white/[0.07] shadow-sm transition-all duration-150 active:scale-[0.96] lg:hover:-translate-y-0.5 hover:border-[#2E90FA]/50 ${
        showShimmer ? 'skeleton-shimmer' : ''
      }`}
    >
      {currentSrc ? (
        <img
          ref={imgRef}
          key={`${item.type}:${item.id}:${currentSrc}`}
          src={currentSrc}
          alt={item.title}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setImgLoaded(true)}
          onError={() => {
            if (retryStage < 2) setRetryStage((prev) => prev + 1);
            else {
              setRetryStage(3);
              setImgLoaded(true);
            }
          }}
          className="relative z-[1] w-full h-full object-cover lg:transition-transform lg:duration-300 lg:group-hover:scale-105"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-[#1C1F2B] via-[#13151E] to-[#0B0C10] flex flex-col items-center justify-center p-3 text-center">
          <div className="w-10 h-10 rounded-xl bg-[#2E90FA]/15 border border-[#2E90FA]/30 flex items-center justify-center mb-2">
            <Film className="w-5 h-5 text-[#2E90FA]" />
          </div>
          <span className="text-[11px] font-bold text-gray-200 line-clamp-2 leading-snug">
            {item.title}
          </span>
        </div>
      )}

      {/* Subtle Top Scrim */}
      <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/80 via-black/30 to-transparent pointer-events-none z-[2]" />

      {/* Top Left "New" / Episode Badge (safe max-width to avoid colliding with rating) */}
      <div className="absolute top-2 left-2 z-[2] max-w-[58%]">
        <span className="inline-flex items-center px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg sm:rounded-xl bg-[#2E90FA] text-white text-[10px] sm:text-[11px] font-extrabold leading-none shadow-sm truncate">
          {item.isNew === false && item.episodeLabel
            ? item.episodeLabel.replace(/Episode\s*/i, 'Ep ')
            : 'New'}
        </span>
      </div>

      {/* Top Right Star Rating */}
      <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-lg bg-black/80 backdrop-blur-xs text-white text-[10px] sm:text-[11px] font-extrabold flex items-center gap-0.5 font-mono-tabular z-[2]">
        <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400 shrink-0" />
        <span>{item.rating || '7.48'}</span>
      </span>

      {/* Desktop Hover Play Overlay */}
      <div className="hidden lg:flex absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity duration-150 items-center justify-center pointer-events-none z-[2]">
        <div className="w-11 h-11 rounded-full bg-[#2E90FA] text-white flex items-center justify-center shadow-lg transform scale-90 group-hover:scale-100 transition-transform duration-150">
          <Play className="w-5 h-5 fill-current ml-0.5" />
        </div>
      </div>

      {/* Clean Bottom Title & Episode Scrim */}
      <div className="absolute inset-x-0 bottom-0 p-2 min-[400px]:p-2.5 pt-8 min-[400px]:pt-10 bg-gradient-to-t from-black/95 via-black/70 to-transparent z-[2]">
        {item.episodeLabel && (
          <p className="text-[10px] min-[400px]:text-[11px] font-bold text-sky-300 truncate mb-0.5">
            {item.episodeLabel}
          </p>
        )}
        <h3 className="text-[11px] min-[400px]:text-xs sm:text-[13px] font-bold text-white line-clamp-2 leading-snug group-hover:text-sky-300 transition-colors">
          {item.title}
        </h3>
      </div>
    </Link>
  );
}
