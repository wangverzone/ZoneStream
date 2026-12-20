import { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';

type UpdateFn = (reloadPage?: boolean) => Promise<void>;

export function PWAUpdatePrompt() {
  const [updateFn, setUpdateFn] = useState<UpdateFn | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<UpdateFn>;
      if (typeof custom.detail === 'function') {
        setUpdateFn(() => custom.detail);
      }
    };
    window.addEventListener('zonestream-pwa-update', handler);
    return () => window.removeEventListener('zonestream-pwa-update', handler);
  }, []);

  if (!updateFn) return null;

  const handleUpdate = async () => {
    setUpdating(true);
    try {
      await updateFn(true);
    } catch {
      window.location.reload();
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 right-4 left-4 sm:left-auto sm:w-[360px] z-[90] rounded-2xl bg-white dark:bg-[#151822] border border-[#E84A18]/40 shadow-2xl p-3.5 flex items-start gap-3"
    >
      <div className="w-9 h-9 rounded-xl bg-[#E84A18]/15 text-[#E84A18] flex items-center justify-center shrink-0">
        <RefreshCw className={`w-4 h-4 ${updating ? 'animate-spin' : ''}`} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-extrabold text-slate-900 dark:text-white">
          Pembaruan ZoneStream Tersedia
        </p>
        <p className="text-[11px] text-slate-600 dark:text-gray-400 mt-0.5 leading-snug">
          Versi terbaru siap dipakai dengan perbaikan tampilan dan pemutar video.
        </p>
        <div className="flex items-center gap-2 mt-2.5">
          <button
            type="button"
            disabled={updating}
            onClick={() => void handleUpdate()}
            className="min-h-[34px] px-3 rounded-lg bg-[#E84A18] hover:bg-[#F35B2B] text-white text-[11px] font-bold transition-colors disabled:opacity-60"
          >
            {updating ? 'Memperbarui...' : 'Perbarui Sekarang'}
          </button>
          <button
            type="button"
            disabled={updating}
            onClick={() => setUpdateFn(null)}
            className="min-h-[34px] px-3 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-gray-200 text-[11px] font-bold transition-colors"
          >
            Nanti
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setUpdateFn(null)}
        aria-label="Tutup pemberitahuan pembaruan"
        className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
