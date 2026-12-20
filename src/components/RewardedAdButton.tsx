import { useEffect, useState } from 'react';
import { Check, Coins, ExternalLink, Gift, Timer, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AdsterraBanner300x250 } from './AdsterraAds';
import { MONETAG_DIRECT_LINK_URL } from './WatchAdsModal';

const REWARD_DAILY_KEY = 'zonestream_ad_coin_daily_v1';
const MAX_DAILY_CLAIMS = 5;
const COIN_REWARD = 25;
const AD_COUNTDOWN_SECONDS = 10;

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function readTodayCount(): number {
  try {
    const raw = localStorage.getItem(REWARD_DAILY_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date?: string; count?: number };
    return parsed.date === getTodayKey() ? Number(parsed.count) || 0 : 0;
  } catch {
    return 0;
  }
}

function saveTodayCount(count: number): void {
  try {
    localStorage.setItem(REWARD_DAILY_KEY, JSON.stringify({ date: getTodayKey(), count }));
  } catch {
    // ignore
  }
}

interface RewardedAdButtonProps {
  compact?: boolean;
  className?: string;
}

export function RewardedAdButton({ compact = false, className = '' }: RewardedAdButtonProps) {
  const { user, isPremium, refreshUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(AD_COUNTDOWN_SECONDS);
  const [claiming, setClaiming] = useState(false);
  const [dailyCount, setDailyCount] = useState(() => readTodayCount());
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!open || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, secondsLeft]);

  if (!user) return null;

  const remainingToday = Math.max(0, MAX_DAILY_CLAIMS - dailyCount);
  const canClaimNow = secondsLeft <= 0 && !claiming;
  const elapsed = AD_COUNTDOWN_SECONDS - secondsLeft;
  const progressPercent = (elapsed / AD_COUNTDOWN_SECONDS) * 100;

  const handleOpen = () => {
    setStatusMsg(null);
    setSecondsLeft(AD_COUNTDOWN_SECONDS);
    setDailyCount(readTodayCount());
    setOpen(true);
  };

  const handleClaim = async () => {
    if (!canClaimNow) return;
    setClaiming(true);
    setStatusMsg(null);
    try {
      const token =
        localStorage.getItem('zonestream_session_token_v1') ||
        localStorage.getItem('donghive_session_token_v1') ||
        '';
      const resp = await fetch('/api/coins/ad-reward', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const json = await resp.json().catch(() => null);
      if (!resp.ok || !json?.ok) {
        setStatusMsg({
          type: 'err',
          text: json?.error || 'Gagal mengklaim koin. Coba lagi sebentar lagi.',
        });
        if (typeof json?.claimsToday === 'number') {
          setDailyCount(json.claimsToday);
          saveTodayCount(json.claimsToday);
        }
        return;
      }
      const nextCount = typeof json.claimsToday === 'number' ? json.claimsToday : dailyCount + 1;
      setDailyCount(nextCount);
      saveTodayCount(nextCount);
      setStatusMsg({
        type: 'ok',
        text: `+${json.rewardAmount || COIN_REWARD} Koin berhasil masuk ke saldo!`,
      });
      await refreshUser();
      window.setTimeout(() => setOpen(false), 1200);
    } catch {
      setStatusMsg({ type: 'err', text: 'Koneksi bermasalah. Coba ulangi.' });
    } finally {
      setClaiming(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        disabled={remainingToday <= 0}
        className={`inline-flex items-center justify-center gap-1.5 font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
          compact
            ? 'min-h-[34px] px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-600 dark:text-amber-300 text-[11px]'
            : 'min-h-[42px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs shadow-sm'
        } ${className}`}
      >
        <Gift className={compact ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'} />
        <span>
          {remainingToday <= 0
            ? 'Kuota Koin Iklan Hari Ini Habis'
            : `Tonton Iklan +${COIN_REWARD} Koin (${remainingToday}/${MAX_DAILY_CLAIMS})`}
        </span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 p-4 sm:p-5 shadow-2xl space-y-3 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 text-amber-500 text-xs font-extrabold mb-0.5">
                  <Coins className="w-4 h-4" />
                  <span>Bonus Koin Sukarela</span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Klaim +{COIN_REWARD} Koin
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-gray-400 mt-0.5">
                  Tetap di halaman ini selama {AD_COUNTDOWN_SECONDS} detik · Sisa kuota hari ini:{' '}
                  <strong>{remainingToday}/{MAX_DAILY_CLAIMS}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup"
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-400 hover:text-slate-900 dark:hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* In-page sponsor ad frame */}
            <div className="rounded-2xl bg-[#0B0D13] border border-white/10 p-2.5 flex flex-col items-center gap-2">
              <div className="w-full flex items-center justify-between text-[11px]">
                <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-extrabold uppercase tracking-wide">
                  Sponsor · 00:{String(secondsLeft).padStart(2, '0')}
                </span>
                <span className="inline-flex items-center gap-1 font-mono-tabular font-bold text-amber-400">
                  <Timer className="w-3.5 h-3.5" />
                  {secondsLeft > 0 ? `${elapsed}/${AD_COUNTDOWN_SECONDS}s` : 'Selesai'}
                </span>
              </div>

              <div className="w-full flex items-center justify-center py-0.5">
                {isPremium ? (
                  <div className="w-full min-h-[180px] rounded-xl bg-gradient-to-br from-[#1C1620] via-[#171923] to-[#26160F] border border-amber-500/30 p-5 flex flex-col items-center justify-center text-center gap-2.5">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-amber-400 flex items-center justify-center">
                      <Coins className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-extrabold text-white">
                      Bonus Koin Aktif (VIP / Founder)
                    </p>
                    <p className="text-[11px] text-gray-300 leading-relaxed max-w-xs">
                      Iklan display disembunyikan untuk akun VIP/Founder. Tunggu hitungan mundur selesai untuk langsung klaim +{COIN_REWARD} koin harian.
                    </p>
                  </div>
                ) : (
                  <div className="scale-[0.88] sm:scale-95 origin-center">
                    <AdsterraBanner300x250 />
                  </div>
                )}
              </div>

              <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-[#E84A18] transition-all duration-300 ease-linear rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {statusMsg && (
              <div
                className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                  statusMsg.type === 'ok'
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30'
                }`}
              >
                {statusMsg.type === 'ok' && <Check className="w-4 h-4 shrink-0" />}
                <span>{statusMsg.text}</span>
              </div>
            )}

            <button
              type="button"
              disabled={!canClaimNow}
              onClick={() => void handleClaim()}
              className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-200 dark:disabled:bg-white/10 disabled:text-slate-400 text-slate-950 font-extrabold text-sm transition-colors"
            >
              {claiming
                ? 'Memproses...'
                : secondsLeft > 0
                  ? `Tunggu Iklan Selesai (${secondsLeft}s)...`
                  : `Klaim +${COIN_REWARD} Koin Sekarang`}
            </button>

            <a
              href={MONETAG_DIRECT_LINK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-[11px] font-semibold text-slate-600 dark:text-gray-300 flex items-center justify-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>Buka Halaman Sponsor di Tab Baru (Opsional)</span>
            </a>
          </div>
        </div>
      )}
    </>
  );
}
