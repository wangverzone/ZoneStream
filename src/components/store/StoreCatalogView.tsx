import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  Check,
  Coins,
  CreditCard,
  Crown,
  Diamond,
  Download,
  LayoutGrid,
  Loader2,
  PenLine,
  RotateCcw,
  Search,
  ShieldOff,
  SlidersHorizontal,
  SmilePlus,
  Sparkles,
  Ticket,
  Tv,
  Unlock,
  X,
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
  type CoinPackStoreItem,
  type CosmeticStoreItem,
  type CosmeticSubFilter,
  type StoreCategory,
  type VipStoreItem,
} from '../../data/storeCatalog';
import { formatIdr } from '../../data/dokuPackages';
import {
  StoreRewardCelebration,
  type StoreRewardEvent,
} from './StoreRewardCelebration';

export interface DokuPurchaseTarget {
  packageId: string;
  itemName: string;
  priceIdr: number;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'coins-asc' | 'name-asc';
type PriceRangeFilter = 'all' | 'under-15k' | '15k-30k' | 'over-30k';
type OwnershipFilter = 'all' | 'unowned' | 'owned' | 'affordable-coins';
type VipDurationFilter = 'all' | 'short' | 'long';

interface StoreCatalogViewProps {
  defaultTab?: StoreCategory;
  compact?: boolean;
  onSelectRupiahItem: (target: DokuPurchaseTarget) => void;
  onRequireLogin?: () => void;
  onPurchaseSuccess?: (event: StoreRewardEvent) => void;
}

const COSMETIC_SUB_FILTERS: Array<{
  id: CosmeticSubFilter;
  label: string;
}> = [
  { id: 'all', label: 'Semua' },
  { id: 'frame', label: 'Bingkai Avatar' },
  { id: 'title', label: 'Title Khusus' },
  { id: 'name-color', label: 'Warna Nama' },
  { id: 'ticket', label: 'Tiket & Efek' },
];

const PRICE_RANGE_OPTIONS: Array<{ id: PriceRangeFilter; label: string }> = [
  { id: 'all', label: 'Semua Harga' },
  { id: 'under-15k', label: '≤ Rp 15rb' },
  { id: '15k-30k', label: 'Rp 15rb–30rb' },
  { id: 'over-30k', label: '> Rp 30rb' },
];

const OWNERSHIP_OPTIONS: Array<{ id: OwnershipFilter; label: string }> = [
  { id: 'all', label: 'Semua Status' },
  { id: 'unowned', label: 'Belum Dimiliki' },
  { id: 'owned', label: 'Sudah Dimiliki' },
  { id: 'affordable-coins', label: 'Cukup Koin Saya' },
];

const VIP_DURATION_OPTIONS: Array<{ id: VipDurationFilter; label: string }> = [
  { id: 'all', label: 'Semua Durasi' },
  { id: 'short', label: 'Harian / Mingguan (≤ 7 Hari)' },
  { id: 'long', label: 'Bulanan / Tahunan (≥ 30 Hari)' },
];

function getAuthToken(): string {
  return (
    localStorage.getItem('zonestream_session_token_v1') ||
    localStorage.getItem('donghive_session_token_v1') ||
    ''
  );
}

function matchesPriceRange(priceIdr: number, range: PriceRangeFilter): boolean {
  if (range === 'all') return true;
  if (range === 'under-15k') return priceIdr <= 15000;
  if (range === '15k-30k') return priceIdr > 15000 && priceIdr <= 30000;
  return priceIdr > 30000;
}

function matchesSearchQuery(q: string, fields: Array<string | undefined>): boolean {
  if (!q) return true;
  return fields.some((f) => String(f || '').toLowerCase().includes(q));
}

export function StoreCatalogView({
  defaultTab = 'vip',
  compact = false,
  onSelectRupiahItem,
  onRequireLogin,
  onPurchaseSuccess,
}: StoreCatalogViewProps) {
  const { user, applyUserSnapshot } = useAuth();
  const [activeTab, setActiveTab] = useState<string>(defaultTab);
  const [cosmeticSubFilter, setCosmeticSubFilter] = useState<CosmeticSubFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [priceRange, setPriceRange] = useState<PriceRangeFilter>('all');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('all');
  const [vipDurationFilter, setVipDurationFilter] = useState<VipDurationFilter>('all');
  const [bonusCoinsOnly, setBonusCoinsOnly] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [localRewardEvent, setLocalRewardEvent] = useState<StoreRewardEvent | null>(null);

  const userCoins = Math.max(0, Math.floor(Number(user?.coins ?? 0)));
  const ownedFrames = new Set(user?.ownedFrames || []);
  const ownedTitles = new Set(user?.ownedTitles || []);
  const ownedColors = new Set(user?.ownedNameColors || []);
  const ownedStickerPacks = new Set(user?.ownedStickerPacks || []);

  const isCosmeticOwned = (item: CosmeticStoreItem): boolean => {
    if (item.consumable) return false;
    if (item.kind === 'frame' && item.frameId) return ownedFrames.has(item.frameId);
    if (item.kind === 'title' && item.titleLabel) return ownedTitles.has(item.titleLabel);
    if (item.kind === 'name-color' && item.nameColorId) return ownedColors.has(item.nameColorId);
    if (item.kind === 'sticker-pack' && item.stickerPackId) {
      return ownedStickerPacks.has(item.stickerPackId);
    }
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

  const canEquipItem = (item: CosmeticStoreItem): boolean =>
    item.kind === 'frame' || item.kind === 'title' || item.kind === 'name-color';

  const cosmeticCounts = useMemo(() => {
    const counts: Record<CosmeticSubFilter, number> = {
      all: STORE_COSMETIC_ITEMS.length,
      frame: 0,
      title: 0,
      'name-color': 0,
      ticket: 0,
    };
    for (const item of STORE_COSMETIC_ITEMS) {
      if (item.subCategory === 'frame') counts.frame += 1;
      if (item.kind === 'title') counts.title += 1;
      if (item.kind === 'name-color' || Boolean(item.nameColorId)) counts['name-color'] += 1;
      if (item.subCategory === 'ticket') counts.ticket += 1;
    }
    return counts;
  }, []);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredVipPackages = useMemo(() => {
    const list = STORE_VIP_PACKAGES.filter((pkg) => {
      if (!matchesPriceRange(pkg.priceIdr, priceRange)) return false;
      if (vipDurationFilter === 'short' && pkg.durationDays > 7) return false;
      if (vipDurationFilter === 'long' && pkg.durationDays < 30) return false;
      if (
        !matchesSearchQuery(normalizedQuery, [
          pkg.title,
          pkg.itemName,
          pkg.description,
          pkg.badge,
          ...pkg.perks,
        ])
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc' || sortBy === 'coins-asc') return a.priceIdr - b.priceIdr;
      if (sortBy === 'price-desc') return b.priceIdr - a.priceIdr;
      if (sortBy === 'name-asc') return a.title.localeCompare(b.title, 'id');
      return 0;
    });
  }, [normalizedQuery, priceRange, sortBy, vipDurationFilter]);

  const filteredCoinPackages = useMemo(() => {
    const list = STORE_COIN_PACKAGES.filter((pkg) => {
      if (!matchesPriceRange(pkg.priceIdr, priceRange)) return false;
      if (bonusCoinsOnly && pkg.bonusCoins <= 0) return false;
      if (
        !matchesSearchQuery(normalizedQuery, [
          pkg.title,
          pkg.itemName,
          pkg.description,
          pkg.badge,
        ])
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc' || sortBy === 'coins-asc') return a.priceIdr - b.priceIdr;
      if (sortBy === 'price-desc') return b.priceIdr - a.priceIdr;
      if (sortBy === 'name-asc') return a.title.localeCompare(b.title, 'id');
      return 0;
    });
  }, [bonusCoinsOnly, normalizedQuery, priceRange, sortBy]);

  const filteredCosmetics = useMemo(() => {
    const list = STORE_COSMETIC_ITEMS.filter((item) => {
      if (cosmeticSubFilter === 'frame' && item.subCategory !== 'frame') return false;
      if (cosmeticSubFilter === 'title' && item.kind !== 'title') return false;
      if (
        cosmeticSubFilter === 'name-color' &&
        item.kind !== 'name-color' &&
        !item.nameColorId
      ) {
        return false;
      }
      if (cosmeticSubFilter === 'ticket' && item.subCategory !== 'ticket') return false;

      if (!matchesPriceRange(item.priceIdr, priceRange)) return false;

      const owned = isCosmeticOwned(item);
      if (ownershipFilter === 'owned' && !owned) return false;
      if (ownershipFilter === 'unowned' && owned) return false;
      if (ownershipFilter === 'affordable-coins' && (owned || item.coinPrice > userCoins)) {
        return false;
      }

      if (
        !matchesSearchQuery(normalizedQuery, [
          item.title,
          item.itemName,
          item.description,
          item.badge,
          item.titleLabel,
        ])
      ) {
        return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.priceIdr - b.priceIdr;
      if (sortBy === 'price-desc') return b.priceIdr - a.priceIdr;
      if (sortBy === 'coins-asc') return a.coinPrice - b.coinPrice;
      if (sortBy === 'name-asc') return a.title.localeCompare(b.title, 'id');
      return 0;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    cosmeticSubFilter,
    normalizedQuery,
    ownershipFilter,
    priceRange,
    sortBy,
    userCoins,
    user?.ownedFrames,
    user?.ownedTitles,
    user?.ownedNameColors,
    user?.ownedStickerPacks,
  ]);

  const activeAdvancedFilterCount =
    (priceRange !== 'all' ? 1 : 0) +
    (ownershipFilter !== 'all' ? 1 : 0) +
    (vipDurationFilter !== 'all' ? 1 : 0) +
    (bonusCoinsOnly ? 1 : 0) +
    (sortBy !== 'featured' ? 1 : 0);

  const hasAnyFilter =
    Boolean(normalizedQuery) ||
    cosmeticSubFilter !== 'all' ||
    activeAdvancedFilterCount > 0;

  const resetAllFilters = () => {
    setSearchQuery('');
    setCosmeticSubFilter('all');
    setPriceRange('all');
    setOwnershipFilter('all');
    setVipDurationFilter('all');
    setBonusCoinsOnly(false);
    setSortBy('featured');
  };

  const totalVisibleResults =
    activeTab === 'vip'
      ? filteredVipPackages.length
      : activeTab === 'coins'
      ? filteredCoinPackages.length
      : activeTab === 'cosmetic'
      ? filteredCosmetics.length
      : filteredVipPackages.length + filteredCoinPackages.length + filteredCosmetics.length;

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
        const rewardEvent: StoreRewardEvent = {
          id: Date.now(),
          kind: 'cosmetic',
          itemName: item.itemName,
          coinsSpent: item.coinPrice,
          message:
            json?.message || `${item.itemName} berhasil dibeli & masuk ke Inventaris!`,
        };
        if (onPurchaseSuccess) {
          onPurchaseSuccess(rewardEvent);
        } else {
          setLocalRewardEvent(rewardEvent);
        }
      }
    } catch {
      setFeedback({ type: 'error', text: 'Koneksi ke server terputus. Coba lagi.' });
    } finally {
      setBusyItemId(null);
    }
  };

  const handleEquip = async (item: CosmeticStoreItem) => {
    if (!user || !canEquipItem(item)) return;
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

  const renderVipCard = (pkg: VipStoreItem) => (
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
  );

  const renderCoinCard = (pkg: CoinPackStoreItem) => (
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
          <span>Lanjutkan Pembayaran</span>
        </NinnaButton>
      </NinnaCard.Footer>
    </NinnaCard>
  );

  const renderCosmeticCard = (item: CosmeticStoreItem) => {
    const owned = isCosmeticOwned(item);
    const equipped = isCosmeticEquipped(item);
    const equipable = canEquipItem(item);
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
              <NinnaBadge
                variant="solid"
                color={equipped ? 'success' : 'neutral'}
                size="xs"
              >
                {equipped ? 'Terpasang' : 'Dimiliki'}
              </NinnaBadge>
            )}
          </div>

          <div className="rounded-xl bg-base-50 border border-border p-3 mb-3 flex items-center justify-center min-h-[108px]">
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
                  {item.titleBadgeIcon === 'diamond' ? (
                    <Diamond className="w-3 h-3 text-cyan-300" />
                  ) : (
                    <Sparkles className="w-3 h-3" />
                  )}
                  {item.titleLabel}
                </span>
                <p className={`text-sm font-black ${previewColorClass}`}>
                  {user?.name || 'Nama Pengguna'}
                </p>
                <p className="text-[10px] text-base-content/50">
                  Tampil di Profil &amp; Komentar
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
            ) : item.kind === 'ticket-vip-ep' ? (
              <div className="flex flex-col items-center gap-1.5 text-warning">
                <span className="w-12 h-12 rounded-2xl bg-warning/15 flex items-center justify-center">
                  <Unlock className="w-6 h-6" />
                </span>
                <span className="text-[11px] font-bold text-base-content/70">
                  Buka 1 Ep VIP Permanen
                </span>
              </div>
            ) : item.kind === 'ticket-rename' ? (
              <div className="flex flex-col items-center gap-1.5 text-info">
                <span className="w-12 h-12 rounded-2xl bg-info/15 flex items-center justify-center">
                  <PenLine className="w-6 h-6" />
                </span>
                <span className="text-[11px] font-bold text-base-content/70">
                  Ganti Nama / Username
                </span>
              </div>
            ) : item.kind === 'sticker-pack' ? (
              <div className="flex flex-col items-center gap-1.5 text-primary">
                <span className="w-12 h-12 rounded-2xl bg-primary/15 flex items-center justify-center">
                  <SmilePlus className="w-6 h-6" />
                </span>
                <span className="text-[11px] font-bold text-base-content/70">
                  Paket Stiker Animasi ZoneChat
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
            equipable ? (
              <NinnaButton
                variant={equipped ? 'soft' : 'solid'}
                color={equipped ? 'success' : 'primary'}
                fullWidth
                disabled={equipped || busy}
                onClick={() => void handleEquip(item)}
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>{equipped ? 'Sedang Dipakai' : 'Pasang di Profil'}</span>
              </NinnaButton>
            ) : (
              <NinnaButton variant="soft" color="success" fullWidth disabled>
                <Check className="w-4 h-4" />
                <span>Aktif di ZoneChat</span>
              </NinnaButton>
            )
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
                {busy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Coins className="w-3.5 h-3.5" />
                )}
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
                <span>Beli Sekarang</span>
              </NinnaButton>
            </>
          )}
        </NinnaCard.Footer>
      </NinnaCard>
    );
  };

  return (
    <div className="space-y-4">
      {/* Main Category Tabs */}
      <NinnaTabs
        value={activeTab}
        onValueChange={(v) => {
          setActiveTab(v);
          setFeedback(null);
        }}
        variant="enclosed"
      >
        <NinnaTabs.List className="grid grid-cols-2 sm:grid-cols-4 w-full">
          <NinnaTabs.Trigger value="all" className="px-2 sm:px-3 whitespace-nowrap">
            <LayoutGrid className="w-4 h-4 text-base-content/75 shrink-0" />
            <span>Semua</span>
          </NinnaTabs.Trigger>
          <NinnaTabs.Trigger value="vip" className="px-2 sm:px-3 whitespace-nowrap">
            <Crown className="w-4 h-4 text-warning shrink-0" />
            <span>VIP Premium</span>
          </NinnaTabs.Trigger>
          <NinnaTabs.Trigger value="coins" className="px-2 sm:px-3 whitespace-nowrap">
            <Coins className="w-4 h-4 text-info shrink-0" />
            <span>Top Up Koin</span>
          </NinnaTabs.Trigger>
          <NinnaTabs.Trigger value="cosmetic" className="px-2 sm:px-3 whitespace-nowrap">
            <Sparkles className="w-4 h-4 text-primary shrink-0" />
            <span>Kosmetik &amp; Item</span>
          </NinnaTabs.Trigger>
        </NinnaTabs.List>
      </NinnaTabs>

      {/* Search & Advanced Filters Toolbar */}
      <div className="rounded-2xl bg-base-100 border border-border p-3 sm:p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-base-content/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari paket VIP, koin, bingkai avatar, title, atau tiket..."
              aria-label="Cari produk toko"
              className="w-full h-10 pl-9 pr-8 rounded-xl bg-base-50 border border-border text-xs sm:text-sm text-base-content placeholder:text-base-content/45 focus:outline-none focus:border-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full text-base-content/55 hover:text-base-content flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Sort + Toggle Advanced Filters */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex-1 sm:flex-initial">
              <ArrowUpDown className="w-3.5 h-3.5 text-base-content/50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Urutkan produk"
                className="w-full sm:w-auto h-10 pl-8 pr-7 rounded-xl bg-base-50 border border-border text-xs font-semibold text-base-content focus:outline-none focus:border-primary cursor-pointer"
              >
                <option value="featured">Urut: Rekomendasi</option>
                <option value="price-asc">Harga Termurah</option>
                <option value="price-desc">Harga Termahal</option>
                <option value="coins-asc">Koin Termurah</option>
                <option value="name-asc">Nama A–Z</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowAdvancedFilters((v) => !v)}
              aria-expanded={showAdvancedFilters}
              className={`h-10 px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                showAdvancedFilters || activeAdvancedFilterCount > 0
                  ? 'bg-primary/15 border-primary/50 text-primary'
                  : 'bg-base-50 border-border text-base-content/80 hover:border-border-hover hover:text-base-content'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filter Lanjutan</span>
              {activeAdvancedFilterCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-md bg-primary text-primary-content text-[10px] font-mono tabular-nums">
                  {activeAdvancedFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Sub-Category Quick Bar (Kosmetik & Semua) */}
        {(activeTab === 'cosmetic' || activeTab === 'all') && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {COSMETIC_SUB_FILTERS.map((sub) => {
              const isActive = cosmeticSubFilter === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    setCosmeticSubFilter(sub.id);
                    setFeedback(null);
                  }}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-primary text-primary-content border-primary'
                      : 'bg-base-50 text-base-content/75 border-border hover:border-border-hover hover:text-base-content'
                  }`}
                >
                  <span>{sub.label}</span>
                  <span
                    className={`text-[10px] font-mono tabular-nums ${
                      isActive ? 'text-white/85' : 'text-base-content/50'
                    }`}
                  >
                    {cosmeticCounts[sub.id]}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Collapsible Advanced Filter Controls */}
        {showAdvancedFilters && (
          <div className="pt-3 border-t border-border/70 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* Price Range Filter */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-base-content/65">Rentang Harga (Rp)</p>
              <div className="flex flex-wrap gap-1.5">
                {PRICE_RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPriceRange(opt.id)}
                    className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      priceRange === opt.id
                        ? 'bg-primary/20 border-primary text-primary'
                        : 'bg-base-50 border-border text-base-content/75 hover:text-base-content'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Ownership & Affordability Filter (Cosmetics / All) */}
            {(activeTab === 'cosmetic' || activeTab === 'all') && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-base-content/65">Status &amp; Saldo Koin</p>
                <div className="flex flex-wrap gap-1.5">
                  {OWNERSHIP_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setOwnershipFilter(opt.id)}
                      className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        ownershipFilter === opt.id
                          ? 'bg-primary/20 border-primary text-primary'
                          : 'bg-base-50 border-border text-base-content/75 hover:text-base-content'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* VIP Duration Filter (VIP / All) */}
            {(activeTab === 'vip' || activeTab === 'all') && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-base-content/65">Durasi Paket VIP</p>
                <div className="flex flex-wrap gap-1.5">
                  {VIP_DURATION_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setVipDurationFilter(opt.id)}
                      className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        vipDurationFilter === opt.id
                          ? 'bg-warning/20 border-warning text-warning'
                          : 'bg-base-50 border-border text-base-content/75 hover:text-base-content'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Coin Bonus Toggle (Coins / All) */}
            {(activeTab === 'coins' || activeTab === 'all') && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-base-content/65">Opsi Paket Koin</p>
                <button
                  type="button"
                  onClick={() => setBonusCoinsOnly((prev) => !prev)}
                  className={`min-h-[32px] px-3 rounded-lg text-[11px] font-semibold border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    bonusCoinsOnly
                      ? 'bg-info/20 border-info text-info'
                      : 'bg-base-50 border-border text-base-content/75 hover:text-base-content'
                  }`}
                >
                  <Check className={`w-3.5 h-3.5 ${bonusCoinsOnly ? 'opacity-100' : 'opacity-30'}`} />
                  <span>Hanya Paket Dengan Bonus Koin</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Result Count & Reset Row (clean unboxed metadata) */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/60 pt-0.5">
          <div className="flex items-center gap-2 font-mono-tabular">
            <span>Menampilkan {totalVisibleResults} produk</span>
            {activeTab === 'cosmetic' && (
              <>
                <span aria-hidden="true">·</span>
                <span>Saldo: {userCoins.toLocaleString('id-ID')} Koin</span>
              </>
            )}
          </div>
          {hasAnyFilter && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </div>

      {/* Standalone Celebration Banner (when used outside StorePage) */}
      {!onPurchaseSuccess && localRewardEvent && (
        <StoreRewardCelebration
          event={localRewardEvent}
          onDismiss={() => setLocalRewardEvent(null)}
        />
      )}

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
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Empty State when filters match nothing */}
      {totalVisibleResults === 0 && (
        <NinnaCard variant="outline" className="p-8 text-center space-y-3">
          <Search className="w-8 h-8 text-base-content/35 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-base-content">
              Tidak ada produk yang cocok
            </p>
            <p className="text-xs text-base-content/60">
              Coba ubah kata kunci pencarian atau reset filter yang sedang aktif.
            </p>
          </div>
          <div>
            <NinnaButton variant="soft" color="primary" size="sm" onClick={resetAllFilters}>
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Semua Filter</span>
            </NinnaButton>
          </div>
        </NinnaCard>
      )}

      {/* =================================================================
       * TAB: SEMUA KATALOG
       * ================================================================= */}
      {activeTab === 'all' && totalVisibleResults > 0 && (
        <div className="space-y-6">
          {filteredVipPackages.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-base-content inline-flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-warning" />
                  <span>Langganan VIP Premium</span>
                </h2>
                <span className="text-xs text-base-content/55 font-mono-tabular">
                  {filteredVipPackages.length} paket
                </span>
              </div>
              <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-4'} gap-3`}>
                {filteredVipPackages.map(renderVipCard)}
              </div>
            </section>
          )}

          {filteredCoinPackages.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-base-content inline-flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-info" />
                  <span>Top Up Koin</span>
                </h2>
                <span className="text-xs text-base-content/55 font-mono-tabular">
                  {filteredCoinPackages.length} paket
                </span>
              </div>
              <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-4'} gap-3`}>
                {filteredCoinPackages.map(renderCoinCard)}
              </div>
            </section>
          )}

          {filteredCosmetics.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-base-content inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span>Kosmetik &amp; Item</span>
                </h2>
                <span className="text-xs text-base-content/55 font-mono-tabular">
                  {filteredCosmetics.length} item
                </span>
              </div>
              <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-3'} gap-3`}>
                {filteredCosmetics.map(renderCosmeticCard)}
              </div>
            </section>
          )}
        </div>
      )}

      {/* =================================================================
       * KATEGORI 1: LANGGANAN PREMIUM (VIP)
       * ================================================================= */}
      {activeTab === 'vip' && filteredVipPackages.length > 0 && (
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
                    <p className="text-[11px] text-base-content/60">
                      Episode terbaru &amp; kualitas Full HD / 4K
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                    <Crown className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="font-bold text-base-content">Badge Mahkota VIP</p>
                    <p className="text-[11px] text-base-content/60">
                      Tampil di Profil &amp; kolom komentar
                    </p>
                  </div>
                </div>
              </div>
            </NinnaCard>
          )}

          <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-4'} gap-3`}>
            {filteredVipPackages.map(renderVipCard)}
          </div>
        </div>
      )}

      {/* =================================================================
       * KATEGORI 2: TOP UP KOIN
       * ================================================================= */}
      {activeTab === 'coins' && filteredCoinPackages.length > 0 && (
        <div className="space-y-4">
          {!compact && (
            <NinnaCard
              variant="filled"
              className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3"
            >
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
            {filteredCoinPackages.map(renderCoinCard)}
          </div>
        </div>
      )}

      {/* =================================================================
       * KATEGORI 3: ITEM KOSMETIK, TITLE, WARNA NAMA & TIKET FUNGSIONAL
       * ================================================================= */}
      {activeTab === 'cosmetic' && filteredCosmetics.length > 0 && (
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-3'} gap-3`}
        >
          {filteredCosmetics.map(renderCosmeticCard)}
        </div>
      )}
    </div>
  );
}
