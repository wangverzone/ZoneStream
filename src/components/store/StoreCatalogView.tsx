import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Coins,
  CreditCard,
  Crown,
  Download,
  Loader2,
  ShieldOff,
  Sparkles,
  Ticket,
  Tv,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AvatarDecoration } from '../AvatarDecoration';
import {
  NinnaBadge,
  NinnaButton,
  NinnaCard,
  NinnaTabs,
} from '../ui/ninna';
import {
  STORE_COIN_PACKAGES,
  STORE_COSMETIC_ITEMS,
  STORE_VIP_PACKAGES,
  getNameColorClass,
  getTitleBadgeClasses,
  type CosmeticStoreItem,
  type StoreCategory,
} from '../../data/storeCatalog';
import { formatIdr } from '../../data/dokuPackages';

export interface DokuPurchaseTarget {
  packageId: string;
  itemName: string;
  priceIdr: number;
}

interface StoreCatalogViewProps {
  defaultTab?: StoreCategory;
  compact?: boolean;
  onSelectRupiahItem: (target: DokuPurchaseTarget) => void;
  onRequireLogin?: () => void;
}

function getAuthToken(): string {
  return (
    localStorage.getItem('zonestream_session_token_v1') ||
    localStorage.getItem('donghive_session_token_v1') ||
    ''
  );
}

