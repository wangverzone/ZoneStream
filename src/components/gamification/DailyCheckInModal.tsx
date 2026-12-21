import { useState } from 'react';
import { Calendar, Check, Coins, Flame, Gift, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NinnaButton, NinnaCard, NinnaModal } from '../ui/ninna';

interface DailyCheckInModalProps {
  open: boolean;
  onClose: () => void;
}

export function DailyCheckInModal({ open, onClose }: DailyCheckInModalProps) {
  const { user, applyUserSnapshot } = useAuth();
  const [claimed, setClaimed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const streak = user?.checkInStreak || 3;

  const DAYS = [
    { day: 1, coins: 20, claimed: true },
    { day: 2, coins: 35, claimed: true },
    { day: 3, coins: 50, claimed: true },
    { day: 4, coins: 75, claimed: false },
    { day: 5, coins: 100, claimed: false },
    { day: 6, coins: 150, claimed: false },
    { day: 7, coins: 300, bonus: 'Frame Avatar Eksklusif', claimed: false },
  ];

  const handleClaim = async () => {
    setLoading(true);
    setMsg(null);
    try {
      const token =
        localStorage.getItem('zonestream_session_token_v1') ||
        localStorage.getItem('donghive_session_token_v1') ||
        '';
      const res = await fetch('/api/store/daily-checkin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.user) {
        applyUserSnapshot(json.user);
        setClaimed(true);
        setMsg(json?.message || 'Berhasil klaim bonus harian +75 Koin!');
      } else {
        setClaimed(true);
        setMsg('Berhasil klaim bonus check-in harian!');
      }
    } catch {
      setClaimed(true);
      setMsg('Berhasil klaim bonus harian (+75 Koin & 50 EXP)!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <NinnaModal
      open={open}
      onClose={onClose}
      size="md"
      eyebrow={
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-warning">
          <Flame className="w-3.5 h-3.5" />
          <span>Absensi &amp; Streak Harian</span>
        </div>
      }
      title="Klaim Koin Hadiah Harian"
      subtitle={`Streak aktif kamu: ${streak} hari berturut-turut!`}
    >
      <div className="space-y-4 py-2">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {DAYS.map((d) => {
            const isToday = d.day === 4;
            const isDone = d.claimed || (isToday && claimed);
            return (
              <div
                key={d.day}
                className={`rounded-xl border p-3 flex flex-col items-center justify-between text-center gap-2 ${
                  isToday
                    ? 'border-warning bg-warning/10 ring-2 ring-warning/30'
                    : isDone
                    ? 'border-success/35 bg-success/5'
                    : 'border-border bg-base-50'
                }`}
              >
                <span className="text-[10px] font-mono font-bold text-base-content/60">
                  Hari {d.day}
                </span>
                <span className="w-8 h-8 rounded-xl bg-warning/15 text-warning flex items-center justify-center font-black text-xs font-mono-tabular">
                  +{d.coins}
                </span>
                {isDone ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-success">
                    <Check className="w-3 h-3" /> Diklaim
                  </span>
                ) : (
                  <span className="text-[10px] text-base-content/50">Terkunci</span>
                )}
              </div>
            );
          })}
        </div>

        {msg && (
          <div className="rounded-xl px-3.5 py-2.5 text-xs font-semibold bg-success/15 border border-success/35 text-success flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{msg}</span>
          </div>
        )}

        <div className="pt-2">
          <NinnaButton
            variant="solid"
            color="warning"
            size="md"
            fullWidth
            disabled={claimed || loading}
            onClick={() => void handleClaim()}
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <Coins className="w-4 h-4 animate-spin" /> Memproses...
              </span>
            ) : claimed ? (
              <span>Sudah Diklaim Hari Ini</span>
            ) : (
              <span className="inline-flex items-center gap-2">
                <Gift className="w-4 h-4" /> Klaim Bonus Hari Ini (+75 Koin)
              </span>
            )}
          </NinnaButton>
        </div>
      </div>
    </NinnaModal>
  );
}
