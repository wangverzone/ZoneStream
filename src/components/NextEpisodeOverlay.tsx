import { FastForward, Play, X } from 'lucide-react';

interface SkipIntroButtonProps {
  visible: boolean;
  skipSeconds: number;
  onSkip: () => void;
}

export function SkipIntroButton({ visible, skipSeconds, onSkip }: SkipIntroButtonProps) {
  if (!visible) return null;
  return (
    <button
      type="button"
      onClick={onSkip}
      className="absolute right-3 bottom-16 z-20 min-h-[40px] px-3.5 py-2 rounded-xl bg-black/85 hover:bg-[#E84A18] border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xl transition-colors cursor-pointer"
    >
      <FastForward className="w-3.5 h-3.5" />
      <span>Skip Intro (+{skipSeconds}d)</span>
    </button>
  );
}

interface NextEpisodeCountdownCardProps {
  visible: boolean;
  nextTitle: string;
  nextNumber?: string;
  countdown: number;
  totalSeconds?: number;
  onPlayNow: () => void;
  onCancel: () => void;
}

export function NextEpisodeCountdownCard({
  visible,
  nextTitle,
  nextNumber,
  countdown,
  totalSeconds = 10,
  onPlayNow,
  onCancel,
}: NextEpisodeCountdownCardProps) {
  if (!visible) return null;

  const pct = Math.min(100, Math.max(0, ((totalSeconds - countdown) / totalSeconds) * 100));

  return (
    <div className="absolute right-3 bottom-16 z-20 w-[min(92%,310px)] rounded-2xl bg-[#11141E]/95 border border-white/15 p-3.5 shadow-2xl text-white overflow-hidden">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0">
          <p className="text-[11px] font-bold text-[#E84A18]">
            Lanjut Otomatis dalam <span className="font-mono-tabular">{countdown}d</span>
          </p>
          <p className="text-xs font-bold truncate mt-0.5">
            {nextNumber ? `Ep ${nextNumber} — ` : ''}
            {nextTitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Batalkan putar otomatis"
          className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden mb-2.5">
        <div
          className="h-full bg-[#E84A18] transition-all duration-500 ease-linear rounded-full"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onPlayNow}
          className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Lanjut Sekarang</span>
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold"
        >
          Batal
        </button>
      </div>
    </div>
  );
}

