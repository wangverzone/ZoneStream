import { useState } from 'react';
import { Bell, Check, Trash2, Zap } from 'lucide-react';
import { NinnaButton, NinnaCard, NinnaModal } from '../ui/ninna';

interface NotificationCenterModalProps {
  open: boolean;
  onClose: () => void;
}

export function NotificationCenterModal({ open, onClose }: NotificationCenterModalProps) {
  const [notifs, setNotifs] = useState([
    {
      id: 'n1',
      title: 'Episode Baru Rilis: Soul Land S2 Ep 128',
      time: '10 menit yang lalu',
      read: false,
      type: 'release',
    },
    {
      id: 'n2',
      title: 'Bonus Koin Harian Dikreditkan (+75 Koin)',
      time: '2 jam yang lalu',
      read: false,
      type: 'coin',
    },
    {
      id: 'n3',
      title: 'Diskon VIP Tahunan 45% Telah Aktif',
      time: 'Kemarin',
      read: true,
      type: 'store',
    },
  ]);

  const markAllRead = () => {
    setNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const clearAll = () => {
    setNotifs([]);
  };

  return (
    <NinnaModal
      open={open}
      onClose={onClose}
      size="md"
      eyebrow={
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-info">
          <Bell className="w-3.5 h-3.5" />
          <span>Pusat Notifikasi &amp; Rilis</span>
        </div>
      }
      title="Notifikasi & Pemberitahuan"
      subtitle="Informasi rilis episode terbaru, bonus koin, dan pembaruan sistem."
    >
      <div className="space-y-3 py-2">
        <div className="flex items-center justify-between text-xs pb-2 border-b border-border">
          <span className="font-bold text-base-content/70">{notifs.filter((n) => !n.read).length} Belum dibaca</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={markAllRead}
              className="text-primary font-bold hover:underline cursor-pointer"
            >
              Tandai Semua Dibaca
            </button>
            <span aria-hidden="true" className="text-base-content/35">·</span>
            <button
              type="button"
              onClick={clearAll}
              className="text-danger font-bold hover:underline cursor-pointer"
            >
              Hapus Semua
            </button>
          </div>
        </div>

        <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
          {notifs.length === 0 ? (
            <div className="rounded-xl bg-base-50 border border-border p-8 text-center space-y-2">
              <Bell className="w-8 h-8 text-base-content/30 mx-auto" />
              <p className="text-xs text-base-content/60">Tidak ada notifikasi baru saat ini.</p>
            </div>
          ) : (
            notifs.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-3 flex items-start justify-between gap-3 transition-colors ${
                  n.read ? 'border-border bg-base-50' : 'border-primary/40 bg-primary/5'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {!n.read && <span className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                    <p className="text-xs font-extrabold text-base-content truncate">{n.title}</p>
                  </div>
                  <p className="text-[10px] text-base-content/60 font-mono">{n.time}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotifs((prev) => prev.filter((item) => item.id !== n.id))}
                  className="text-base-content/40 hover:text-danger p-1 cursor-pointer"
                  title="Hapus"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </NinnaModal>
  );
}
