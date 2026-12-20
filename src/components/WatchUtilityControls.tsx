import { useEffect, useState } from 'react';
import { Keyboard, Moon, Play, Pause, X } from 'lucide-react';

export type SleepTimerMode = 'off' | '15' | '30' | '60' | 'end';

interface SleepTimerButtonProps {
  mode: SleepTimerMode;
  remainingSeconds: number | null;
  onChangeMode: (nextMode: SleepTimerMode) => void;
}

const SLEEP_OPTIONS: Array<{ value: SleepTimerMode; label: string; hint: string }> = [
  { value: 'off', label: 'Mati', hint: 'Putar terus' },
  { value: '15', label: '15 menit', hint: 'Jeda otomatis 15m' },
  { value: '30', label: '30 menit', hint: 'Jeda otomatis 30m' },
  { value: '60', label: '60 menit', hint: 'Jeda otomatis 1 jam' },
  { value: 'end', label: 'Akhir episode', hint: 'Berhenti saat selesai' },
];

export function formatSleepRemaining(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function SleepTimerButton({
  mode,
  remainingSeconds,
  onChangeMode,
}: SleepTimerButtonProps) {
  const [open, setOpen] = useState(false);

  const active = mode !== 'off';
  const badgeText =
    mode === 'end'
      ? 'Akhir Ep'
      : remainingSeconds !== null && remainingSeconds > 0
        ? formatSleepRemaining(remainingSeconds)
        : mode !== 'off'
          ? `${mode}m`
          : '';

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Sleep Timer"
        aria-label="Sleep Timer"
        className={`min-h-[40px] px-2.5 sm:px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
          active
            ? 'bg-indigo-600 text-white border-indigo-500'
            : 'bg-white hover:bg-slate-100 dark:bg-[#15171F] dark:hover:bg-[#1E212B] text-slate-700 dark:text-gray-200 border-slate-200 dark:border-white/5'
        }`}
      >
        <Moon className="w-3.5 h-3.5 shrink-0" />
        <span className={active ? 'font-mono-tabular' : 'hidden sm:inline'}>
          {active ? badgeText : 'Sleep'}
        </span>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="menu"
            className="fixed left-3 right-3 bottom-4 sm:bottom-auto sm:left-auto sm:right-0 sm:absolute sm:top-[calc(100%+8px)] z-50 sm:w-56 rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 shadow-2xl p-2"
          >
            <div className="flex items-center justify-between px-2.5 py-1.5 mb-1 border-b border-slate-100 dark:border-white/[0.06]">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-indigo-500" />
                Sleep Timer
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup Sleep Timer"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-0.5">
              {SLEEP_OPTIONS.map((opt) => {
                const selected = mode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onChangeMode(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors ${
                      selected
                        ? 'bg-indigo-600 text-white'
                        : 'hover:bg-slate-100 dark:hover:bg-[#1E2230] text-slate-800 dark:text-gray-200'
                    }`}
                  >
                    <span className="text-xs font-bold">{opt.label}</span>
                    <span
                      className={`text-[10px] ${
                        selected ? 'text-indigo-100' : 'text-slate-400 dark:text-gray-500'
                      }`}
                    >
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

interface KeyboardShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { keys: ['Space', 'K'], label: 'Putar / Jeda video' },
  { keys: ['←', '→'], label: 'Mundur / Maju 10 detik' },
  { keys: ['↑', '↓'], label: 'Atur volume (+10% / -10%)' },
  { keys: ['M'], label: 'Bisu / Suara (Mute)' },
  { keys: ['F'], label: 'Layar penuh (Fullscreen)' },
  { keys: ['N'], label: 'Episode berikutnya' },
  { keys: ['?'], label: 'Buka / tutup panduan shortcut' },
];

export function KeyboardShortcutsModal({ open, onClose }: KeyboardShortcutsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 p-4 sm:p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <h3
            id="shortcuts-modal-title"
            className="text-sm font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2"
          >
            <Keyboard className="w-4 h-4 text-[#E84A18]" />
            Shortcut Keyboard Player
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup shortcut"
            className="min-h-[34px] min-w-[34px] rounded-xl bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          {SHORTCUTS.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-white/[0.06] last:border-b-0"
            >
              <span className="text-xs text-slate-700 dark:text-gray-300 font-medium">
                {item.label}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                {item.keys.map((k) => (
                  <kbd
                    key={k}
                    className="min-w-[26px] px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-[#1F2330] border border-slate-300 dark:border-white/15 text-[11px] font-mono-tabular font-bold text-slate-800 dark:text-white text-center"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px] text-slate-500 dark:text-gray-400">
          <span className="inline-flex items-center gap-1">
            <Play className="w-3 h-3" /> / <Pause className="w-3 h-3" /> Aktif di video HLS/MP4
          </span>
          <button
            type="button"
            onClick={onClose}
            className="font-bold text-[#E84A18] hover:underline"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}
