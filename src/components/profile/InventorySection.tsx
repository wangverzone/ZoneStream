import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Coins,
  Crown,
  Diamond,
  Download,
  Gem,
  Gift,
  Loader2,
  Palette,
  PenLine,
  Shield,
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
import { NameplateBar, ProfileEffectOverlay } from '../ProfileEffectOverlay';
import { NinnaBadge, NinnaButton, NinnaCard } from '../ui/ninna';
import {
  GLOWING_NAME_COLORS,
  STORE_COSMETIC_ITEMS,
  getCollectibleDecorationById,
  getNameColorClass,
  getNameplateById,
  getProfileEffectById,
  getTitleBadgeClasses,
} from '../../data/storeCatalog';
import { StoreItemIcon } from '../store/StoreItemIcons';
import { getDiscordBadgeByLabel } from '../../data/discordBadgesData';
import { getStarRailItemById } from '../../data/starRailItems';
import { getGameFunctionalItemById } from '../../data/gameIconsData';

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
  const [renameOpen, setRenameOpen] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newUsername, setNewUsername] = useState('');

  if (!user) return null;

  const ownedFrames = user.ownedFrames || [];
  const ownedProfileEffects = user.ownedProfileEffects || [];
  const ownedNameplates = user.ownedNameplates || [];
  const ownedTitles = user.ownedTitles || [];
  const ownedColors = user.ownedNameColors || [];
  const ownedStickerPacks = user.ownedStickerPacks || [];
  const ownedBadges = user.ownedBadges || [];
  const ownedCollectibles = user.ownedCollectibles || [];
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

  const equipItem = async (
    kind: 'frame' | 'profile-effect' | 'nameplate' | 'title' | 'name-color' | 'badge',
    value: string,
    label: string
  ) => {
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

  const handleUseRenameTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey('ticket:rename');
    setFeedback(null);
    try {
      const res = await fetch('/api/store/use-rename-ticket', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: JSON.stringify({
          name: newDisplayName.trim(),
          username: newUsername.trim(),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setFeedback({ type: 'error', text: json?.error || 'Gagal mengganti nama.' });
      } else {
        if (json?.user) applyUserSnapshot(json.user);
        setRenameOpen(false);
        setFeedback({
          type: 'success',
          text: json?.message || 'Nama & username berhasil diperbarui!',
        });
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
              Pasang atau lepas Bingkai Avatar, Efek Profil, Nameplate, Title, Warna Nama &amp; aktifkan Tiket 24 Jam.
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
                const collectibleMeta = getCollectibleDecorationById(frameId);
                const displayLabel = meta?.title || collectibleMeta?.itemName || frameId;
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
                    <p className="text-xs font-extrabold text-base-content truncate max-w-full">
                      {displayLabel}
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
                          displayLabel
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

      {/* Efek Profil & Nameplate */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <NinnaCard variant="outline">
          <NinnaCard.Header className="flex flex-row items-center justify-between gap-2 pb-2">
            <div>
              <NinnaCard.Title className="text-sm">Efek Profil</NinnaCard.Title>
              <NinnaCard.Description>
                Lapisan animasi mewah di atas header profil
              </NinnaCard.Description>
            </div>
            <NinnaBadge variant="soft" color="accent" size="xs">
              {ownedProfileEffects.length} Dimiliki
            </NinnaBadge>
          </NinnaCard.Header>
          <NinnaCard.Body>
            {ownedProfileEffects.length === 0 ? (
              <div className="rounded-xl bg-base-50 border border-border p-4 text-center space-y-2">
                <p className="text-xs text-base-content/65">
                  Belum ada Efek Profil dimiliki.
                </p>
                <Link to="/store?tab=cosmetic">
                  <NinnaButton variant="soft" color="primary" size="xs">
                    Jelajahi Efek Profil
                  </NinnaButton>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ownedProfileEffects.map((effectId) => {
                  const spec = getProfileEffectById(effectId);
                  const displayLabel = spec?.itemName || effectId;
                  const equipped = user.activeProfileEffect === effectId;
                  const busy = busyKey !== null;
                  return (
                    <div
                      key={effectId}
                      className={`rounded-xl border p-2.5 space-y-2 ${
                        equipped ? 'border-primary bg-primary/5' : 'border-border bg-base-50'
                      }`}
                    >
                      <div className="relative h-16 rounded-lg overflow-hidden bg-[#0B0D14] border border-white/10">
                        <ProfileEffectOverlay effectId={effectId} mode="preview" />
                      </div>
                      <p className="text-xs font-extrabold text-base-content truncate">
                        {displayLabel}
                      </p>
                      <NinnaButton
                        variant={equipped ? 'outline' : 'solid'}
                        color={equipped ? 'neutral' : 'primary'}
                        size="xs"
                        fullWidth
                        disabled={busy}
                        onClick={() =>
                          void equipItem(
                            'profile-effect',
                            equipped ? '' : effectId,
                            displayLabel
                          )
                        }
                      >
                        <span>{equipped ? 'Lepas' : 'Pasang'}</span>
                      </NinnaButton>
                    </div>
                  );
                })}
              </div>
            )}
          </NinnaCard.Body>
        </NinnaCard>

        <NinnaCard variant="outline">
          <NinnaCard.Header className="flex flex-row items-center justify-between gap-2 pb-2">
            <div>
              <NinnaCard.Title className="text-sm">Nameplate Tematik</NinnaCard.Title>
              <NinnaCard.Description>
                Bingkai latar belakang nama di Profil &amp; ZoneChat
              </NinnaCard.Description>
            </div>
            <NinnaBadge variant="soft" color="info" size="xs">
              {ownedNameplates.length} Dimiliki
            </NinnaBadge>
          </NinnaCard.Header>
          <NinnaCard.Body className="space-y-2">
            {ownedNameplates.length === 0 ? (
              <div className="rounded-xl bg-base-50 border border-border p-4 text-center space-y-2">
                <p className="text-xs text-base-content/65">
                  Belum ada Nameplate dimiliki.
                </p>
                <Link to="/store?tab=cosmetic">
                  <NinnaButton variant="soft" color="primary" size="xs">
                    Lihat Nameplate di Toko
                  </NinnaButton>
                </Link>
              </div>
            ) : (
              ownedNameplates.map((npId) => {
                const np = getNameplateById(npId);
                const displayLabel = np?.itemName || npId;
                const equipped = user.activeNameplate === npId;
                return (
                  <div
                    key={npId}
                    className="rounded-xl border border-border bg-base-50 p-2.5 flex items-center justify-between gap-2"
                  >
                    <NameplateBar nameplateId={npId} compact>
                      <span className="text-xs font-extrabold truncate max-w-[170px]">
                        {displayLabel}
                      </span>
                    </NameplateBar>
                    <NinnaButton
                      variant={equipped ? 'outline' : 'solid'}
                      color={equipped ? 'neutral' : 'info'}
                      size="xs"
                      disabled={busyKey !== null}
                      onClick={() =>
                        void equipItem('nameplate', equipped ? '' : npId, displayLabel)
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

      {/* Lencana Profil (Discord Badges) */}
      <NinnaCard variant="outline">
        <NinnaCard.Header className="flex flex-row items-center justify-between gap-2 pb-2">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-indigo-400 shrink-0" />
            <div>
              <NinnaCard.Title className="text-sm">Lencana Profil (Badges)</NinnaCard.Title>
              <NinnaCard.Description>
                Lencana eksklusif yang tampil di sebelah namamu pada Profil &amp; ZoneChat
              </NinnaCard.Description>
            </div>
          </div>
          <NinnaBadge variant="soft" color="primary" size="xs">
            {ownedBadges.length} Dimiliki
          </NinnaBadge>
        </NinnaCard.Header>
        <NinnaCard.Body>
          {ownedBadges.length === 0 ? (
            <div className="rounded-xl bg-base-50 border border-border p-4 text-center space-y-2">
              <p className="text-xs text-base-content/65">
                Kamu belum memiliki Lencana Profil eksklusif.
              </p>
              <Link to="/store?tab=badges">
                <NinnaButton variant="soft" color="primary" size="sm">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Dapatkan Lencana di Toko</span>
                </NinnaButton>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {ownedBadges.map((badgeLabel) => {
                const badgeSpec = getDiscordBadgeByLabel(badgeLabel);
                const displayTitle = badgeSpec?.name || badgeLabel;
                const iconId = badgeSpec?.id || 'badge-discord-activedev';
                const equipped = user.activeBadge === badgeLabel;
                const busy = busyKey === `badge:${badgeLabel}`;

                return (
                  <div
                    key={badgeLabel}
                    className={`rounded-xl border p-3 flex items-center justify-between gap-2.5 ${
                      equipped ? 'border-indigo-500/50 bg-indigo-500/10' : 'border-border bg-base-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-1.5 rounded-lg bg-black/40 border border-white/10 shrink-0">
                        <StoreItemIcon type="badge" id={iconId} name={displayTitle} size="md" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-base-content truncate">
                          {displayTitle}
                        </p>
                        <p className="text-[10px] text-base-content/60 truncate">
                          {equipped ? 'Sedang Dipakai' : 'Siap Dipasang'}
                        </p>
                      </div>
                    </div>
                    <NinnaButton
                      variant={equipped ? 'outline' : 'solid'}
                      color={equipped ? 'neutral' : 'primary'}
                      size="xs"
                      disabled={busy}
                      onClick={() =>
                        void equipItem(
                          'badge',
                          equipped ? '' : badgeLabel,
                          displayTitle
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

      {/* Koleksi Anime & Gacha (Star Rail) */}
      <NinnaCard variant="outline">
        <NinnaCard.Header className="flex flex-row items-center justify-between gap-2 pb-2">
          <div className="flex items-center gap-2">
            <Gem className="w-4 h-4 text-cyan-400 shrink-0" />
            <div>
              <NinnaCard.Title className="text-sm">Koleksi Anime &amp; Gacha</NinnaCard.Title>
              <NinnaCard.Description>
                Tiket spesial, kristal gacha, dan relik anime yang tersimpan di akunmu
              </NinnaCard.Description>
            </div>
          </div>
          <NinnaBadge variant="soft" color="info" size="xs">
            {ownedCollectibles.length} Item
          </NinnaBadge>
        </NinnaCard.Header>
        <NinnaCard.Body>
          {ownedCollectibles.length === 0 ? (
            <div className="rounded-xl bg-base-50 border border-border p-4 text-center space-y-2">
              <p className="text-xs text-base-content/65">
                Belum ada item koleksi &amp; tiket gacha di inventarismu.
              </p>
              <Link to="/store?tab=collectibles">
                <NinnaButton variant="soft" color="info" size="sm">
                  <Gem className="w-3.5 h-3.5" />
                  <span>Jelajahi Koleksi di Toko</span>
                </NinnaButton>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {ownedCollectibles.map((itemId) => {
                const srItem = getStarRailItemById(itemId);
                const gameIconItem = getGameFunctionalItemById(itemId);
                const cosmeticMeta = STORE_COSMETIC_ITEMS.find((c) => c.id === itemId);
                const itemName = srItem?.name || gameIconItem?.title || cosmeticMeta?.title || itemId;
                const itemDesc = srItem?.description || gameIconItem?.description || cosmeticMeta?.description || '';

                return (
                  <div
                    key={itemId}
                    className="rounded-xl border border-border bg-base-50 p-3 flex items-center justify-between gap-3 group hover:border-cyan-500/40 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-2 rounded-xl bg-black/40 border border-white/10 shrink-0">
                        <StoreItemIcon
                          type={srItem ? 'collectible' : 'utility'}
                          id={itemId}
                          name={itemName}
                          size="md"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-base-content truncate">
                          {itemName}
                        </p>
                        <p className="text-[10px] text-base-content/60 truncate">
                          {itemDesc || 'Item Koleksi'}
                        </p>
                      </div>
                    </div>
                    <NinnaBadge variant="soft" color="info" size="xs">
                      Tersimpan
                    </NinnaBadge>
                  </div>
                );
              })}
            </div>
          )}
        </NinnaCard.Body>
      </NinnaCard>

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
                  {vipEpisodeTickets > 0
                    ? `Stok: ${vipEpisodeTickets} tiket · Pakai langsung di pemutar episode`
                    : 'Stok: 0 tiket'}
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
            <NinnaButton
              variant="solid"
              color="info"
              size="xs"
              disabled={(renameTickets <= 0 && user.role !== 'founder') || busyKey !== null}
              onClick={() => {
                setNewDisplayName(user.name || '');
                setNewUsername(user.username || '');
                setRenameOpen((prev) => !prev);
              }}
            >
              <span>{renameOpen ? 'Tutup' : 'Pakai'}</span>
            </NinnaButton>
          </div>

          {renameOpen && (
            <form
              onSubmit={(e) => void handleUseRenameTicket(e)}
              className="sm:col-span-2 rounded-xl border border-info/35 bg-info/10 p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-base-content">
                  Gunakan 1 Tiket Ganti Nama &amp; Username
                </p>
                <span className="text-[11px] text-base-content/60">
                  Stok tersisa: {renameTickets}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-base-content/75">
                    Nama Tampilan Baru
                  </span>
                  <input
                    type="text"
                    value={newDisplayName}
                    onChange={(e) => setNewDisplayName(e.target.value)}
                    maxLength={40}
                    placeholder="Nama tampilan"
                    className="w-full h-9 px-3 rounded-lg bg-base-100 border border-border text-xs text-base-content focus:outline-none focus:border-info"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-semibold text-base-content/75">
                    Username Baru
                  </span>
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    maxLength={24}
                    placeholder="username_unik"
                    className="w-full h-9 px-3 rounded-lg bg-base-100 border border-border text-xs text-base-content focus:outline-none focus:border-info"
                  />
                </label>
              </div>
              <div className="flex items-center justify-end gap-2">
                <NinnaButton
                  type="button"
                  variant="ghost"
                  color="neutral"
                  size="xs"
                  onClick={() => setRenameOpen(false)}
                >
                  <span>Batal</span>
                </NinnaButton>
                <NinnaButton
                  type="submit"
                  variant="solid"
                  color="info"
                  size="xs"
                  disabled={busyKey !== null}
                >
                  {busyKey === 'ticket:rename' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Simpan Perubahan</span>
                </NinnaButton>
              </div>
            </form>
          )}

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
