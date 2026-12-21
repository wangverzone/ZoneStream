import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpDown,
  Check,
  Coins,
  CreditCard,
  Crown,
  Diamond,
  Download,
  Flame,
  Gem,
  Gift,
  LayoutGrid,
  Loader2,
  Palette,
  PenLine,
  RotateCcw,
  Search,
  Shield,
  ShieldOff,
  SlidersHorizontal,
  SmilePlus,
  Sparkles,
  Ticket,
  Tv,
  Unlock,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { AvatarDecoration } from '../AvatarDecoration';
import { NameplateBar, ProfileEffectOverlay } from '../ProfileEffectOverlay';
import {
  NinnaBadge,
  NinnaButton,
  NinnaCard,
  NinnaModal,
  NinnaTabs,
} from '../ui/ninna';
import {
  RARITY_META,
  STORE_COIN_PACKAGES,
  STORE_COLLECTION_BANNERS,
  STORE_COSMETIC_ITEMS,
  STORE_THEME_FILTERS,
  STORE_VIP_PACKAGES,
  getNameColorClass,
  getTitleBadgeClasses,
  type CoinPackStoreItem,
  type CosmeticStoreItem,
  type CosmeticSubFilter,
  type ItemRarity,
  type StoreCategory,
  type StoreThemeCategory,
  type VipStoreItem,
} from '../../data/storeCatalog';
import { formatIdr } from '../../data/dokuPackages';
import {
  StoreRewardCelebration,
  type StoreRewardEvent,
} from './StoreRewardCelebration';
import { StoreItemIcon } from './StoreItemIcons';

export interface DokuPurchaseTarget {
  packageId: string;
  itemName: string;
  priceIdr: number;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'coins-asc' | 'name-asc';
type PriceRangeFilter = 'all' | 'under-15k' | '15k-30k' | 'over-30k';
type OwnershipFilter = 'all' | 'unowned' | 'owned' | 'affordable-coins';
type VipDurationFilter = 'all' | 'short' | 'long';
type RarityFilter = 'all' | ItemRarity;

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
  { id: 'all', label: 'Semua Sub-Kategori' },
  { id: 'badge', label: 'Lencana Profil' },
  { id: 'collectible', label: 'Koleksi & Gacha' },
  { id: 'utility', label: 'Item Fungsional & Gift' },
  { id: 'frame', label: 'Bingkai Avatar' },
  { id: 'deco', label: 'Dekorasi Spesial' },
  { id: 'profile-effect', label: 'Efek Profil' },
  { id: 'nameplate', label: 'Nameplate' },
  { id: 'title', label: 'Title Khusus' },
  { id: 'name-color', label: 'Warna Nama' },
  { id: 'ticket', label: 'Tiket & Stiker' },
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

const RARITY_FILTER_OPTIONS: Array<{ id: RarityFilter; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'rare', label: 'Rare' },
  { id: 'epic', label: 'Epic' },
  { id: 'legendary', label: 'Legendary' },
  { id: 'mythic', label: 'Mythic' },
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
  const navigate = useNavigate();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [activeTab, setActiveTab] = useState<string>(defaultTab);
  const [cosmeticSubFilter, setCosmeticSubFilter] = useState<CosmeticSubFilter>('all');
  const [themeFilter, setThemeFilter] = useState<'all' | StoreThemeCategory>('all');
  const [collectionFilter, setCollectionFilter] = useState<string>('all');
  const [visibleLimit, setVisibleLimit] = useState<number>(24);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [priceRange, setPriceRange] = useState<PriceRangeFilter>('all');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');
  const [vipDurationFilter, setVipDurationFilter] = useState<VipDurationFilter>('all');
  const [bonusCoinsOnly, setBonusCoinsOnly] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [failedBannerIds, setFailedBannerIds] = useState<Record<string, boolean>>({});
  const [failedLogoIds, setFailedLogoIds] = useState<Record<string, boolean>>({});

  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [localRewardEvent, setLocalRewardEvent] = useState<StoreRewardEvent | null>(null);

  const userCoins = Math.max(0, Math.floor(Number(user?.coins ?? 0)));
  const ownedFrames = new Set(user?.ownedFrames || []);
  const ownedProfileEffects = new Set(user?.ownedProfileEffects || []);
  const ownedNameplates = new Set(user?.ownedNameplates || []);
  const ownedTitles = new Set(user?.ownedTitles || []);
  const ownedColors = new Set(user?.ownedNameColors || []);
  const ownedStickerPacks = new Set(user?.ownedStickerPacks || []);
  const ownedBadges = new Set(user?.ownedBadges || []);
  const ownedCollectibles = new Set(user?.ownedCollectibles || []);

  const isCosmeticOwned = (item: CosmeticStoreItem): boolean => {
    if (item.consumable) return false;
    if (item.kind === 'frame' && item.frameId) return ownedFrames.has(item.frameId);
    if (item.kind === 'profile-effect' && item.profileEffectId) {
      return ownedProfileEffects.has(item.profileEffectId);
    }
    if (item.kind === 'nameplate' && item.nameplateId) {
      return ownedNameplates.has(item.nameplateId);
    }
    if (item.kind === 'title' && item.titleLabel) return ownedTitles.has(item.titleLabel);
    if (item.kind === 'name-color' && item.nameColorId) return ownedColors.has(item.nameColorId);
    if (item.kind === 'sticker-pack' && item.stickerPackId) {
      return ownedStickerPacks.has(item.stickerPackId);
    }
    if (item.kind === 'badge' && item.badgeLabel) return ownedBadges.has(item.badgeLabel);
    if (item.kind === 'collectible') return ownedCollectibles.has(item.id);
    return false;
  };

