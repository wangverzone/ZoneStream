import React, { useState } from 'react';
import { Megaphone, Send } from 'lucide-react';

interface FounderBroadcastTabProps {
  totalUsers: number;
  onFeedback: (fb: { type: 'ok' | 'err'; text: string }) => void;
}

function getStoredToken(): string {
  return (
    localStorage.getItem('zonestream_session_token_v1') ||
    localStorage.getItem('donghive_session_token_v1') ||
    ''
  );
}

export function FounderBroadcastTab({ totalUsers, onFeedback }: FounderBroadcastTabProps) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [link, setLink] = useState('/');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanMessage = message.trim();
    if (!cleanTitle || !cleanMessage) {
      onFeedback({ type: 'err', text: 'Judul dan isi pengumuman wajib diisi.' });
      return;
    }

    const token = getStoredToken();
    if (!token) {
      onFeedback({ type: 'err', text: 'Sesi Founder tidak ditemukan. Silakan login ulang.' });
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/user/founder/broadcast', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: cleanTitle,
          message: cleanMessage,
          link: link.trim() || '/',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) {
        onFeedback({
          type: 'ok',
          text: `Pengumuman terkirim ke ${json.sentCount ?? totalUsers} pengguna.`,
        });
        setTitle('');
        setMessage('');
        setLink('/');
      } else {
        onFeedback({
          type: 'err',
          text: json.error || 'Gagal mengirim pengumuman global.',
        });
      }
    } catch {
      onFeedback({ type: 'err', text: 'Gagal terhubung ke server broadcast.' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="p-3.5 sm:px-5 sm:py-4 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#E84A18]/15 text-[#E84A18] flex items-center justify-center shrink-0">
          <Megaphone className="w-4 h-4" />
        </div>
        <div>
          <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Broadcast Pengumuman Global
          </h4>
          <p className="text-xs text-slate-600 dark:text-gray-400 mt-0.5">
            Kirim notifikasi sekaligus ke semua akun aktif ({totalUsers} pengguna terdaftar) dan pancarkan secara real-time.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3 max-w-2xl">
        <div>
          <label className="block text-[11px] font-bold text-slate-700 dark:text-gray-300 mb-1">
            Judul Pengumuman
          </label>
          <input
            type="text"
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Pembaruan Player & Episode Terbaru!"
            className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0C0E14] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#E84A18]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 dark:text-gray-300 mb-1">
            Isi Pesan
          </label>
          <textarea
            rows={4}
            maxLength={400}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tulis pengumuman singkat dan jelas untuk seluruh penonton ZoneStream..."
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#0C0E14] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#E84A18] resize-none"
          />
          <p className="text-[10px] text-slate-400 text-right mt-0.5">
            {message.length}/400 karakter
          </p>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 dark:text-gray-300 mb-1">
            Tautan Tujuan (Opsional)
          </label>
          <input
            type="text"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="/ atau /catalog?type=donghua"
            className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0C0E14] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#E84A18]"
          />
        </div>

        <button
          type="submit"
          disabled={sending}
          className="min-h-[42px] px-5 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white text-xs font-extrabold inline-flex items-center gap-2 transition-colors disabled:opacity-60"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{sending ? 'Mengirim Pengumuman...' : 'Kirim ke Semua Pengguna'}</span>
        </button>
      </form>
    </div>
  );
}
