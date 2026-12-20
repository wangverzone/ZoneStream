import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crown,
  Info,
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { grantAdPass } from '../../utils/adPass';
import { MONETAG_DIRECT_LINK_URL } from '../WatchAdsModal';

interface VastAdData {
  mediaUrl: string;
  clickThroughUrl: string;
  impressionUrls: string[];
  completeUrls: string[];
  durationSec: number;
  skipAfterSec: number;
  adTitle: string;
}

const DEFAULT_AD_DURATION_SEC = 15;
const DEFAULT_SKIP_AFTER_SEC = 5;

function parseHmsToSeconds(raw: string | null | undefined): number {
  if (!raw) return 0;
  const parts = raw.trim().split(':').map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return Math.max(0, Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]));
  }
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function firePixel(urls: string[]) {
  for (const url of urls) {
    if (!url || !/^https?:\/\//i.test(url)) continue;
    fetch(url, { mode: 'no-cors', keepalive: true }).catch(() => {});
  }
}

async function fetchVastAd(tagUrl: string): Promise<VastAdData | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(tagUrl, { signal: controller.signal });
    window.clearTimeout(timer);
    if (!resp.ok) return null;
    const xmlText = await resp.text();
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
    const mediaFiles = Array.from(doc.getElementsByTagName('MediaFile'));
    const mp4File =
      mediaFiles.find((el) => /mp4/i.test(el.getAttribute('type') || '') && /^https?:\/\//i.test(el.textContent?.trim() || '')) ||
      mediaFiles.find((el) => /^https?:\/\//i.test(el.textContent?.trim() || ''));
    const mediaUrl = mp4File?.textContent?.trim() || '';
    if (!mediaUrl) return null;

    const linearEl = doc.getElementsByTagName('Linear')[0];
    const skipOffset = parseHmsToSeconds(linearEl?.getAttribute('skipoffset'));
    const durationSec =
      parseHmsToSeconds(doc.getElementsByTagName('Duration')[0]?.textContent) ||
      DEFAULT_AD_DURATION_SEC;

    const clickThroughUrl =
      doc.getElementsByTagName('ClickThrough')[0]?.textContent?.trim() ||
      MONETAG_DIRECT_LINK_URL;
    const impressionUrls = Array.from(doc.getElementsByTagName('Impression'))
      .map((n) => n.textContent?.trim() || '')
      .filter(Boolean);
    const completeUrls = Array.from(doc.getElementsByTagName('Tracking'))
      .filter((n) => n.getAttribute('event') === 'complete')
      .map((n) => n.textContent?.trim() || '')
      .filter(Boolean);
    const adTitle =
      doc.getElementsByTagName('AdTitle')[0]?.textContent?.trim() ||
      'Sponsor Resmi ZoneStream';

    return {
      mediaUrl,
      clickThroughUrl,
      impressionUrls,
      completeUrls,
      durationSec: Math.min(Math.max(durationSec, 5), 60),
      skipAfterSec: skipOffset > 0 ? Math.min(skipOffset, durationSec) : DEFAULT_SKIP_AFTER_SEC,
      adTitle,
    };
  } catch {
    return null;
  }
}

interface InStreamPreRollAdProps {
  poster?: string;
  episodeTitle: string;
  onComplete: () => void;
  onUpgradeVip: () => void;
}

export function InStreamPreRollAd({
  poster,
  episodeTitle,
  onComplete,
  onUpgradeVip,
}: InStreamPreRollAdProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const impressionFiredRef = useRef(false);
  const completeFiredRef = useRef(false);

  const [vastAd, setVastAd] = useState<VastAdData | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [infoOpen, setInfoOpen] = useState(false);

  const totalDurationSec = vastAd?.durationSec || DEFAULT_AD_DURATION_SEC;
  const skipAfterSec = vastAd?.skipAfterSec || DEFAULT_SKIP_AFTER_SEC;
  const skipRemainingSec = Math.max(0, Math.ceil(skipAfterSec - elapsedSec));
  const canSkip = skipRemainingSec <= 0;
  const progressPct = Math.min(100, (elapsedSec / totalDurationSec) * 100);

  const finishAd = useCallback(() => {
    if (vastAd && !completeFiredRef.current && elapsedSec >= totalDurationSec - 1) {
      completeFiredRef.current = true;
      firePixel(vastAd.completeUrls);
    }
    grantAdPass();
    onComplete();
  }, [vastAd, elapsedSec, totalDurationSec, onComplete]);

  // Attempt to load a real VAST video ad if configured via VITE_VAST_AD_TAG_URL
  useEffect(() => {
    const vastUrl = String(import.meta.env.VITE_VAST_AD_TAG_URL || '').trim();
    if (!vastUrl) return;
    let active = true;
    void fetchVastAd(vastUrl).then((parsed) => {
      if (!active || !parsed) return;
      setVastAd(parsed);
      setElapsedSec(0);
    });
    return () => {
      active = false;
    };
  }, []);

  // Fire VAST impression once loaded
  useEffect(() => {
    if (!vastAd || impressionFiredRef.current) return;
    impressionFiredRef.current = true;
    firePixel(vastAd.impressionUrls);
  }, [vastAd]);

  // Timer progression for fallback animated sponsor stage (when no VAST video is playing)
  useEffect(() => {
    if (vastAd || !playing) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = Math.min(totalDurationSec, prev + 0.25);
        return next;
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [vastAd, playing, totalDurationSec]);

  // Auto-advance to episode once full duration finishes
  useEffect(() => {
    if (elapsedSec >= totalDurationSec) {
      finishAd();
    }
  }, [elapsedSec, totalDurationSec, finishAd]);

  const togglePlay = () => {
    const next = !playing;
    setPlaying(next);
    const el = videoRef.current;
    if (el) {
      if (next) void el.play().catch(() => {});
      else el.pause();
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) videoRef.current.muted = next;
  };

  const sponsorHref = vastAd?.clickThroughUrl || MONETAG_DIRECT_LINK_URL;
  const sponsorTitle = vastAd?.adTitle || 'ZoneStream VIP · Bebas Iklan';
  const sponsorSubtitle = vastAd
    ? 'Klik untuk membuka halaman sponsor'
    : 'Nonton Anime, Donghua & Film HD tanpa jeda iklan · 2x EXP';

  return (
    <div className="relative w-full h-full bg-black overflow-hidden select-none">
      {/* Real VAST video ad if configured, otherwise sleek in-player animated sponsor stage */}
      {vastAd ? (
        <video
          ref={videoRef}
          src={vastAd.mediaUrl}
          autoPlay
          playsInline
          muted={muted}
          onTimeUpdate={(e) => setElapsedSec(e.currentTarget.currentTime)}
          onEnded={finishAd}
          onError={() => setVastAd(null)}
          className="w-full h-full object-contain bg-black"
        />
      ) : (
        <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-[#0D111A]">
          {poster && (
            <img
              src={poster}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-20 scale-110"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-br from-[#0F172A]/90 via-[#1E1B24]/80 to-[#2D140B]/85" />
          <div className="relative z-[1] text-center px-6 max-w-md -mt-6 sm:-mt-8">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] sm:text-[11px] font-extrabold tracking-wide uppercase mb-2.5">
              <Crown className="w-3.5 h-3.5" />
              <span>Pass Gratis 30 Menit</span>
            </div>
            <h3 className="text-base sm:text-xl font-black text-white leading-tight line-clamp-2">
              {episodeTitle}
            </h3>
            <p className="text-[11px] sm:text-xs text-gray-300 mt-1.5 leading-relaxed">
              Video akan segera diputar setelah iklan singkat selesai. Upgrade ke VIP untuk langsung nonton tanpa iklan.
            </p>
          </div>
        </div>
      )}

      {/* Subtle dark gradient at bottom so YouTube-style overlay stays crisp */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/95 via-black/55 to-transparent" />

      {/* Info popover when tapping (i) icon */}
      {infoOpen && (
        <div className="absolute bottom-24 left-3 z-20 w-64 rounded-xl bg-[#181B24] border border-white/15 p-3 text-[11px] text-gray-200 shadow-2xl">
          <p className="font-bold text-white mb-1">Mengapa iklan ini muncul?</p>
          <p className="leading-relaxed text-gray-300">
            Iklan singkat ini mendukung server gratis ZoneStream dan membuka Pass bebas iklan selama 30 menit ke depan.
          </p>
          <button
            type="button"
            onClick={() => setInfoOpen(false)}
            className="mt-2 text-amber-400 font-bold hover:underline"
          >
            Mengerti
          </button>
        </div>
      )}

      {/* Bottom-left Sponsor Card (exact YouTube in-stream style) */}
      <div className="absolute left-3 sm:left-4 bottom-12 sm:bottom-14 z-10 max-w-[66%] sm:max-w-sm">
        <div className="flex items-center gap-2.5 rounded-2xl bg-[#12151E]/92 border border-white/15 p-2 sm:p-2.5 shadow-xl">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-[#E84A18] to-amber-500 text-white flex items-center justify-center shrink-0">
            <Crown className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] sm:text-xs font-extrabold text-white truncate">
              {sponsorTitle}
            </p>
            <p className="text-[10px] text-gray-300 truncate">{sponsorSubtitle}</p>
          </div>
          <a
            href={sponsorHref}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 sm:px-3 py-1.5 rounded-full bg-white hover:bg-gray-100 text-slate-950 text-[10px] sm:text-[11px] font-extrabold whitespace-nowrap shrink-0 transition-colors"
          >
            Selengkapnya
          </a>
        </div>

        <div className="flex items-center gap-1.5 mt-1.5 pl-1 text-[10px] sm:text-[11px] text-white/90 font-semibold">
          <span>Bersponsor</span>
          <button
            type="button"
            onClick={() => setInfoOpen((v) => !v)}
            aria-label="Info iklan"
            className="text-white/80 hover:text-white"
          >
            <Info className="w-3 h-3" />
          </button>
          <span>· 1 dari 1</span>
        </div>
      </div>

      {/* Bottom-right Skip Button ("Lewati dalam 5d" -> "Lewati |▶") */}
      <button
        type="button"
        disabled={!canSkip}
        onClick={finishAd}
        className={`absolute right-3 sm:right-4 bottom-12 sm:bottom-14 z-10 min-h-[38px] px-3.5 sm:px-4 rounded-full font-extrabold text-xs inline-flex items-center gap-1.5 border transition-all ${
          canSkip
            ? 'bg-black/85 hover:bg-white text-white hover:text-slate-950 border-white/60 shadow-lg cursor-pointer'
            : 'bg-black/65 text-white/70 border-white/20 cursor-not-allowed'
        }`}
      >
        <span>{canSkip ? 'Lewati' : `Lewati (${skipRemainingSec}d)`}</span>
        <SkipForward className="w-3.5 h-3.5 fill-current" />
      </button>

      {/* Signature Yellow YouTube-style Progress Bar */}
      <div className="absolute inset-x-0 bottom-9 sm:bottom-10 h-[3px] bg-white/25 z-10">
        <div
          className="h-full bg-[#FACC15] transition-all duration-200 ease-linear"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Bottom Control Bar */}
      <div className="absolute inset-x-0 bottom-0 h-9 sm:h-10 px-2.5 sm:px-4 flex items-center justify-between gap-2 z-10">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Jeda iklan' : 'Putar iklan'}
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center"
          >
            {playing ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Nyalakan suara' : 'Bisukan'}
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <span className="px-2 py-0.5 rounded-full bg-black/55 text-[10px] sm:text-[11px] font-mono-tabular text-white/95 font-semibold">
            {formatTimer(elapsedSec)} / {formatTimer(totalDurationSec)}
          </span>
        </div>

        <button
          type="button"
          onClick={onUpgradeVip}
          className="px-2.5 py-1 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] sm:text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors"
        >
          <Crown className="w-3 h-3" />
          <span>Hapus Iklan (VIP)</span>
        </button>
      </div>
    </div>
  );
}