  const isCosmeticEquipped = (item: CosmeticStoreItem): boolean => {
    if (item.kind === 'frame' && item.frameId) return user?.activeBorder === item.frameId;
    if (item.kind === 'profile-effect' && item.profileEffectId) {
      return user?.activeProfileEffect === item.profileEffectId;
    }
    if (item.kind === 'nameplate' && item.nameplateId) {
      return user?.activeNameplate === item.nameplateId;
    }
    if (item.kind === 'title' && item.titleLabel) return user?.activeTitle === item.titleLabel;
    if (item.kind === 'name-color' && item.nameColorId) {
      return user?.activeNameColor === item.nameColorId;
    }
    if (item.kind === 'badge' && item.badgeLabel) {
      return user?.activeBadge === item.badgeLabel;
    }
    return false;
  };

  const canEquipItem = (item: CosmeticStoreItem): boolean =>
    item.kind === 'frame' ||
    item.kind === 'profile-effect' ||
    item.kind === 'nameplate' ||
    item.kind === 'title' ||
    item.kind === 'name-color' ||
    item.kind === 'badge';

  const cosmeticCounts = useMemo(() => {
    const counts: Record<CosmeticSubFilter, number> = {
      all: STORE_COSMETIC_ITEMS.length,
      badge: 0,
      collectible: 0,
      utility: 0,
      frame: 0,
      deco: 0,
      'profile-effect': 0,
      nameplate: 0,
      title: 0,
      'name-color': 0,
      ticket: 0,
    };
    for (const item of STORE_COSMETIC_ITEMS) {
      if (item.subCategory === 'badge' || item.kind === 'badge') counts.badge += 1;
      else if (item.subCategory === 'collectible' || item.kind === 'collectible') counts.collectible += 1;
      else if (item.subCategory === 'utility') counts.utility += 1;
      else if (item.subCategory === 'frame') counts.frame += 1;
      else if (item.subCategory === 'deco') counts.deco += 1;
      else if (item.subCategory === 'profile-effect' || item.kind === 'profile-effect') {
        counts['profile-effect'] += 1;
      }
      else if (item.subCategory === 'nameplate' || item.kind === 'nameplate') counts.nameplate += 1;
      else if (item.kind === 'title') counts.title += 1;
      else if (item.kind === 'name-color' || Boolean(item.nameColorId)) counts['name-color'] += 1;
      else if (item.subCategory === 'ticket') counts.ticket += 1;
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

  const visibleCollectionBanners = useMemo(() => {
    if (themeFilter === 'all') return STORE_COLLECTION_BANNERS;
    return STORE_COLLECTION_BANNERS.filter((b) => b.themeCategory === themeFilter);
  }, [themeFilter]);

  const activeCollectionMeta = useMemo(
    () => STORE_COLLECTION_BANNERS.find((b) => b.id === collectionFilter) || null,
    [collectionFilter]
  );

  const filteredCosmetics = useMemo(() => {
    const list = STORE_COSMETIC_ITEMS.filter((item) => {
      if (cosmeticSubFilter === 'frame' && item.subCategory !== 'frame') return false;
      if (cosmeticSubFilter === 'deco' && item.subCategory !== 'deco') return false;
      if (
        cosmeticSubFilter === 'profile-effect' &&
        item.subCategory !== 'profile-effect' &&
        item.kind !== 'profile-effect'
      ) {
        return false;
      }
      if (
        cosmeticSubFilter === 'nameplate' &&
        item.subCategory !== 'nameplate' &&
        item.kind !== 'nameplate'
      ) {
        return false;
      }
      if (cosmeticSubFilter === 'title' && item.kind !== 'title') return false;
      if (
        cosmeticSubFilter === 'name-color' &&
        item.kind !== 'name-color' &&
        !item.nameColorId
      ) {
        return false;
      }
      if (cosmeticSubFilter === 'ticket' && item.subCategory !== 'ticket') return false;

      if (themeFilter !== 'all' && item.themeCategory !== themeFilter) return false;
      if (collectionFilter !== 'all' && item.collectionId !== collectionFilter) return false;

      if (!matchesPriceRange(item.priceIdr, priceRange)) return false;
      if (rarityFilter !== 'all' && item.rarity !== rarityFilter) return false;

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
          item.collectionName,
          item.titleLabel,
          RARITY_META[item.rarity].label,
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
    collectionFilter,
    cosmeticSubFilter,
    normalizedQuery,
    ownershipFilter,
    priceRange,
    rarityFilter,
    sortBy,
    themeFilter,
    userCoins,
    user?.ownedFrames,
    user?.ownedProfileEffects,
    user?.ownedNameplates,
    user?.ownedTitles,
    user?.ownedNameColors,
    user?.ownedStickerPacks,
  ]);

  const activeAdvancedFilterCount =
    (priceRange !== 'all' ? 1 : 0) +
    (ownershipFilter !== 'all' ? 1 : 0) +
    (rarityFilter !== 'all' ? 1 : 0) +
    (vipDurationFilter !== 'all' ? 1 : 0) +
    (bonusCoinsOnly ? 1 : 0) +
    (sortBy !== 'featured' ? 1 : 0);

  const hasAnyFilter =
    Boolean(normalizedQuery) ||
    cosmeticSubFilter !== 'all' ||
    themeFilter !== 'all' ||
    collectionFilter !== 'all' ||
    activeAdvancedFilterCount > 0;

  const resetAllFilters = () => {
    setSearchQuery('');
    setCosmeticSubFilter('all');
    setThemeFilter('all');
    setCollectionFilter('all');
    setVisibleLimit(24);
    setPriceRange('all');
    setOwnershipFilter('all');
    setRarityFilter('all');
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
        item.kind === 'frame'
          ? 'frame'
          : item.kind === 'profile-effect'
          ? 'profile-effect'
          : item.kind === 'nameplate'
          ? 'nameplate'
          : item.kind === 'title'
          ? 'title'
          : item.kind === 'badge'
          ? 'badge'
          : 'name-color';
      const value =
        item.kind === 'frame'
          ? item.frameId || ''
          : item.kind === 'profile-effect'
          ? item.profileEffectId || ''
          : item.kind === 'nameplate'
          ? item.nameplateId || ''
          : item.kind === 'title'
          ? item.titleLabel || ''
          : item.kind === 'badge'
          ? item.badgeLabel || ''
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
          onClick={() => {
            if (!user) {
              onRequireLogin?.();
              setShowLoginModal(true);
              return;
            }
            onSelectRupiahItem({
              packageId: pkg.id,
              itemName: pkg.itemName,
              priceIdr: pkg.priceIdr,
            });
          }}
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
          onClick={() => {
            if (!user) {
              onRequireLogin?.();
              setShowLoginModal(true);
              return;
            }
            onSelectRupiahItem({
              packageId: pkg.id,
              itemName: pkg.itemName,
              priceIdr: pkg.priceIdr,
            });
          }}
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
    const rarityMeta = RARITY_META[item.rarity];
    const previewUserName = user?.name || 'VerzonFounder';
    const previewHandle = `@${(user?.username || 'verzonfounder').toLowerCase()}`;

    return (
      <NinnaCard
        key={item.id}
        variant="outline"
        active={equipped}
        className="group flex flex-col justify-between transition-colors hover:border-border-hover"
      >
        <NinnaCard.Header className="pb-2">
          {/* Rarity Preview Stage */}
          <div
            className={`relative rounded-xl border p-3.5 mb-3 min-h-[124px] flex flex-col justify-between overflow-hidden ${rarityMeta.stageBorderClass} ${rarityMeta.stageExtraClass || ''}`}
            style={{ background: rarityMeta.stageBgStyle }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-[10px] font-extrabold uppercase tracking-[0.14em] ${rarityMeta.labelClass}`}
              >
                {rarityMeta.label}
              </span>
              {equipped && (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>Dipakai</span>
                </span>
              )}
            </div>

            <div className="flex-1 flex items-center justify-center py-2">
              {item.kind === 'badge' ? (
                <div className="w-full rounded-xl bg-[#0B0D14]/90 border border-white/[0.08] p-3 flex items-center justify-between gap-2.5 shadow-inner">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative w-8 h-8 rounded-full overflow-hidden shrink-0 bg-white/10 border border-white/15 flex items-center justify-center text-xs font-bold text-white">
                      {user?.photoUrl ? (
                        <img
                          src={user.photoUrl}
                          alt={previewUserName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{previewUserName.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="min-w-0 text-left">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold text-white truncate">
                          {previewUserName}
                        </span>
                        <StoreItemIcon
                          type="badge"
                          id={item.iconType || item.id}
                          name={item.title}
                          size="sm"
                          className="shrink-0"
                        />
                      </div>
                      <p className="text-[10px] text-white/50 truncate">{previewHandle}</p>
                    </div>
                  </div>
                  <div className="shrink-0 p-1.5 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
                    <StoreItemIcon
                      type="badge"
                      id={item.iconType || item.id}
                      name={item.title}
                      size="md"
                    />
                  </div>
                </div>
              ) : item.kind === 'collectible' ? (
                <div className="relative w-full h-24 flex items-center justify-center py-1 overflow-hidden">
                  <div
                    className="absolute w-24 h-24 rounded-full blur-xl opacity-35 transition-opacity group-hover:opacity-70 pointer-events-none"
                    style={{ backgroundColor: item.glowColor || '#6366F1' }}
                  />
                  <div className="relative z-10 flex flex-col items-center gap-1.5 transition-transform duration-300 group-hover:scale-110">
                    <StoreItemIcon
                      type="collectible"
                      id={item.iconType || item.id}
                      name={item.title}
                      size="xl"
                      glowColor={item.glowColor}
                    />
                    {item.badge && (
                      <span className="text-[9px] font-mono font-bold tracking-wider px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-white/90 backdrop-blur-sm">
                        {item.badge}
                      </span>
                    )}
                  </div>
                </div>
              ) : item.subCategory === 'utility' ? (
                <div className="relative w-full h-24 flex items-center justify-center py-1 overflow-hidden">
                  <div
                    className="absolute w-20 h-20 rounded-full blur-xl opacity-30 transition-opacity group-hover:opacity-60 pointer-events-none"
                    style={{ backgroundColor: item.glowColor || '#10B981' }}
                  />
                  <div className="relative z-10 flex flex-col items-center gap-1.5 transition-transform duration-300 group-hover:scale-110">
                    <StoreItemIcon
                      type="utility"
                      id={item.iconType || item.id}
                      name={item.title}
                      size="lg"
                      glowColor={item.glowColor}
                    />
                    <span className="text-[9px] font-bold text-white/80 px-2 py-0.5 rounded-full bg-black/40 border border-white/10">
                      {item.badge || 'Item Fungsional'}
                    </span>
                  </div>
                </div>
              ) : item.kind === 'frame' && item.frameId ? (
                <div className="w-full flex items-center gap-3 px-1">
                  <AvatarDecoration
                    src={user?.photoUrl}
                    alt={previewUserName}
                    decorationId={item.frameId}
                    size="md"
                  />
                  <div className="min-w-0 text-left">
                    <p className="text-sm font-extrabold text-white truncate">
                      {previewUserName}
                    </p>
                    <p className="text-[11px] text-white/50 truncate">{previewHandle}</p>
                  </div>
                </div>
              ) : item.kind === 'profile-effect' && item.profileEffectId ? (
                <div className="relative w-full h-24 rounded-xl overflow-hidden border border-white/10 bg-[#0B0D14] flex items-end p-2.5">
                  <ProfileEffectOverlay effectId={item.profileEffectId} mode="preview" />
                  <div className="relative z-10 flex items-center gap-2.5 bg-black/55 backdrop-blur-sm rounded-lg px-2.5 py-1.5 border border-white/10 w-full">
                    <div className="w-7 h-7 rounded-full overflow-hidden shrink-0 bg-white/10 border border-white/20 flex items-center justify-center text-[11px] font-extrabold text-white">
                      {user?.photoUrl ? (
                        <img
                          src={user.photoUrl}
                          alt={previewUserName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{previewUserName.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="min-w-0 text-left">
                      <p className="text-xs font-extrabold text-white truncate">
                        {previewUserName}
                      </p>
                      <p className="text-[10px] text-white/65 truncate">{previewHandle}</p>
                    </div>
                  </div>
                </div>
              ) : item.kind === 'nameplate' && item.nameplateId ? (
                <div className="w-full flex items-center justify-center">
                  <NameplateBar nameplateId={item.nameplateId} className="w-full justify-start">
                    <div className="w-7 h-7 rounded-full overflow-hidden shrink-0 bg-white/15 border border-white/25 flex items-center justify-center text-[11px] font-extrabold text-white">
                      {user?.photoUrl ? (
                        <img
                          src={user.photoUrl}
                          alt={previewUserName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{previewUserName.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="min-w-0 text-left">
                      <p className="text-xs font-extrabold truncate">{previewUserName}</p>
                      <p className="text-[10px] opacity-75 truncate">{previewHandle}</p>
                    </div>
                  </NameplateBar>
                </div>
              ) : item.kind === 'title' || item.kind === 'name-color' ? (
                <div className="w-full rounded-xl bg-[#0B0D12]/82 border border-white/[0.08] px-3 py-2.5 flex items-start gap-2.5 text-left">
                  <div className="w-7 h-7 rounded-full overflow-hidden shrink-0 bg-white/10 border border-white/15 flex items-center justify-center text-[11px] font-extrabold text-white mt-0.5">
                    {user?.photoUrl ? (
                      <img
                        src={user.photoUrl}
                        alt={previewUserName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{previewUserName.charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center flex-wrap gap-1.5 min-w-0">
                      <span
                        className={`text-xs font-extrabold truncate ${
                          previewColorClass || 'text-white'
                        }`}
                      >
                        {previewUserName}
                      </span>
                      {item.kind === 'title' && item.titleLabel && (
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold leading-none shrink-0 ${getTitleBadgeClasses(
                            item.titleLabel
                          )}`}
                        >
                          {item.titleBadgeIcon === 'diamond' ? (
                            <Diamond className="w-2.5 h-2.5 text-cyan-300" />
                          ) : (
                            <Sparkles className="w-2.5 h-2.5" />
                          )}
                          <span>{item.titleLabel}</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-white/75 truncate mt-0.5">
                      {item.kind === 'title'
                        ? 'Episode malam ini animasinya gokil!'
                        : 'Gas marathon episode terbarunya!'}
                    </p>
                  </div>
                </div>
              ) : item.kind === 'ticket-offline' ? (
                <div className="flex flex-col items-center gap-1.5 text-sky-300">
                  <span className="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-400/25 flex items-center justify-center">
                    <Download className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-semibold text-white/75">
                    Offline · 24 Jam
                  </span>
                </div>
              ) : item.kind === 'ticket-vip-ep' ? (
                <div className="flex flex-col items-center gap-1.5 text-amber-300">
                  <span className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/25 flex items-center justify-center">
                    <Unlock className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-semibold text-white/75">
                    1 Episode VIP Permanen
                  </span>
                </div>
              ) : item.kind === 'ticket-rename' ? (
                <div className="flex flex-col items-center gap-1.5 text-cyan-300">
                  <span className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/25 flex items-center justify-center">
                    <PenLine className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-semibold text-white/75">
                    Ubah Nama Tampilan
                  </span>
                </div>
              ) : item.kind === 'sticker-pack' ? (
                <div className="flex flex-col items-center gap-1.5 text-purple-300">
                  <span className="w-11 h-11 rounded-2xl bg-purple-500/15 border border-purple-400/25 flex items-center justify-center">
                    <SmilePlus className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-semibold text-white/75">
                    Paket Stiker ZoneChat
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-emerald-300">
                  <span className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/25 flex items-center justify-center">
                    <Ticket className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-semibold text-white/75">
                    Bebas Iklan · 24 Jam
                  </span>
                </div>
              )}
            </div>
          </div>

          <NinnaCard.Title className="text-sm truncate" title={item.title}>
            {item.title}
          </NinnaCard.Title>
          <p
            title={item.description}
            className="text-xs text-base-content/60 truncate mt-0.5"
          >
            {item.description}
          </p>
        </NinnaCard.Header>

        <NinnaCard.Footer className="flex-row items-center gap-2 pt-3">
          {owned ? (
            equipable ? (
              <NinnaButton
                variant={equipped ? 'soft' : 'solid'}
                color={equipped ? 'success' : 'primary'}
                fullWidth
                size="sm"
                disabled={equipped || busy}
                onClick={() => void handleEquip(item)}
              >
                {busy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : equipped ? (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                ) : null}
                <span>{equipped ? 'Dipakai' : 'Pakai'}</span>
              </NinnaButton>
            ) : (
              <NinnaButton variant="soft" color="success" fullWidth size="sm" disabled>
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                <span>Dimiliki</span>
              </NinnaButton>
            )
          ) : (
            <>
              <NinnaButton
                variant="soft"
                color="warning"
                size="sm"
                disabled={busy}
                className="flex-1 min-w-0 font-mono-tabular"
                onClick={() => void handleBuyWithCoins(item)}
              >
                {busy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Coins className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{item.coinPrice.toLocaleString('id-ID')}</span>
              </NinnaButton>
              <NinnaButton
                variant="solid"
                color="primary"
                size="sm"
                disabled={busy}
                className="flex-1 min-w-0 font-mono-tabular"
                onClick={() => {
                  if (!user) {
                    onRequireLogin?.();
                    setShowLoginModal(true);
                    return;
                  }
                  onSelectRupiahItem({
                    packageId: item.id,
                    itemName: item.itemName,
                    priceIdr: item.priceIdr,
                  });
                }}
              >
                <span>{formatIdr(item.priceIdr)}</span>
              </NinnaButton>
            </>
          )}
        </NinnaCard.Footer>
      </NinnaCard>
    );
  };

  return (
    <div className="space-y-4">
      {/* Main Category Tabs - Anime Store Bento Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1.5 rounded-2xl bg-base-100/90 border border-border shadow-sm">
        {[
          { id: 'all', label: 'Semua', icon: LayoutGrid, color: 'text-base-content/75' },
          { id: 'vip', label: 'VIP Premium', icon: Crown, color: 'text-warning' },
          { id: 'coins', label: 'Top Up Koin', icon: Coins, color: 'text-info' },
          { id: 'badges', label: 'Lencana Profil', icon: Shield, color: 'text-indigo-400' },
          { id: 'collectibles', label: 'Koleksi Gacha', icon: Gem, color: 'text-cyan-400' },
          { id: 'utility', label: 'Item & Gift', icon: Gift, color: 'text-emerald-400' },
          { id: 'cosmetic', label: 'Bingkai & Efek', icon: Palette, color: 'text-pink-400' },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setFeedback(null);
              }}
              className={`min-h-[40px] px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-primary to-[#FF6B3D] text-white shadow-md shadow-primary/25 scale-[1.02]'
                  : 'text-base-content/70 hover:text-base-content hover:bg-base-200/50'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : tab.color}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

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

        {/* Sub-Category & Theme Filters (Kosmetik & Semua) */}
        {(activeTab === 'cosmetic' || activeTab === 'all') && (
          <div className="space-y-2.5 pt-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {COSMETIC_SUB_FILTERS.map((sub) => {
                const isActive = cosmeticSubFilter === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setCosmeticSubFilter(sub.id);
                      setVisibleLimit(24);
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

            {/* Theme Category Filter Row */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border/50">
              <span className="text-[11px] font-bold text-base-content/55 mr-1">Tema:</span>
              <button
                type="button"
                onClick={() => {
                  setThemeFilter('all');
                  setCollectionFilter('all');
                  setVisibleLimit(24);
                }}
                className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  themeFilter === 'all'
                    ? 'bg-primary/15 border-primary text-primary'
                    : 'bg-base-50 border-border text-base-content/70 hover:text-base-content'
                }`}
              >
                Semua Tema
              </button>
              {STORE_THEME_FILTERS.map((tf) => {
                const isActive = themeFilter === tf.id;
                return (
                  <button
                    key={tf.id}
                    type="button"
                    onClick={() => {
                      setThemeFilter(isActive ? 'all' : tf.id);
                      setCollectionFilter('all');
                      setVisibleLimit(24);
                    }}
                    className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-primary/15 border-primary text-primary'
                        : 'bg-base-50 border-border text-base-content/70 hover:text-base-content'
                    }`}
                  >
                    {tf.label}
                  </button>
                );
              })}
            </div>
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
              <>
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

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-base-content/65">Tingkat Rarity</p>
                  <div className="flex flex-wrap gap-1.5">
                    {RARITY_FILTER_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRarityFilter(opt.id)}
                        className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          rarityFilter === opt.id
                            ? 'bg-primary/20 border-primary text-primary'
                            : 'bg-base-50 border-border text-base-content/75 hover:text-base-content'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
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

      {/* Collection Banners Strip (Official Collectibles Archive) */}
      {(activeTab === 'cosmetic' || activeTab === 'all') && !compact && !normalizedQuery && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-extrabold text-base-content">Koleksi Resmi</h2>
              {activeCollectionMeta && (
                <button
                  type="button"
                  onClick={() => {
                    setCollectionFilter('all');
                    setVisibleLimit(24);
                  }}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  × {activeCollectionMeta.name} (Reset)
                </button>
              )}
            </div>
            <span className="text-xs text-base-content/55 font-mono-tabular">
              {visibleCollectionBanners.length} koleksi
            </span>
          </div>

          <div className="flex items-stretch gap-3 overflow-x-auto pb-2 no-scrollbar">
            {visibleCollectionBanners.map((col) => {
              const isSelected = collectionFilter === col.id;
              const bannerFailed = Boolean(failedBannerIds[col.id]);
              const logoFailed = Boolean(failedLogoIds[col.id]);
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => {
                    setCollectionFilter(isSelected ? 'all' : col.id);
                    if (activeTab !== 'cosmetic') setActiveTab('cosmetic');
                    setVisibleLimit(36);
                  }}
                  className={`group relative w-60 sm:w-64 h-24 rounded-2xl overflow-hidden border text-left shrink-0 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-primary ring-2 ring-primary/40 scale-[0.99]'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${col.accentColor}35 0%, ${col.accentSecondary || '#0F1117'} 100%)`,
                  }}
                >
                  {!bannerFailed && col.bannerUrl && (
                    <img
                      src={col.bannerUrl}
                      alt={col.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedBannerIds((prev) => ({ ...prev, [col.id]: true }))
                      }
                      className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-black/25 pointer-events-none" />
                  <div className="relative z-10 h-full p-3 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      {!logoFailed && col.logoUrl ? (
                        <img
                          src={col.logoUrl}
                          alt={col.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedLogoIds((prev) => ({ ...prev, [col.id]: true }))
                          }
                          className="h-6 max-w-[140px] object-contain object-left drop-shadow"
                        />
                      ) : (
                        <span className="text-sm font-extrabold text-white truncate">
                          {col.name}
                        </span>
                      )}
                      <span className="text-[10px] font-mono tabular-nums text-white/80 shrink-0">
                        {col.itemIds.length} item
                      </span>
                    </div>
                    <p className="text-[11px] text-white/80 truncate">{col.summary}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* =================================================================
       * TAB: SEMUA KATALOG (ANIME STORE BENTO GRID LAYOUT)
       * ================================================================= */}
      {activeTab === 'all' && totalVisibleResults > 0 && (
        <div className="space-y-6">
          {/* Bento Spotlight Hero Section (Inspired by anime-store-ecommerce & Discord Shop) */}
          {!compact && !normalizedQuery && (
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {/* Bento Card 1: Featured VIP Spotlight (Spans 2 cols on md/lg) */}
              <div className="md:col-span-2 lg:col-span-2 relative rounded-3xl overflow-hidden border border-amber-500/30 bg-gradient-to-br from-[#1A120B] via-[#12141D] to-[#0D0F17] p-5 flex flex-col justify-between shadow-lg shadow-amber-500/5 group hover:border-amber-500/60 transition-all duration-300">
                <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-gradient-to-br from-amber-500/25 to-transparent blur-3xl pointer-events-none" />
                <div className="relative z-10 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 text-amber-400 text-xs font-black uppercase tracking-wider">
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                      <span>Paket Terlaris · 365 Hari</span>
                    </span>
                    <span className="text-xs font-mono font-bold text-amber-300/80">Hemat 45%</span>
                  </div>
                  <div>
                    <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      VIP Premium Express Tahunan
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-300 mt-1 leading-relaxed">
                      Nonton anime sepuasnya tanpa jeda iklan selama 1 tahun penuh, akses resolusi 4K Ultra HD, dan bonus 500 Koin instan.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-2xl sm:text-3xl font-black font-mono-tabular text-amber-400">
                      Rp 249.000
                    </span>
                    <span className="text-xs text-gray-400 line-through">Rp 450.000</span>
                  </div>
                </div>
                <div className="relative z-10 pt-4 flex flex-wrap items-center gap-2.5">
                  <NinnaButton
                    variant="solid"
                    color="warning"
                    size="md"
                    className="shadow-md shadow-amber-500/20"
                    onClick={() => {
                      if (!user) {
                        onRequireLogin?.();
                        setShowLoginModal(true);
                        return;
                      }
                      onSelectRupiahItem({
                        packageId: 'vip-365d',
                        itemName: 'VIP Express 365 Hari (1 Tahun)',
                        priceIdr: 249000,
                      });
                    }}
                  >
                    <Crown className="w-4 h-4" />
                    <span>Beli VIP 1 Tahun</span>
                  </NinnaButton>
                  <button
                    type="button"
                    onClick={() => setActiveTab('vip')}
                    className="text-xs font-bold text-amber-300 hover:text-white inline-flex items-center gap-1 px-3 py-2 cursor-pointer transition-colors"
                  >
                    <span>Lihat Semua Paket VIP</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Bento Card 2: Lencana Profil Eksklusif */}
              <div className="relative rounded-3xl overflow-hidden border border-indigo-500/25 bg-gradient-to-br from-[#12132A] via-[#0E101D] to-[#0A0C14] p-4 flex flex-col justify-between group hover:border-indigo-500/50 transition-all duration-300 shadow-lg shadow-indigo-500/5">
                <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-indigo-500/20 blur-2xl pointer-events-none" />
                <div className="relative z-10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                      <Shield className="w-4 h-4" />
                    </span>
                    <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/20">
                      Discord Badges
                    </span>
                  </div>
                  <div>
                    <h4 className="text-base font-extrabold text-white">Lencana Profil</h4>
                    <p className="text-[11px] text-gray-300 mt-0.5">
                      Pasang lencana langka di samping username profil &amp; obrolan ZoneChat.
                    </p>
                  </div>
                  {/* Live Badge Preview Row */}
                  <div className="flex items-center gap-2 pt-1">
                    <div className="p-1 rounded-lg bg-white/5 border border-white/10" title="Active Developer">
                      <StoreItemIcon type="badge" id="badge-discord-activedev" size="sm" />
                    </div>
                    <div className="p-1 rounded-lg bg-white/5 border border-white/10" title="HypeSquad Bravery">
                      <StoreItemIcon type="badge" id="badge-discord-hypesquad-bravery" size="sm" />
                    </div>
                    <div className="p-1 rounded-lg bg-white/5 border border-white/10" title="Bug Hunter">
                      <StoreItemIcon type="badge" id="badge-discord-bughunter-2" size="sm" />
                    </div>
                    <div className="p-1 rounded-lg bg-white/5 border border-white/10" title="Nitro Gemstone 72M">
                      <StoreItemIcon type="badge" id="badge-discord-nitro-gem-72m" size="sm" />
                    </div>
                  </div>
                </div>
                <div className="relative z-10 pt-3">
                  <NinnaButton
                    variant="soft"
                    color="primary"
                    size="xs"
                    fullWidth
                    onClick={() => setActiveTab('badges')}
                  >
                    <span>Jelajahi Lencana</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </NinnaButton>
                </div>
              </div>

              {/* Bento Card 3: Koleksi Gacha Anime (Star Rail) */}
              <div className="relative rounded-3xl overflow-hidden border border-cyan-500/25 bg-gradient-to-br from-[#0B1E28] via-[#0B141C] to-[#0A0D14] p-4 flex flex-col justify-between group hover:border-cyan-500/50 transition-all duration-300 shadow-lg shadow-cyan-500/5">
                <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-cyan-500/20 blur-2xl pointer-events-none" />
                <div className="relative z-10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
                      <Gem className="w-4 h-4" />
                    </span>
                    <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase tracking-wider px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/20">
                      Star Rail Gacha
                    </span>
                  </div>
                  <div>
                    <h4 className="text-base font-extrabold text-white">Koleksi &amp; Gacha</h4>
                    <p className="text-[11px] text-gray-300 mt-0.5">
                      Tiket Star Rail, Stellar Jade &amp; kristal relik anime langka.
                    </p>
                  </div>
                  {/* Live Item Showcase */}
                  <div className="flex items-center gap-2 pt-1">
                    <div className="p-1 rounded-lg bg-white/5 border border-white/10" title="Special Pass">
                      <StoreItemIcon type="collectible" id="sr-special-pass" size="sm" />
                    </div>
                    <div className="p-1 rounded-lg bg-white/5 border border-white/10" title="Stellar Jade">
                      <StoreItemIcon type="collectible" id="sr-stellar-jade" size="sm" />
                    </div>
                    <div className="p-1 rounded-lg bg-white/5 border border-white/10" title="Self-Modeling Resin">
                      <StoreItemIcon type="collectible" id="sr-resin" size="sm" />
                    </div>
                    <div className="p-1 rounded-lg bg-white/5 border border-white/10" title="Tracks of Destiny">
                      <StoreItemIcon type="collectible" id="sr-tracks-destiny" size="sm" />
                    </div>
                  </div>
                </div>
                <div className="relative z-10 pt-3">
                  <NinnaButton
                    variant="soft"
                    color="info"
                    size="xs"
                    fullWidth
                    onClick={() => setActiveTab('collectibles')}
                  >
                    <span>Koleksi Gacha</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </NinnaButton>
                </div>
              </div>
            </div>
          )}

          {/* Section: VIP Premium */}
          {filteredVipPackages.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-base-content inline-flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-warning" />
                  <span>Langganan VIP Premium</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('vip')}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer inline-flex items-center gap-1"
                >
                  <span>Lihat Semua ({filteredVipPackages.length})</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-4'} gap-3`}>
                {filteredVipPackages.map(renderVipCard)}
              </div>
            </section>
          )}

          {/* Section: Top Up Koin */}
          {filteredCoinPackages.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-base-content inline-flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-info" />
                  <span>Top Up Koin</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('coins')}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer inline-flex items-center gap-1"
                >
                  <span>Lihat Semua ({filteredCoinPackages.length})</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-4'} gap-3`}>
                {filteredCoinPackages.map(renderCoinCard)}
              </div>
            </section>
          )}

