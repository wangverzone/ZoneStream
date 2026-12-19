import React, { useRef, useState } from 'react';
import { FastForward, Rewind, Sun, Volume2, VolumeX } from 'lucide-react';

interface PlayerGestureLayerProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  brightness: number;
  onChangeBrightness: (value: number) => void;
  disabled?: boolean;
}

export function PlayerGestureLayer({
  videoRef,
  brightness,
  onChangeBrightness,
  disabled = false,
}: PlayerGestureLayerProps) {
  const lastTapRef = useRef<{ time: number; side: 'left' | 'right' }>({ time: 0, side: 'left' });
  const dragRef = useRef<{
    startY: number;
    startVal: number;
    side: 'left' | 'right';
    active: boolean;
  } | null>(null);

  const [seekFeedback, setSeekFeedback] = useState<{ side: 'left' | 'right'; label: string } | null>(
    null
  );
  const [hudFeedback, setHudFeedback] = useState<{
    kind: 'brightness' | 'volume';
    value: number;
  } | null>(null);

  const seekTimerRef = useRef<number | null>(null);
  const hudTimerRef = useRef<number | null>(null);

  if (disabled) return null;

  const showSeek = (side: 'left' | 'right', label: string) => {
    setSeekFeedback({ side, label });
    if (seekTimerRef.current) window.clearTimeout(seekTimerRef.current);
    seekTimerRef.current = window.setTimeout(() => setSeekFeedback(null), 650);
  };

  const showHud = (kind: 'brightness' | 'volume', value: number) => {
    setHudFeedback({ kind, value });
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => setHudFeedback(null), 700);
  };

  const triggerDoubleTapSeek = (side: 'left' | 'right') => {
    const videoEl = videoRef.current;
    if (!videoEl || !Number.isFinite(videoEl.duration)) return;
    const delta = side === 'left' ? -10 : 10;
    const target = Math.max(0, Math.min(videoEl.duration, videoEl.currentTime + delta));
    videoEl.currentTime = target;
    showSeek(side, side === 'left' ? '-10 dtk' : '+10 dtk');
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = touch.clientX - rect.left;
    const side: 'left' | 'right' = relX < rect.width / 2 ? 'left' : 'right';

    const videoEl = videoRef.current;
    dragRef.current = {
      startY: touch.clientY,
      startVal: side === 'left' ? brightness : videoEl ? videoEl.volume : 1,
      side,
      active: false,
    };

    const now = Date.now();
    if (now - lastTapRef.current.time < 290 && lastTapRef.current.side === side) {
      triggerDoubleTapSeek(side);
      lastTapRef.current.time = 0;
    } else {
      lastTapRef.current = { time: now, side };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || e.touches.length !== 1) return;
    const dy = drag.startY - e.touches[0].clientY;
    if (!drag.active && Math.abs(dy) < 14) return;
    drag.active = true;

    const range = e.currentTarget.getBoundingClientRect().height || 220;
    const deltaPct = dy / range;

    if (drag.side === 'left') {
      const nextB = Math.max(0.4, Math.min(1.25, Math.round((drag.startVal + deltaPct * 0.9) * 100) / 100));
      onChangeBrightness(nextB);
      showHud('brightness', Math.round(((nextB - 0.4) / 0.85) * 100));
    } else {
      const videoEl = videoRef.current;
      if (videoEl) {
        const nextV = Math.max(0, Math.min(1, drag.startVal + deltaPct));
        videoEl.volume = nextV;
        if (nextV > 0 && videoEl.muted) videoEl.muted = false;
        showHud('volume', Math.round(nextV * 100));
      }
    }
  };

  const handleTouchEnd = () => {
    dragRef.current = null;
  };

  return (
    <div
      className="absolute inset-x-0 top-0 bottom-14 z-[12] lg:hidden pointer-events-auto"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      aria-hidden="true"
    >
      {/* Double-tap seek feedback */}
      {seekFeedback && (
        <div
          className={`absolute top-1/2 -translate-y-1/2 ${
            seekFeedback.side === 'left' ? 'left-6' : 'right-6'
          } px-3.5 py-2.5 rounded-2xl bg-black/75 backdrop-blur-md border border-white/15 text-white flex flex-col items-center gap-1 shadow-xl pointer-events-none`}
        >
          {seekFeedback.side === 'left' ? (
            <Rewind className="w-5 h-5 text-[#E84A18]" />
          ) : (
            <FastForward className="w-5 h-5 text-[#E84A18]" />
          )}
          <span className="text-[11px] font-bold font-mono-tabular">{seekFeedback.label}</span>
        </div>
      )}

      {/* Vertical swipe brightness / volume HUD */}
      {hudFeedback && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-3 rounded-2xl bg-black/80 backdrop-blur-md border border-white/15 text-white flex items-center gap-2.5 shadow-xl pointer-events-none min-w-[140px]">
          {hudFeedback.kind === 'brightness' ? (
            <Sun className="w-4 h-4 text-amber-400 shrink-0" />
          ) : hudFeedback.value === 0 ? (
            <VolumeX className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <Volume2 className="w-4 h-4 text-sky-400 shrink-0" />
          )}
          <div className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                hudFeedback.kind === 'brightness' ? 'bg-amber-400' : 'bg-sky-400'
              }`}
              style={{ width: `${Math.max(0, Math.min(100, hudFeedback.value))}%` }}
            />
          </div>
          <span className="text-[11px] font-bold font-mono-tabular w-8 text-right">
            {hudFeedback.value}%
          </span>
        </div>
      )}
    </div>
  );
}