export function StoreCatalogView({
  defaultTab = 'vip',
  compact = false,
  onSelectRupiahItem,
  onRequireLogin,
}: StoreCatalogViewProps) {
  const { user, applyUserSnapshot } = useAuth();
  const [activeTab, setActiveTab] = useState<string>(defaultTab);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const userCoins = Math.max(0, Math.floor(Number(user?.coins ?? 0)));
  const ownedFrames = new Set(user?.ownedFrames || []);
  const ownedTitles = new Set(user?.ownedTitles || []);
  const ownedColors = new Set(user?.ownedNameColors || []);

  const isCosmeticOwned = (item: CosmeticStoreItem): boolean => {
    if (item.consumable) return false;
    if (item.kind === 'frame' && item.frameId) return ownedFrames.has(item.frameId);
    if (item.kind === 'title' && item.titleLabel) return ownedTitles.has(item.titleLabel);
    if (item.kind === 'name-color' && item.nameColorId) return ownedColors.has(item.nameColorId);
    return false;
  };

  const isCosmeticEquipped = (item: CosmeticStoreItem): boolean => {
    if (item.kind === 'frame' && item.frameId) return user?.activeBorder === item.frameId;
    if (item.kind === 'title' && item.titleLabel) return user?.activeTitle === item.titleLabel;
    if (item.kind === 'name-color' && item.nameColorId) {
      return user?.activeNameColor === item.nameColorId;
    }
    return false;
  };

  const handleBuyWithCoins = async (item: CosmeticStoreItem) => {
    if (!user) {
      onRequireLogin?.();
      setFeedback({ type: 'error', text: 'Silakan masuk terlebih dahulu untuk membeli item.' });
      return;
    }
    if (userCoins < item.coinPrice) {
      setFeedback({
        type: 'error',
        text: `Saldo Koin kurang. Butuh ${item.coinPrice.toLocaleString('id-ID')} Koin (saldo kamu ${userCoins.toLocaleString('id-ID')} Koin).`,
      });
      return;
    }
    setBusyItemId(item.id);
    setFeedback(null);
    try {
      const res = await fetch('/api/store/buy-with-coins', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: JSON.stringify({ itemId: item.id }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setFeedback({ type: 'error', text: json?.error || 'Pembelian dengan koin gagal.' });
      } else {
        if (json?.user) applyUserSnapshot(json.user);
        setFeedback({
          type: 'success',
          text: json?.message || `${item.itemName} berhasil dibeli & masuk ke Inventaris!`,
        });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Koneksi ke server terputus. Coba lagi.' });
    } finally {
      setBusyItemId(null);
    }
  };

  const handleEquip = async (item: CosmeticStoreItem) => {
    if (!user) return;
    setBusyItemId(item.id);
    setFeedback(null);
    try {
      const kind =
        item.kind === 'frame' ? 'frame' : item.kind === 'title' ? 'title' : 'name-color';
      const value =
        item.kind === 'frame'
          ? item.frameId || ''
          : item.kind === 'title'
          ? item.titleLabel || ''
          : item.nameColorId || '';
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
        setFeedback({ type: 'error', text: json?.error || 'Gagal memasang item.' });
      } else {
        if (json?.user) applyUserSnapshot(json.user);
        setFeedback({ type: 'success', text: `${item.title} berhasil dipasang ke profilmu!` });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Gagal terhubung ke server.' });
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Ninna UI Tabs Navigation */}
      <NinnaTabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setFeedback(null); }} variant="enclosed">
        <NinnaTabs.List className="grid grid-cols-3 w-full">
          <NinnaTabs.Trigger value="vip" className="px-2 sm:px-4">
            <Crown className="w-4 h-4 text-warning shrink-0" />
            <span>VIP Premium</span>
          </NinnaTabs.Trigger>
          <NinnaTabs.Trigger value="coins" className="px-2 sm:px-4">
            <Coins className="w-4 h-4 text-info shrink-0" />
            <span>Top Up Koin</span>
          </NinnaTabs.Trigger>
          <NinnaTabs.Trigger value="cosmetic" className="px-2 sm:px-4">
            <Sparkles className="w-4 h-4 text-primary shrink-0" />
            <span>Kosmetik &amp; Item</span>
          </NinnaTabs.Trigger>
        </NinnaTabs.List>
      </NinnaTabs>

      {/* Inline Feedback Banner */}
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

      {/* =================================================================
       * KATEGORI 1: LANGGANAN PREMIUM (VIP)
       * ================================================================= */}
      {activeTab === 'vip' && (
        <div className="space-y-4">
          {!compact && (
            <NinnaCard variant="filled" className="p-3.5 sm:p-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-warning/15 text-warning flex items-center justify-center shrink-0">
                    <ShieldOff className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="font-bold text-base-content">Bebas Iklan (No Ads)</p>
                    <p className="text-[11px] text-base-content/60">Nonton instan tanpa jeda iklan</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-info/15 text-info flex items-center justify-center shrink-0">
                    <Tv className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="font-bold text-base-content">Early Access &amp; 4K</p>
                    <p className="text-[11px] text-base-content/60">Episode terbaru &amp; kualitas Full HD / 4K</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                    <Crown className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="font-bold text-base-content">Badge Mahkota VIP</p>
                    <p className="text-[11px] text-base-content/60">Tampil di Profil &amp; kolom komentar</p>
                  </div>
                </div>
              </div>
            </NinnaCard>
          )}

          <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-4'} gap-3`}>
            {STORE_VIP_PACKAGES.map((pkg) => (
              <NinnaCard
                key={pkg.id}
                variant={pkg.highlighted ? 'elevated' : 'outline'}
                active={pkg.highlighted}
                className="flex flex-col justify-between"
              >
                <NinnaCard.Header className="pb-2">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        pkg.highlighted
                          ? 'bg-warning/20 text-warning'
                          : 'bg-primary/15 text-primary'
                      }`}
                    >
                      <Crown className="w-4 h-4" />
                    </span>
                    {pkg.badge && (
                      <NinnaBadge
                        variant={pkg.highlighted ? 'solid' : 'soft'}
                        color={pkg.badgeColor || 'primary'}
                        size="xs"
                      >
                        {pkg.badge}
                      </NinnaBadge>
                    )}
                  </div>
                  <NinnaCard.Title>{pkg.title}</NinnaCard.Title>
                  <p className="text-xl font-black font-mono-tabular text-base-content mt-1">
                    {formatIdr(pkg.priceIdr)}
                  </p>
                  <NinnaCard.Description>{pkg.description}</NinnaCard.Description>
                </NinnaCard.Header>
                <NinnaCard.Body className="py-2 flex-1">
                  <ul className="space-y-1.5 border-t border-border pt-2.5">
                    {pkg.perks.map((perk) => (
                      <li
                        key={perk}
                        className="text-[11px] text-base-content/80 flex items-start gap-1.5 leading-snug"
                      >
                        <Check className="w-3.5 h-3.5 text-success shrink-0 mt-0.5" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </NinnaCard.Body>
                <NinnaCard.Footer>
                  <NinnaButton
                    variant="solid"
                    color={pkg.highlighted ? 'warning' : 'primary'}
                    fullWidth
                    size="md"
                    onClick={() =>
                      onSelectRupiahItem({
                        packageId: pkg.id,
                        itemName: pkg.itemName,
                        priceIdr: pkg.priceIdr,
                      })
                    }
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Beli Sekarang</span>
                  </NinnaButton>
                </NinnaCard.Footer>
              </NinnaCard>
            ))}
          </div>
        </div>
      )}

      {/* =================================================================
       * KATEGORI 2: TOP UP KOIN
       * ================================================================= */}
      {activeTab === 'coins' && (
        <div className="space-y-4">
          {!compact && (
            <NinnaCard variant="filled" className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-info/15 text-info flex items-center justify-center shrink-0">
                  <Coins className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-xs font-bold text-base-content">Saldo Koin Kamu</p>
                  <p className="text-[11px] text-base-content/60">
                    Bisa dipakai untuk buka episode terbaru satuan &amp; beli item kosmetik
                  </p>
                </div>
              </div>
              <span className="text-lg font-black font-mono-tabular text-warning">
                {userCoins.toLocaleString('id-ID')} Koin
              </span>
            </NinnaCard>
          )}

          <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-4'} gap-3`}>
            {STORE_COIN_PACKAGES.map((pkg) => (
              <NinnaCard
                key={pkg.id}
                variant="outline"
                interactive
                className="flex flex-col justify-between"
              >
                <NinnaCard.Header className="pb-2">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="w-9 h-9 rounded-xl bg-warning/15 text-warning flex items-center justify-center">
                      <Coins className="w-4 h-4" />
                    </span>
                    {pkg.badge && (
                      <NinnaBadge variant="soft" color={pkg.badgeColor || 'info'} size="xs">
                        {pkg.badge}
                      </NinnaBadge>
                    )}
                  </div>
                  <NinnaCard.Title>{pkg.title}</NinnaCard.Title>
                  <p className="text-xs font-semibold text-base-content/60 mt-0.5 font-mono-tabular">
                    Total diterima: {pkg.totalCoins.toLocaleString('id-ID')} Koin
                  </p>
                  <p className="text-xl font-black font-mono-tabular text-primary mt-2">
                    {formatIdr(pkg.priceIdr)}
                  </p>
                  <NinnaCard.Description>{pkg.description}</NinnaCard.Description>
                </NinnaCard.Header>
                <NinnaCard.Footer>
                  <NinnaButton
                    variant="solid"
                    color="primary"
                    fullWidth
                    size="md"
                    onClick={() =>
                      onSelectRupiahItem({
                        packageId: pkg.id,
                        itemName: pkg.itemName,
                        priceIdr: pkg.priceIdr,
                      })
                    }
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Beli Koin</span>
                  </NinnaButton>
                </NinnaCard.Footer>
              </NinnaCard>
            ))}
          </div>
        </div>
      )}

      {/* =================================================================
       * KATEGORI 3: ITEM KOSMETIK, TITLE, WARNA NAMA & TIKET 24 JAM
       * ================================================================= */}
      {activeTab === 'cosmetic' && (
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-3'} gap-3`}>
          {STORE_COSMETIC_ITEMS.map((item) => {
            const owned = isCosmeticOwned(item);
            const equipped = isCosmeticEquipped(item);
            const busy = busyItemId === item.id;
            const previewColorClass = item.nameColorId ? getNameColorClass(item.nameColorId) : '';

            return (
              <NinnaCard
                key={item.id}
                variant="outline"
                active={equipped}
                className="flex flex-col justify-between"
              >
                <NinnaCard.Header className="pb-2">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <NinnaBadge variant="soft" color={item.badgeColor || 'primary'} size="xs">
                      {item.badge}
                    </NinnaBadge>
                    {owned && (
                      <NinnaBadge variant="solid" color={equipped ? 'success' : 'neutral'} size="xs">
                        {equipped ? 'Terpasang' : 'Dimiliki'}
                      </NinnaBadge>
                    )}
                  </div>

                  {/* Live Visual Preview */}
                  <div className="rounded-xl bg-base-50 border border-border p-3 mb-3 flex items-center justify-center min-h-[96px]">
                    {item.kind === 'frame' && item.frameId ? (
                      <AvatarDecoration
                        src={user?.photoUrl}
                        alt={user?.name || 'Preview'}
                        decorationId={item.frameId}
                        size="lg"
                      />
                    ) : item.kind === 'title' ? (
                      <div className="text-center space-y-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-extrabold ${getTitleBadgeClasses(
                            item.titleLabel
                          )}`}
                        >
                          <Sparkles className="w-3 h-3" />
                          {item.titleLabel}
                        </span>
                        <p className={`text-sm font-black ${previewColorClass}`}>
                          {user?.name || 'Nama Pengguna'}
                        </p>
                      </div>
                    ) : item.kind === 'name-color' ? (
                      <div className="text-center space-y-1">
                        <p className={`text-base font-black ${previewColorClass}`}>
                          {user?.name || 'Nama Pengguna'}
                        </p>
                        <p className="text-[11px] text-base-content/55">Pratinjau warna nama</p>
                      </div>
                    ) : item.kind === 'ticket-offline' ? (
                      <div className="flex flex-col items-center gap-1.5 text-secondary">
                        <span className="w-12 h-12 rounded-2xl bg-secondary/15 flex items-center justify-center">
                          <Download className="w-6 h-6" />
                        </span>
                        <span className="text-[11px] font-bold text-base-content/70">
                          Aktif 24 Jam · Sekali Pakai
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-success">
                        <span className="w-12 h-12 rounded-2xl bg-success/15 flex items-center justify-center">
                          <Ticket className="w-6 h-6" />
                        </span>
                        <span className="text-[11px] font-bold text-base-content/70">
                          Aktif 24 Jam · Sekali Pakai
                        </span>
                      </div>
                    )}
                  </div>

                  <NinnaCard.Title>{item.title}</NinnaCard.Title>
                  <NinnaCard.Description>{item.description}</NinnaCard.Description>
                </NinnaCard.Header>

                <NinnaCard.Body className="py-1">
                  <div className="flex items-baseline justify-between gap-2 pt-2 border-t border-border">
                    <span className="text-sm font-black font-mono-tabular text-base-content">
                      {formatIdr(item.priceIdr)}
                    </span>
                    <span className="text-xs font-bold font-mono-tabular text-warning inline-flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5" />
                      {item.coinPrice.toLocaleString('id-ID')} Koin
                    </span>
                  </div>
                </NinnaCard.Body>

                <NinnaCard.Footer className="flex-col sm:flex-row pt-2">
                  {owned ? (
                    <NinnaButton
                      variant={equipped ? 'soft' : 'solid'}
                      color={equipped ? 'success' : 'primary'}
                      fullWidth
                      disabled={equipped || busy}
                      onClick={() => void handleEquip(item)}
                    >
                      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                      <span>{equipped ? 'Sedang Dipakai' : 'Pasang di Profil'}</span>
                    </NinnaButton>
                  ) : (
                    <>
                      <NinnaButton
                        variant="soft"
                        color="warning"
                        fullWidth
                        size="sm"
                        disabled={busy}
                        onClick={() => void handleBuyWithCoins(item)}
                      >
                        {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Coins className="w-3.5 h-3.5" />}
                        <span>{item.coinPrice} Koin</span>
                      </NinnaButton>
                      <NinnaButton
                        variant="solid"
                        color="primary"
                        fullWidth
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          onSelectRupiahItem({
                            packageId: item.id,
                            itemName: item.itemName,
                            priceIdr: item.priceIdr,
                          })
                        }
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Beli Rp</span>
                      </NinnaButton>
                    </>
                  )}
                </NinnaCard.Footer>
              </NinnaCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