          {/* Section: Lencana Profil (Discord Badges) */}
          {filteredCosmetics.filter((i) => i.kind === 'badge' || i.subCategory === 'badge').length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-base-content inline-flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-indigo-400" />
                  <span>Lencana Profil Populer</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('badges')}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer inline-flex items-center gap-1"
                >
                  <span>
                    Buka Kategori Lencana (
                    {filteredCosmetics.filter((i) => i.kind === 'badge' || i.subCategory === 'badge').length}
                    )
                  </span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-3'} gap-3`}>
                {filteredCosmetics
                  .filter((i) => i.kind === 'badge' || i.subCategory === 'badge')
                  .slice(0, 6)
                  .map(renderCosmeticCard)}
              </div>
            </section>
          )}

          {/* Section: Koleksi Anime & Gacha (Star Rail) */}
          {filteredCosmetics.filter((i) => i.kind === 'collectible' || i.subCategory === 'collectible').length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-base-content inline-flex items-center gap-1.5">
                  <Gem className="w-4 h-4 text-cyan-400" />
                  <span>Koleksi Anime &amp; Bahan Gacha</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('collectibles')}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer inline-flex items-center gap-1"
                >
                  <span>
                    Buka Koleksi Gacha (
                    {filteredCosmetics.filter((i) => i.kind === 'collectible' || i.subCategory === 'collectible').length}
                    )
                  </span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-3'} gap-3`}>
                {filteredCosmetics
                  .filter((i) => i.kind === 'collectible' || i.subCategory === 'collectible')
                  .slice(0, 6)
                  .map(renderCosmeticCard)}
              </div>
            </section>
          )}

          {/* Section: Item Fungsional & Gift Episode */}
          {filteredCosmetics.filter((i) => i.subCategory === 'utility').length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-base-content inline-flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-emerald-400" />
                  <span>Item Fungsional &amp; Gift Episode</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('utility')}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer inline-flex items-center gap-1"
                >
                  <span>
                    Buka Kategori Item (
                    {filteredCosmetics.filter((i) => i.subCategory === 'utility').length}
                    )
                  </span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-3'} gap-3`}>
                {filteredCosmetics
                  .filter((i) => i.subCategory === 'utility')
                  .slice(0, 6)
                  .map(renderCosmeticCard)}
              </div>
            </section>
          )}

          {/* Section: Bingkai Avatar, Efek Profil, Nameplate & Title */}
          {filteredCosmetics.filter(
            (i) => i.kind !== 'badge' && i.kind !== 'collectible' && i.subCategory !== 'utility'
          ).length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-base-content inline-flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-pink-400" />
                  <span>Bingkai Avatar &amp; Efek Profil</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('cosmetic')}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer inline-flex items-center gap-1"
                >
                  <span>
                    Lihat Semua (
                    {
                      filteredCosmetics.filter(
                        (i) =>
                          i.kind !== 'badge' &&
                          i.kind !== 'collectible' &&
                          i.subCategory !== 'utility'
                      ).length
                    }
                    )
                  </span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-3'} gap-3`}>
                {filteredCosmetics
                  .filter(
                    (i) =>
                      i.kind !== 'badge' &&
                      i.kind !== 'collectible' &&
                      i.subCategory !== 'utility'
                  )
                  .slice(0, 6)
                  .map(renderCosmeticCard)}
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
                      Identitas anggota prioritas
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
       * KATEGORI 3: LENCANA PROFIL (DISCORD BADGES)
       * ================================================================= */}
      {activeTab === 'badges' && filteredCosmetics.length > 0 && (
        <div className="space-y-4">
          {!compact && (
            <NinnaCard variant="filled" className="p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-bold text-base-content">Koleksi Lencana Profil</p>
                    <p className="text-[11px] text-base-content/60">
                      Beli lencana dan pasang langsung di samping namamu pada Profil &amp; ZoneChat
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-base-content/60 block">Lencana Dimiliki</span>
                  <span className="text-sm font-black font-mono-tabular text-indigo-400">
                    {user?.ownedBadges?.length || 0} Lencana
                  </span>
                </div>
              </div>
            </NinnaCard>
          )}

          <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-3'} gap-3`}>
            {filteredCosmetics.slice(0, visibleLimit).map(renderCosmeticCard)}
          </div>
          {filteredCosmetics.length > visibleLimit && (
            <div className="flex items-center justify-center gap-2 pt-1">
              <NinnaButton
                variant="soft"
                color="primary"
                size="sm"
                onClick={() => setVisibleLimit((prev) => prev + 24)}
              >
                <span>
                  Tampilkan Lebih Banyak ({filteredCosmetics.length - visibleLimit} lagi)
                </span>
              </NinnaButton>
              <NinnaButton
                variant="outline"
                color="neutral"
                size="sm"
                onClick={() => setVisibleLimit(filteredCosmetics.length)}
              >
                <span>Lihat Semua</span>
              </NinnaButton>
            </div>
          )}
        </div>
      )}

      {/* =================================================================
       * KATEGORI 4: KOLEKSI ANIME & GACHA (STAR RAIL)
       * ================================================================= */}
      {activeTab === 'collectibles' && filteredCosmetics.length > 0 && (
        <div className="space-y-4">
          {!compact && (
            <NinnaCard variant="filled" className="p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center shrink-0">
                    <Gem className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-bold text-base-content">Koleksi Anime &amp; Gacha</p>
                    <p className="text-[11px] text-base-content/60">
                      Tiket Star Rail Special Pass, kristal Stellar Jade &amp; relik anime legendaris
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-base-content/60 block">Koleksi Dimiliki</span>
                  <span className="text-sm font-black font-mono-tabular text-cyan-400">
                    {user?.ownedCollectibles?.length || 0} Item
                  </span>
                </div>
              </div>
            </NinnaCard>
          )}

          <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-3'} gap-3`}>
            {filteredCosmetics.slice(0, visibleLimit).map(renderCosmeticCard)}
          </div>
          {filteredCosmetics.length > visibleLimit && (
            <div className="flex items-center justify-center gap-2 pt-1">
              <NinnaButton
                variant="soft"
                color="info"
                size="sm"
                onClick={() => setVisibleLimit((prev) => prev + 24)}
              >
                <span>
                  Tampilkan Lebih Banyak ({filteredCosmetics.length - visibleLimit} lagi)
                </span>
              </NinnaButton>
              <NinnaButton
                variant="outline"
                color="neutral"
                size="sm"
                onClick={() => setVisibleLimit(filteredCosmetics.length)}
              >
                <span>Lihat Semua</span>
              </NinnaButton>
            </div>
          )}
        </div>
      )}

      {/* =================================================================
       * KATEGORI 5: ITEM FUNGSIONAL & GIFT EPISODE (GAME ICONS)
       * ================================================================= */}
      {activeTab === 'utility' && filteredCosmetics.length > 0 && (
        <div className="space-y-4">
          {!compact && (
            <NinnaCard variant="filled" className="p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                    <Gift className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="font-bold text-base-content">Item Fungsional &amp; Gift</p>
                    <p className="text-[11px] text-base-content/60">
                      Tiket Buka Episode VIP, Pass Bebas Iklan 24 Jam, Kotak Misteri Gacha &amp; Gift dukungan
                    </p>
                  </div>
                </div>
              </div>
            </NinnaCard>
          )}

          <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-3'} gap-3`}>
            {filteredCosmetics.slice(0, visibleLimit).map(renderCosmeticCard)}
          </div>
          {filteredCosmetics.length > visibleLimit && (
            <div className="flex items-center justify-center gap-2 pt-1">
              <NinnaButton
                variant="soft"
                color="success"
                size="sm"
                onClick={() => setVisibleLimit((prev) => prev + 24)}
              >
                <span>
                  Tampilkan Lebih Banyak ({filteredCosmetics.length - visibleLimit} lagi)
                </span>
              </NinnaButton>
              <NinnaButton
                variant="outline"
                color="neutral"
                size="sm"
                onClick={() => setVisibleLimit(filteredCosmetics.length)}
              >
                <span>Lihat Semua</span>
              </NinnaButton>
            </div>
          )}
        </div>
      )}

      {/* =================================================================
       * KATEGORI 6: BINGKAI AVATAR, EFEK PROFIL, NAMEPLATE & TITLE
       * ================================================================= */}
      {activeTab === 'cosmetic' && filteredCosmetics.length > 0 && (
        <div className="space-y-4">
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? '' : 'lg:grid-cols-3'} gap-3`}
          >
            {filteredCosmetics.slice(0, visibleLimit).map(renderCosmeticCard)}
          </div>
          {filteredCosmetics.length > visibleLimit && (
            <div className="flex items-center justify-center gap-2 pt-1">
              <NinnaButton
                variant="soft"
                color="primary"
                size="sm"
                onClick={() => setVisibleLimit((prev) => prev + 24)}
              >
                <span>
                  Tampilkan Lebih Banyak ({filteredCosmetics.length - visibleLimit} lagi)
                </span>
              </NinnaButton>
              <NinnaButton
                variant="outline"
                color="neutral"
                size="sm"
                onClick={() => setVisibleLimit(filteredCosmetics.length)}
              >
                <span>Lihat Semua</span>
              </NinnaButton>
            </div>
          )}
        </div>
      )}

      {/* Modal Peringatan Wajib Login untuk Pengunjung Tamu */}
      <NinnaModal
        open={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        size="md"
        eyebrow={
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-500">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Verifikasi Akun</span>
          </div>
        }
        title="Login Diperlukan"
        subtitle="Masuk ke akun ZonaStream kamu untuk melanjutkan pembelian."
      >
        <div className="space-y-5 py-2 text-center">
          <div className="w-16 h-16 rounded-3xl bg-amber-500/15 border border-amber-500/30 text-amber-400 mx-auto flex items-center justify-center shadow-lg shadow-amber-500/10">
            <Crown className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Belum Masuk ke Akun
            </h3>
            <p className="text-sm text-slate-600 dark:text-gray-300 leading-relaxed px-2">
              Silakan Login atau Daftar akun terlebih dahulu agar paket VIP / Koin otomatis masuk ke akun Anda
            </p>
          </div>
          <div className="pt-2 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                setShowLoginModal(false);
                navigate('/login');
              }}
              className="w-full min-h-[46px] px-5 rounded-xl bg-gradient-to-r from-[#E84A18] to-[#FF6B3D] hover:opacity-95 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md shadow-[#E84A18]/25 transition-all active:scale-[0.98]"
            >
              <span>Masuk / Daftar Akun</span>
            </button>
            <button
              type="button"
              onClick={() => setShowLoginModal(false)}
              className="w-full min-h-[42px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-gray-300 text-xs font-bold transition-colors"
            >
              Nanti Saja
            </button>
          </div>
        </div>
      </NinnaModal>
    </div>
  );
}
