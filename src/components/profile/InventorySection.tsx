import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Coins,
  Crown,
  Diamond,
  Download,
  Loader2,
  Palette,
  PenLine,
  ShieldOff,
  SmilePlus,
  Sparkles,
  Store,
  Ticket,
  Unlock,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { AvatarDecoration } from '../AvatarDecoration';
import { NinnaBadge, NinnaButton, NinnaCard } from '../ui/ninna';
import {
  GLOWING_NAME_COLORS,
  STORE_COSMETIC_ITEMS,
  getNameColorClass,
  getTitleBadgeClasses,
} from '../../data/storeCatalog';

function getAuthToken(): string {
  return (
    localStorage.getItem('zonestream_session_token_v1') ||
    localStorage.getItem('donghive_session_token_v1') ||
    ''
  );
}

function formatRemaining(iso?: string | null): string {
  if (!iso) return '';
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return '';
  const hours = Math.floor(diff / 3600_000);
  const mins = Math.floor((diff % 3600_000) / 60_000);
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    return `${days} hari ${hours % 24} jam`;
  }
  return `${hours}j ${mins}m`;
}

export function InventorySection() {
  const { user, isPremium, applyUserSnapshot } = useAuth();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!user) return null;

  const ownedFrames = user.ownedFrames || [];
  const ownedTitles = user.ownedTitles || [];
  const ownedColors = user.ownedNameColors || [];
  const ownedStickerPacks = user.ownedStickerPacks || [];
  const unlockedEpCount = user.unlockedEpisodes?.length || 0;
  const coins = Math.max(0, Math.floor(Number(user.coins ?? 0)));
  const adFreeTickets = Math.max(0, Math.floor(Number(user.adFreeTickets ?? 0)));
  const offlineTickets = Math.max(0, Math.floor(Number(user.offlineTickets ?? 0)));
  const vipEpisodeTickets = Math.max(0, Math.floor(Number(user.vipEpisodeTickets ?? 0)));
  const renameTickets = Math.max(0, Math.floor(Number(user.renameTickets ?? 0)));
  const hasZoneChatStickers = ownedStickerPacks.includes('zonechat-vip-pack');
  const adFreeActiveLeft = formatRemaining(user.adFreePassUntil);
  const offlineActiveLeft = formatRemaining(user.offlinePassUntil);
  const vipRemaining = formatRemaining(user.premiumExpiryDate);

  const equipItem = async (kind: 'frame' | 'title' | 'name-color', value: string, label: string) => {
    const key = `${kind}:${value}`;
    setBusyKey(key);
    setFeedback(null);
    try {
      const res = await fetch('/api/store/equip', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: JSON.stringify({ kind, value }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setFeedback({ type: 'error', text: json?.error || 'Gagal memperbarui item terpasang.' });
      } else {
        if (json?.user) applyUserSnapshot(json.user);
        setFeedback({
          type: 'success',
          text: value ? `${label} berhasil dipasang!` : `${label} berhasil dilepas.`,
        });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Gagal terhubung ke server.' });
    } finally {
      setBusyKey(null);
    }
  };

  const activateTicket = async (ticketType: 'adfree' | 'offline') => {
    setBusyKey(`ticket:${ticketType}`);
    setFeedback(null);
    try {
      const res = await fetch('/api/store/use-ticket', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: JSON.stringify({ ticketType }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setFeedback({ type: 'error', text: json?.error || 'Gagal mengaktifkan tiket.' });
      } else {
        if (json?.user) applyUserSnapshot(json.user);
        setFeedback({ type: 'success', text: json?.message || 'Tiket berhasil diaktifkan selama 24 Jam!' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Gagal terhubung ke server.' });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Summary Card */}
      <NinnaCard variant="elevated">
        <NinnaCard.Body className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-extrabold text-base-content">Inventaris Saya</h2>
            <p className="text-xs text-base-content/60">
              Pasang atau lepas Bingkai Avatar, Title, Warna Nama &amp; aktifkan Tiket 24 Jam.
            </p>
          </div>
          <Link to="/store">
            <NinnaButton variant="solid" color="primary" size="sm">
              <Store className="w-4 h-4" />
              <span>Buka Toko</span>
            </NinnaButton>
          </Link>
        </NinnaCard.Body>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-4 pb-4 sm:px-5 sm:pb-5">
          <div className="rounded-xl bg-base-50 border border-border p-3">
            <span className="text-[11px] text-base-content/60 inline-flex items-center gap-1">
              <Crown className="w-3.5 h-3.5 text-warning" /> Status VIP
            </span>
            <p className="text-sm font-extrabold text-base-content mt-1">
              {isPremium ? (user.role === 'founder' ? 'Permanen' : vipRemaining || 'Aktif') : 'Non-VIP'}
            </p>
          </div>
          <div className="rounded-xl bg-base-50 border border-border p-3">
            <span className="text-[11px] text-base-content/60 inline-flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-warning" /> Saldo Koin
            </span>
            <p className="text-sm font-extrabold font-mono-tabular text-warning mt-1">
              {coins.toLocaleString('id-ID')}
            </p>
          </div>
          <div className="rounded-xl bg-base-50 border border-border p-3">
            <span className="text-[11px] text-base-content/60 inline-flex items-center gap-1">
              <Unlock className="w-3.5 h-3.5 text-info" /> Episode Terbuka
            </span>
            <p className="text-sm font-extrabold font-mono-tabular text-base-content mt-1">
              {unlockedEpCount} Ep
            </p>
          </div>
          <div className="rounded-xl bg-base-50 border border-border p-3">
            <span className="text-[11px] text-base-content/60 inline-flex items-center gap-1">
              <Ticket className="w-3.5 h-3.5 text-success" /> Tiket Tersedia
            </span>
            <p className="text-sm font-extrabold font-mono-tabular text-base-content mt-1">
              {adFreeTickets + offlineTickets + vipEpisodeTickets + renameTickets}
            </p>
          </div>
        </div>
      </NinnaCard>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 border ${
            feedback.type === 'success'
              ? 'bg-success/15 border-success/35 text-success'
              : 'bg-danger/15 border-danger/35 text-danger'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Bingkai Avatar */}
      <NinnaCard variant="outline">
        <NinnaCard.Header className="flex flex-row items-center justify-between gap-2 pb-2">
          <div>
            <NinnaCard.Title className="text-sm">Bingkai Avatar</NinnaCard.Title>
            <NinnaCard.Description>
              Efek bingkai animasi eksklusif dari Toko ZonaStream
            </NinnaCard.Description>
          </div>
          <NinnaBadge variant="soft" color="primary" size="xs">
            {ownedFrames.length} Dimiliki
          </NinnaBadge>
        </NinnaCard.Header>
        <NinnaCard.Body>
          {ownedFrames.length === 0 ? (
            <div className="rounded-xl bg-base-50 border border-border p-4 text-center space-y-2">
              <p className="text-xs text-base-content/65">
                Kamu belum memiliki Bingkai Avatar dari Toko.
              </p>
              <Link to="/store?tab=cosmetic">
                <NinnaButton variant="soft" color="primary" size="sm">
                  Lihat Bingkai di Toko
                </NinnaButton>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ownedFrames.map((frameId) => {
                const meta = STORE_COSMETIC_ITEMS.find((i) => i.frameId === frameId);
                const equipped = user.activeBorder === frameId;
                const busy = busyKey === `frame:${frameId}` || busyKey === 'frame:classic';
                return (
                  <div
                    key={frameId}
                    className={`rounded-xl border p-3 flex flex-col items-center gap-2.5 text-center ${
                      equipped ? 'border-primary bg-primary/5' : 'border-border bg-base-50'
                    }`}
                  >
                    <AvatarDecoration
                      src={user.photoUrl}
                      alt={user.name}
                      decorationId={frameId}
                      size="md"
                    />
                    <p className="text-xs font-extrabold text-base-content">
                      {meta?.title || frameId}
                    </p>
                    <NinnaButton
                      variant={equipped ? 'outline' : 'solid'}
                      color={equipped ? 'neutral' : 'primary'}
                      size="xs"
                      fullWidth
                      disabled={busy}
                      onClick={() =>
                        void equipItem(
                          'frame',
                          equipped ? 'classic' : frameId,
                          meta?.title || frameId
                        )
                      }
                    >
                      {busy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : equipped ? null : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>{equipped ? 'Lepas' : 'Pasang'}</span>
                    </NinnaButton>
                  </div>
                );
              })}
            </div>
          )}
        </NinnaCard.Body>
      </NinnaCard>

      {/* Title & Warna Nama */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <NinnaCard variant="outline">
          <NinnaCard.Header className="flex flex-row items-center justify-between gap-2 pb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-warning shrink-0" />
              <NinnaCard.Title className="text-sm">Title Khusus</NinnaCard.Title>
            </div>
            <NinnaBadge variant="soft" color="warning" size="xs">
              {ownedTitles.length} Dimiliki
            </NinnaBadge>
          </NinnaCard.Header>
          <NinnaCard.Body className="space-y-2">
            {ownedTitles.length === 0 ? (
              <p className="text-xs text-base-content/60 py-2">
                Belum ada Title khusus. Dapatkan "Sultan ZonaStream" atau "Top Supporter" di Toko.
              </p>
            ) : (
              ownedTitles.map((title) => {
                const equipped = user.activeTitle === title;
                return (
                  <div
                    key={title}
                    className="rounded-xl border border-border bg-base-50 p-2.5 flex items-center justify-between gap-2"
                  >
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-extrabold ${getTitleBadgeClasses(
                        title
                      )}`}
                    >
                      {title.toLowerCase().includes('supporter') && (
                        <Diamond className="w-3 h-3 text-cyan-300" />
                      )}
                      {title}
                    </span>
                    <NinnaButton
                      variant={equipped ? 'outline' : 'solid'}
                      color={equipped ? 'neutral' : 'warning'}
                      size="xs"
                      disabled={busyKey !== null}
                      onClick={() => void equipItem('title', equipped ? '' : title, title)}
                    >
                      <span>{equipped ? 'Lepas' : 'Pasang'}</span>
                    </NinnaButton>
                  </div>
                );
              })
            )}
          </NinnaCard.Body>
        </NinnaCard>

        <NinnaCard variant="outline">
          <NinnaCard.Header className="flex flex-row items-center justify-between gap-2 pb-2">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-info shrink-0" />
              <NinnaCard.Title className="text-sm">Warna Nama Bercahaya</NinnaCard.Title>
            </div>
            <NinnaBadge variant="soft" color="info" size="xs">
              {ownedColors.length} Dimiliki
            </NinnaBadge>
          </NinnaCard.Header>
          <NinnaCard.Body className="space-y-2">
            {ownedColors.length === 0 ? (
              <p className="text-xs text-base-content/60 py-2">
                Belum ada warna nama khusus. Beli paket Title atau warna nama di Toko.
              </p>
            ) : (
              ownedColors.map((colorId) => {
                const equipped = user.activeNameColor === colorId;
                const meta = GLOWING_NAME_COLORS[colorId];
                return (
                  <div
                    key={colorId}
                    className="rounded-xl border border-border bg-base-50 p-2.5 flex items-center justify-between gap-2"
                  >
                    <span className={`text-sm font-black ${getNameColorClass(colorId)}`}>
                      {meta?.label || colorId}
                    </span>
                    <NinnaButton
                      variant={equipped ? 'outline' : 'solid'}
                      color={equipped ? 'neutral' : 'info'}
                      size="xs"
                      disabled={busyKey !== null}
                      onClick={() =>
                        void equipItem('name-color', equipped ? '' : colorId, meta?.label || colorId)
                      }
                    >
                      <span>{equipped ? 'Lepas' : 'Pasang'}</span>
                    </NinnaButton>
                  </div>
                );
              })
            )}
          </NinnaCard.Body>
        </NinnaCard>
      </div>

      {/* Tiket & Efek Fungsional */}
      <NinnaCard variant="outline">
        <NinnaCard.Header className="pb-2">
          <NinnaCard.Title className="text-sm">Tiket &amp; Efek Fungsional</NinnaCard.Title>
          <NinnaCard.Description>
            Aktifkan tiket 24 jam, buka episode VIP, ganti username, dan lihat paket stiker ZoneChat milikmu.
          </NinnaCard.Description>
        </NinnaCard.Header>
        <NinnaCard.Body className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-border bg-base-50 p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-success/15 text-success flex items-center justify-center shrink-0">
                <ShieldOff className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-base-content truncate">
                  Bebas Iklan 24 Jam
                </p>
                <p className="text-[11px] text-base-content/60">
                  {adFreeActiveLeft
                    ? `Aktif: ${adFreeActiveLeft}`
                    : `Stok: ${adFreeTickets} tiket`}
                </p>
              </div>
            </div>
            <NinnaButton
              variant="solid"
              color="success"
              size="xs"
              disabled={adFreeTickets <= 0 || busyKey !== null}
              onClick={() => void activateTicket('adfree')}
            >
              <span>Pakai</span>
            </NinnaButton>
          </div>

          <div className="rounded-xl border border-border bg-base-50 p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-secondary/15 text-secondary flex items-center justify-center shrink-0">
                <Download className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-base-content truncate">
                  Download Offline 24 Jam
                </p>
                <p className="text-[11px] text-base-content/60">
                  {offlineActiveLeft
                    ? `Aktif: ${offlineActiveLeft}`
                    : `Stok: ${offlineTickets} tiket`}
                </p>
              </div>
            </div>
            <NinnaButton
              variant="solid"
              color="secondary"
              size="xs"
              disabled={offlineTickets <= 0 || busyKey !== null}
              onClick={() => void activateTicket('offline')}
            >
              <span>Pakai</span>
            </NinnaButton>
          </div>

          <div className="rounded-xl border border-border bg-base-50 p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-warning/15 text-warning flex items-center justify-center shrink-0">
                <Unlock className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-base-content truncate">
                  Tiket Buka 1 Episode VIP
                </p>
                <p className="text-[11px] text-base-content/60">
                  Stok: {vipEpisodeTickets} tiket
                </p>
              </div>
            </div>
            <Link to="/catalog">
              <NinnaButton variant="soft" color="warning" size="xs">
                <span>Pilih Ep</span>
              </NinnaButton>
            </Link>
          </div>

          <div className="rounded-xl border border-border bg-base-50 p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-info/15 text-info flex items-center justify-center shrink-0">
                <PenLine className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-base-content truncate">
                  Tiket Ganti Nama
                </p>
                <p className="text-[11px] text-base-content/60">
                  Stok: {renameTickets} tiket
                </p>
              </div>
            </div>
            <Link to="/settings">
              <NinnaButton variant="soft" color="info" size="xs">
                <span>Ganti</span>
              </NinnaButton>
            </Link>
          </div>

          <div className="sm:col-span-2 rounded-xl border border-border bg-base-50 p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                <SmilePlus className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-base-content truncate">
                  Kartu Stiker Eksklusif ZoneChat
                </p>
                <p className="text-[11px] text-base-content/60">
                  {hasZoneChatStickers
                    ? 'Aktif permanen — siap dipakai di ruang obrolan'
                    : 'Belum dimiliki — tersedia di Toko Kosmetik'}
                </p>
              </div>
            </div>
            {hasZoneChatStickers ? (
              <Link to="/chat">
                <NinnaButton variant="solid" color="primary" size="xs">
                  <span>Buka Chat</span>
                </NinnaButton>
              </Link>
            ) : (
              <Link to="/store?tab=cosmetic">
                <NinnaButton variant="outline" color="primary" size="xs">
                  <span>Lihat Toko</span>
                </NinnaButton>
              </Link>
            )}
          </div>
        </NinnaCard.Body>
      </NinnaCard>
    </div>
  );
}
