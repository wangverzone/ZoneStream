import { useState, type FormEvent } from 'react';
import { Check, Flag, X } from 'lucide-react';

interface ReportStreamModalProps {
  open: boolean;
  episodeId: string;
  mediaType: string;
  title: string;
  serverName: string;
  onClose: () => void;
}

const REPORT_REASONS = [
  'Video tidak mau diputar / error hitam',
  'Suara dan gambar tidak sinkron',
  'Subtitle hilang atau salah bahasa',
  'Link lambat / buffering terus',
  'Episode tertukar / salah judul',
];

export function ReportStreamModal({
  open,
  episodeId,
  mediaType,
  title,
  serverName,
  onClose,
}: ReportStreamModalProps) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      const token =
        localStorage.getItem('zonestream_session_token_v1') ||
        localStorage.getItem('donghive_session_token_v1') ||
        '';
      const resp = await fetch('/api/stream/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          episodeId,
          mediaType,
          title,
          serverName,
          reason,
          note: note.trim(),
        }),
      });
      const json = await resp.json().catch(() => null);
      if (!resp.ok || !json?.ok) {
        setError(json?.error || 'Gagal mengirim laporan. Coba lagi.');
        return;
      }
      setDone(true);
      setNote('');
      window.setTimeout(() => {
        setDone(false);
        onClose();
      }, 1300);
    } catch {
      setError('Koneksi bermasalah saat mengirim laporan.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <Flag className="w-4 h-4 text-rose-500" />
              Lapor Stream Rusak
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-gray-400 mt-0.5 line-clamp-1">
              {title} · {serverName || 'Server Utama'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {done ? (
          <div className="py-6 text-center space-y-2">
            <span className="w-11 h-11 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
              <Check className="w-5 h-5" />
            </span>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Laporan dikirim ke Founder!
            </p>
            <p className="text-xs text-slate-500 dark:text-gray-400">
              Terima kasih sudah membantu menjaga kualitas stream.
            </p>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-gray-300 block">
                Masalah yang ditemukan
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-100 dark:bg-[#1D202A] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#E84A18]"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-gray-300 block">
                Catatan tambahan (opsional)
              </label>
              <textarea
                rows={2}
                maxLength={240}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: error muncul di menit 12:30..."
                className="w-full p-2.5 rounded-xl bg-slate-100 dark:bg-[#1D202A] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#E84A18]"
              />
            </div>
            {error && (
              <p className="text-xs font-bold text-rose-500">{error}</p>
            )}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[38px] px-4 rounded-xl bg-slate-100 dark:bg-white/10 text-xs font-bold text-slate-700 dark:text-gray-200"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={sending}
                className="min-h-[38px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold disabled:opacity-60"
              >
                {sending ? 'Mengirim...' : 'Kirim Laporan'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
