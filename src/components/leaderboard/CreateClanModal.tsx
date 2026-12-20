import type { FormEvent } from 'react';
import { AlertCircle } from 'lucide-react';

interface CreateClanModalProps {
  open: boolean;
  clanNotice: { type: 'ok' | 'err'; text: string } | null;
  clanName: string;
  clanTag: string;
  clanDesc: string;
  creatingClan: boolean;
  onChangeName: (v: string) => void;
  onChangeTag: (v: string) => void;
  onChangeDesc: (v: string) => void;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function CreateClanModal({
  open,
  clanNotice,
  clanName,
  clanTag,
  clanDesc,
  creatingClan,
  onChangeName,
  onChangeTag,
  onChangeDesc,
  onClose,
  onSubmit,
}: CreateClanModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#14161F] border border-slate-200 dark:border-white/10 p-5 sm:p-6 shadow-2xl space-y-4">
        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
          Buat Klan Baru
        </h3>
        {clanNotice?.type === 'err' && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-600 dark:text-rose-300 text-xs font-bold">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{clanNotice.text}</span>
          </div>
        )}
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-gray-300 mb-1">
              Nama Klan
            </label>
            <input
              type="text"
              required
              value={clanName}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder="Contoh: ZoneVerzon"
              className="w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-[#202533] text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-[#00A884]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-gray-300 mb-1">
              Tag Klan (3-5 Huruf)
            </label>
            <input
              type="text"
              required
              maxLength={6}
              value={clanTag}
              onChange={(e) => onChangeTag(e.target.value)}
              placeholder="Contoh: PVE"
              className="w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-[#202533] text-xs text-slate-900 dark:text-white uppercase border border-slate-200 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-[#00A884]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-gray-300 mb-1">
              Deskripsi / Moto Klan
            </label>
            <textarea
              rows={3}
              value={clanDesc}
              onChange={(e) => onChangeDesc(e.target.value)}
              placeholder="Moto atau syarat masuk klan..."
              className="w-full p-3 rounded-xl bg-slate-100 dark:bg-[#202533] text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-white/10 focus:outline-none focus:ring-1 focus:ring-[#00A884]"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-white text-xs font-bold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={creatingClan}
              className="px-5 py-2 rounded-xl bg-[#00A884] text-white text-xs font-bold shadow"
            >
              {creatingClan ? 'Membuat...' : 'Buat Klan Sekarang'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
