import { type CSSProperties, useEffect, useState } from 'react';
import { CheckCircle2, Coins, Crown, PackageCheck, Sparkles, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { NinnaButton } from '../ui/ninna';
import { playStoreSoundEffect } from '../../utils/soundEffects';

export interface StoreRewardEvent {
  id: number;
  kind: 'vip' | 'coins' | 'cosmetic';
  itemName: string;
  coinsAdded?: number;
  bonusExp?: number;
  durationDays?: number;
  coinsSpent?: number;
  message?: string;
}

const BURST_PARTICLES: Array<{ tx: string; ty: string; rot: string; delay: string }> = [
  { tx: '-54px', ty: '-42px', rot: '-24deg', delay: '0ms' },
  { tx: '-26px', ty: '-58px', rot: '16deg', delay: '45ms' },
  { tx: '0px', ty: '-64px', rot: '-12deg', delay: '80ms' },
  { tx: '28px', ty: '-56px', rot: '22deg', delay: '35ms' },
  { tx: '56px', ty: '-40px', rot: '30deg', delay: '95ms' },
  { tx: '-40px', ty: '-22px', rot: '-18deg', delay: '120ms' },
  { tx: '42px', ty: '-24px', rot: '18deg', delay: '110ms' },
];

export function useAnimatedNumber(target: number, durationMs = 700): number {
  const safeTarget = Math.max(0, Math.floor(Number(target) || 0));
  const [display, setDisplay] = useState<number>(safeTarget);

  useEffect(() => {
    const startVal = display;
    if (startVal === safeTarget) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(safeTarget);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + (safeTarget - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeTarget, durationMs]);

  return display;
}

interface StoreRewardCelebrationProps {
  event: StoreRewardEvent | null;
  onDismiss?: () => void;
  showInventoryLink?: boolean;
}

export function StoreRewardCelebration({
  event,
  onDismiss,
  showInventoryLink = true,
}: StoreRewardCelebrationProps) {
  const targetCounter =
    event?.coinsAdded && event.coinsAdded > 0
      ? event.coinsAdded
      : event?.bonusExp && event.bonusExp > 0
      ? event.bonusExp
      : 0;

  const [counted, setCounted] = useState(0);

  useEffect(() => {
    if (!event) return;

    if (event.kind === 'coins' || (event.coinsAdded ?? 0) > 0) {
      playStoreSoundEffect('coinGain');
    } else if (event.kind === 'vip') {
      playStoreSoundEffect('vipUnlock');
    } else {
      playStoreSoundEffect('itemPurchase');
    }

    if (targetCounter <= 0) {
      setCounted(0);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setCounted(targetCounter);
      return;
    }

    setCounted(0);
    let rafId = 0;
    const startTime = performance.now();
    const duration = 850;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCounted(Math.round(targetCounter * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [event, targetCounter]);

  if (!event) return null;

  const isCoins = event.kind === 'coins' || (event.coinsAdded ?? 0) > 0;
  const isVip = event.kind === 'vip';

  return (
    <div
      key={event.id}
      role="status"
      aria-live="polite"
      className="relative overflow-hidden rounded-2xl border border-success/40 bg-base-100 p-4 sm:p-5 shadow-lg animate-coin-success-pop"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          {/* Icon + Floating Coin Particle Burst */}
          <div className="relative shrink-0">
            <span
              className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                isCoins
                  ? 'bg-warning/20 text-warning'
                  : isVip
                  ? 'bg-warning/20 text-warning'
                  : 'bg-success/20 text-success'
              }`}
            >
              {isCoins ? (
                <Coins className="w-6 h-6" />
              ) : isVip ? (
                <Crown className="w-6 h-6" />
              ) : (
                <Sparkles className="w-6 h-6" />
              )}
            </span>

            {/* Floating burst particles */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              {BURST_PARTICLES.map((p, idx) => (
                <span
                  key={idx}
                  style={
                    {
                      '--coin-tx': p.tx,
                      '--coin-ty': p.ty,
                      '--coin-rot': p.rot,
                      animationDelay: p.delay,
                    } as CSSProperties
                  }
                  className="absolute animate-coin-particle"
                >
                  {isVip && idx % 2 === 1 ? (
                    <Sparkles className="w-3.5 h-3.5 text-warning" />
                  ) : (
                    <Coins className="w-3.5 h-3.5 text-warning" />
                  )}
                </span>
              ))}
            </div>
          </div>

          {/* Copy + Animated Counter */}
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-success">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isVip
                  ? 'Langganan VIP Aktif'
                  : isCoins
                  ? 'Koin Berhasil Ditambahkan'
                  : 'Pembelian Item Berhasil'}
              </span>
            </div>
            <p className="text-sm sm:text-base font-extrabold text-base-content truncate">
              {event.itemName}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-base-content/70">
              {isCoins && (event.coinsAdded ?? 0) > 0 && (
                <span className="font-mono-tabular font-black text-warning text-sm">
                  +{counted.toLocaleString('id-ID')} Koin
                </span>
              )}
              {isVip && (event.durationDays ?? 0) > 0 && (
                <span className="font-semibold text-base-content/85">
                  Aktif +{event.durationDays} hari
                </span>
              )}
              {isVip && (event.bonusExp ?? 0) > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular font-bold text-success">
                    +{counted.toLocaleString('id-ID')} EXP
                  </span>
                </>
              )}
              {!isCoins && !isVip && (
                <span>
                  {event.message || 'Item sudah masuk otomatis ke Inventaris kamu.'}
                </span>
              )}
              {event.coinsSpent && event.coinsSpent > 0 ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-base-content/60">
                    -{event.coinsSpent.toLocaleString('id-ID')} Koin
                  </span>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          {showInventoryLink && !isCoins && (
            <Link to="/profile?tab=inventory">
              <NinnaButton variant="soft" color="primary" size="sm">
                <PackageCheck className="w-4 h-4" />
                <span>Lihat Inventaris</span>
              </NinnaButton>
            </Link>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Tutup notifikasi sukses"
              className="w-8 h-8 rounded-lg bg-base-50 border border-border hover:border-border-hover text-base-content/65 hover:text-base-content flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
