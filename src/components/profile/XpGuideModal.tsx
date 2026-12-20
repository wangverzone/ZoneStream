import { X } from 'lucide-react';

interface XpGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function XpGuideModal({ open, onClose }: XpGuideModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Cara Naik Level &amp; Dapatkan XP
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan XP"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-slate-500 dark:text-gray-400 mb-3">
          Progress bar level meningkat otomatis dari <strong>durasi menonton anime</strong> dan{' '}
          <strong>jumlah komentar</strong> yang kamu berikan! Member <strong>VIP / Founder</strong> otomatis mendapat{' '}
          <strong className="text-amber-500">2× EXP Lipat Ganda</strong>.
        </p>
        <ul className="space-y-2.5 text-xs text-slate-700 dark:text-gray-300">
          <li className="flex items-center justify-between p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <span className="font-semibold">Durasi Menonton Anime (Per Menit)</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono-tabular">
              +15 <span className="text-amber-500">(VIP +30)</span>
            </span>
          </li>
          <li className="flex items-center justify-between p-3 rounded-xl bg-sky-500/10 border border-sky-500/20">
            <span className="font-semibold">Beri Komentar / Balasan</span>
            <span className="font-bold text-sky-600 dark:text-sky-400 font-mono-tabular">
              +25 <span className="text-amber-500">(VIP +50)</span>
            </span>
          </li>
          <li className="flex items-center justify-between p-3 rounded-xl bg-slate-100 dark:bg-[#1B1E26]">
            <span>Bonus Nonton Harian Pertama</span>
            <span className="font-bold text-[#E84A18] font-mono-tabular">
              +50 <span className="text-amber-500">(VIP +100)</span>
            </span>
          </li>
          <li className="flex items-center justify-between p-3 rounded-xl bg-slate-100 dark:bg-[#1B1E26]">
            <span>Bonus Streak Nonton Beruntun</span>
            <span className="font-bold text-amber-500 font-mono-tabular">
              +75 <span className="text-amber-400">(VIP +150)</span>
            </span>
          </li>
          <li className="flex items-center justify-between p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
            <span className="font-semibold">Hadiah Koin Setiap Naik Level</span>
            <span className="font-bold text-amber-600 dark:text-amber-400 font-mono-tabular">
              +350~2.000 Koin
            </span>
          </li>
          <li className="flex items-center justify-between p-3 rounded-xl bg-slate-100 dark:bg-[#1B1E26]">
            <span>Nonton Episode Baru</span>
            <span className="font-bold text-[#3B82F6] font-mono-tabular">
              +30 <span className="text-amber-500">(VIP +60)</span>
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}
