import { useEffect, useState } from 'react';
import { getNameplateById, getProfileEffectById } from '../data/discordCollectibles';

interface ProfileEffectOverlayProps {
  effectId?: string;
  mode?: 'preview' | 'banner' | 'card';
  className?: string;
}

/**
 * Renders animated Discord Collectibles Profile Effect layers cleanly over profile headers
 * or store/inventory previews, with thumbnail/reducedMotion fallback on network error.
 */
export function ProfileEffectOverlay({
  effectId,
  mode = 'card',
  className = '',
}: ProfileEffectOverlayProps) {
  const spec = getProfileEffectById(effectId);
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});
  const [layerIndex, setLayerIndex] = useState(0);

  useEffect(() => {
    setFailedSrcs({});
    setLayerIndex(0);
  }, [effectId]);

  useEffect(() => {
    if (!spec || spec.effects.length <= 1) return;
    const first = spec.effects[0];
    const timer = window.setTimeout(() => {
      setLayerIndex(1);
    }, Math.min(3500, Math.max(800, first.duration || 1800)));
    return () => window.clearTimeout(timer);
  }, [spec]);

  if (!spec) return null;

  const activeLayer = spec.effects[layerIndex] || spec.effects[0];
  const candidateSrcs = [
    activeLayer?.src,
    spec.thumbnailPreviewSrc,
    spec.reducedMotionSrc,
    spec.staticFrameSrc,
  ].filter((u): u is string => Boolean(u && !failedSrcs[u]));

  const primarySrc = candidateSrcs[0] || '';

  if (!primarySrc) {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 opacity-45 ${className}`}
        style={{
          background: `radial-gradient(circle at 60% 25%, ${spec.accentColor}44, transparent 70%)`,
        }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      <img
        src={primarySrc}
        alt=""
        referrerPolicy="no-referrer"
        onError={() =>
          setFailedSrcs((prev) => ({
            ...prev,
            [primarySrc]: true,
          }))
        }
        className={
          mode === 'preview'
            ? 'w-full h-full object-cover opacity-90'
            : mode === 'banner'
            ? 'w-full h-full object-cover object-center opacity-70 mix-blend-screen'
            : 'w-full h-full object-cover object-top opacity-75 mix-blend-screen'
        }
      />
    </div>
  );
}

interface NameplateBarProps {
  nameplateId?: string;
  children: React.ReactNode;
  className?: string;
  compact?: boolean;
}

/**
 * Wraps username/identity rows with an equipped themed Nameplate bar.
 */
export function NameplateBar({
  nameplateId,
  children,
  className = '',
  compact = false,
}: NameplateBarProps) {
  const np = getNameplateById(nameplateId);
  if (!np) return <>{children}</>;

  return (
    <div
      className={`relative inline-flex items-center gap-1.5 rounded-xl border shadow-sm overflow-hidden ${
        compact ? 'px-2.5 py-1' : 'px-3 py-1.5'
      } ${np.textClass} ${className}`}
      style={{
        backgroundImage: np.gradientCss,
        borderColor: np.borderColor,
        boxShadow: `0 0 18px ${np.accentColor}2e`,
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30 bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.22)_50%,transparent_75%)] bg-[length:200%_100%]"
      />
      <span className="relative z-10 inline-flex items-center gap-1.5 flex-wrap min-w-0">
        {children}
      </span>
    </div>
  );
}
