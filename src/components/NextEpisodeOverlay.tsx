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
      className="absolute right-3 bottom-16 z-20 min-h-[40px] px-3.5 py-2 rounded-xl bg-black/80 hover:bg-[#E84A18] backdrop-blur-md border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xl transition-colors cursor-pointer"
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
  onPlayNow: () => void;
  onCancel: () => void;
}

export function NextEpisodeCountdownCard({
  visible,
  nextTitle,
  nextNumber,
  countdown,
  onPlayNow,
  onCancel,
}: NextEpisodeCountdownCardProps) {
  if (!visible) return null;

  return (
    <div className="absolute right-3 bottom-16 z-20 w-[min(90%,300px)] rounded-2xl bg-[#11141E]/95 backdrop-blur-md border border-white/15 p-3.5 shadow-2xl text-white">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[#E84A18]">
            Episode Berikutnya · <span className="font-mono-tabular">{countdown}d</span>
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
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onPlayNow}
          className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Putar Sekarang</span>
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
