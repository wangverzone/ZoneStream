import { useEffect, useState } from 'react';
import {
  Check,
  Coins,
  Crown,
  ExternalLink,
  Loader2,
  Pause,
  Play,
  ShieldCheck,
  Ticket,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AdsterraBanner300x250 } from './AdsterraAds';
import { useAuth } from '../context/AuthContext';
import { grantAdPass } from '../utils/adPass';
import { EPISODE_UNLOCK_COIN_COST } from '../data/storeCatalog';

export const MONETAG_DIRECT_LINK_URL = 'https://uplcm.com/4/12529253';

const AD_DURATION_SECONDS = 10;

interface WatchAdsModalProps {
  open: boolean;
  episodeId?: string;
  episodeTitle: string;
  onUnlock: () => void;
  onClose: () => void;
  onUpgrade?: () => void;
}

export function WatchAdsModal({
  open,
  episodeId,
  episodeTitle,
  onUnlock,
  onClose,
  onUpgrade,
}: WatchAdsModalProps) {
  const { user, isPremium, loading, applyUserSnapshot } = useAuth();
  const navigate = useNavigate();
  const [secondsLeft, setSecondsLeft] = useState(AD_DURATION_SECONDS);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [unlockingCoin, setUnlockingCoin] = useState(false);
  const [coinError, setCoinError] = useState<string | null>(null);

  useEffect(() => {
    if (loading || !open) return;
    if (isPremium) {
      onUnlock();
      return;
    }
    setSecondsLeft(AD_DURATION_SECONDS);
    setPlaying(true);
  }, [loading, open, isPremium, onUnlock]);

  useEffect(() => {
    if (loading || !open || isPremium || !playing || secondsLeft <= 0) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [loading, open, isPremium, playing, secondsLeft]);

  if (loading || !open || isPremium) return null;

  const isUnlocked = secondsLeft <= 0;
  const elapsed = AD_DURATION_SECONDS - secondsLeft;
  const progressPercent = (elapsed / AD_DURATION_SECONDS) * 100;

  const handleConfirmUnlock = () => {
    grantAdPass();
    onUnlock();
  };

  const handleUnlockEpisode = async (useTicket = false) => {
    if (!user) {
      onClose();
      navigate('/profile');
      return;
    }
    if (!episodeId) return;
    setUnlockingCoin(true);
    setCoinError(null);
    try {
      const token =
        localStorage.getItem('zonestream_session_token_v1') ||
        localStorage.getItem('donghive_session_token_v1') ||
        '';
      const res = await fetch('/api/store/unlock-episode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ episodeId, episodeTitle, useTicket }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setCoinError(
          json?.error ||
            (useTicket
              ? 'Gagal menggunakan Tiket VIP untuk episode ini.'
              : 'Koin tidak cukup untuk membuka episode ini.')
        );
      } else {
        if (json?.user) applyUserSnapshot(json.user);
        onUnlock();
      }
    } catch {
      setCoinError('Gagal menghubungi server. Coba lagi.');
    } finally {
      setUnlockingCoin(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="watch-ads-title"
    >
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 p-4 sm:p-5 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[#E84A18] text-xs font-semibold mb-1">
              <Timer className="w-4 h-4 shrink-0" />
              <span>Iklan Pre-Roll · Pass Nonton Free 30 Menit</span>
            </div>
            <h2
              id="watch-ads-title"
              className="text-base font-bold text-slate-900 dark:text-white line-clamp-1"
            >
              {episodeTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* In-Page Pre-Roll Video-Style Sponsor Stage (Never redirects the user away!) */}
        <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-[#0B0D13] border border-white/10 mb-3 flex flex-col items-center justify-center">
          {/* Top overlay bar */}
          <div className="absolute inset-x-0 top-0 p-2.5 flex items-center justify-between gap-2 bg-gradient-to-b from-black/85 to-transparent z-10">
            <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-extrabold uppercase tracking-wide">
              Sponsor · 00:{String(secondsLeft).padStart(2, '0')}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? 'Jeda iklan' : 'Lanjutkan iklan'}
                className="w-7 h-7 rounded-lg bg-black/70 text-white flex items-center justify-center hover:bg-black"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Nyalakan suara' : 'Bisukan'}
                className="w-7 h-7 rounded-lg bg-black/70 text-white flex items-center justify-center hover:bg-black"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Center live ad display: real Adsterra 300x250 slot inside the player frame */}
          <div className="w-full h-full flex items-center justify-center p-2 pt-9 pb-7">
            <div className="scale-[0.82] sm:scale-[0.9] origin-center">
              <AdsterraBanner300x250 />
            </div>
          </div>

          {/* Bottom progress bar */}
          <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/90 to-transparent z-10">
            <div className="flex items-center justify-between text-[11px] text-white/90 mb-1">
              <span>
                {isUnlocked
                  ? 'Iklan selesai — Pass 30 menit siap diaktifkan!'
                  : playing
                    ? `Tetap di halaman ini · Mulai dalam ${secondsLeft}s`
                    : 'Iklan dijeda — tekan Play untuk melanjutkan'}
              </span>
              <span className="font-mono-tabular font-bold text-amber-400">
                {elapsed}/{AD_DURATION_SECONDS}s
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-[#E84A18] transition-all duration-300 ease-linear rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Primary Action: Continue watching inside ZoneStream (no redirect!) */}
        <button
          type="button"
          disabled={!isUnlocked}
          onClick={handleConfirmUnlock}
          className={`w-full min-h-[46px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
            !isUnlocked
              ? 'bg-slate-200 dark:bg-white/10 text-slate-400 dark:text-gray-400 cursor-not-allowed'
              : 'bg-[#E84A18] hover:bg-[#F35B2B] text-white shadow-lg shadow-[#E84A18]/25 active:scale-[0.98]'
          }`}
        >
          <Play className="w-4 h-4 fill-current" />
          <span>
            {isUnlocked
              ? 'Lewati & Mulai Nonton (Pass 30 Menit)'
              : `Tunggu Iklan Selesai (${secondsLeft}s)...`}
          </span>
        </button>

        {/* Optional: Permanently unlock this single episode with VIP Ticket or Coins */}
        {episodeId && (
          <div className="mt-2.5 space-y-2">
            {Math.max(0, Number(user?.vipEpisodeTickets ?? 0)) > 0 && (
              <button
                type="button"
                disabled={unlockingCoin}
                onClick={() => void handleUnlockEpisode(true)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
              >
                {unlockingCoin ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Ticket className="w-4 h-4" />
                )}
                <span>
                  Buka Gratis Pakai Tiket VIP (Stok: {Math.max(0, Number(user?.vipEpisodeTickets ?? 0))})
                </span>
              </button>
            )}
            <button
              type="button"
              disabled={unlockingCoin}
              onClick={() => void handleUnlockEpisode(false)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-700 dark:text-amber-300 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {unlockingCoin ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Coins className="w-4 h-4" />
              )}
              <span>
                Buka Permanen ({EPISODE_UNLOCK_COIN_COST} Koin)
                {user ? ` · Saldo ${Math.max(0, Number(user.coins ?? 0))}` : ''}
              </span>
            </button>
            {coinError && (
              <p className="text-[11px] font-semibold text-rose-500 text-center">{coinError}</p>
            )}
          </div>
        )}

        {/* Optional Monetag Direct Link — only opens if user explicitly chooses to support */}
        <a
          href={MONETAG_DIRECT_LINK_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2.5 w-full min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-[11px] font-semibold text-slate-600 dark:text-gray-300 flex items-center justify-center gap-1.5 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          <span>Buka Halaman Sponsor di Tab Baru (Opsional · Dukung ZoneStream)</span>
        </a>

        {/* Compact Free vs VIP Comparison Card */}
        <div className="mt-3 rounded-2xl bg-slate-50 dark:bg-[#0E1016] border border-slate-200 dark:border-white/10 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-extrabold text-slate-800 dark:text-white inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
              Perbandingan Free vs VIP
            </span>
            <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
              Tanpa tunggu iklan
            </span>
          </div>
          <div className="grid grid-cols-3 text-[11px] gap-y-1.5 items-center">
            <span className="text-slate-500 dark:text-gray-400 font-medium">Fitur</span>
            <span className="text-center font-bold text-slate-600 dark:text-gray-300">Free</span>
            <span className="text-center font-bold text-amber-600 dark:text-amber-400">VIP</span>

            <span className="text-slate-700 dark:text-gray-200">Iklan Pre-Roll</span>
            <span className="text-center text-slate-500 dark:text-gray-400">10s / 30m</span>
            <span className="text-center text-emerald-600 dark:text-emerald-400 font-bold inline-flex items-center justify-center gap-0.5">
              <Check className="w-3 h-3" /> 0 Iklan
            </span>

            <span className="text-slate-700 dark:text-gray-200">Bonus EXP</span>
            <span className="text-center text-slate-500 dark:text-gray-400">1x</span>
            <span className="text-center text-emerald-600 dark:text-emerald-400 font-bold">2x EXP</span>
          </div>
          <button
            type="button"
            onClick={() => {
              if (onUpgrade) {
                onUpgrade();
              } else {
                navigate('/profile', { replace: true });
              }
            }}
            className="mt-2.5 w-full min-h-[40px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
          >
            <Crown className="w-4 h-4" />
            <span>Upgrade ke VIP — Langsung Nonton Tanpa Iklan</span>
          </button>
        </div>
      </div>
    </div>
  );
}
