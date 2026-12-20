export const EPISODE_UNLOCK_COIN_COST = 15;

export type StoreCategory = 'vip' | 'coins' | 'cosmetic';
export type CosmeticItemKind = 'frame' | 'title' | 'name-color' | 'ticket-adfree' | 'ticket-offline';

export interface VipStoreItem {
  id: string;
  itemName: string;
  title: string;
  durationDays: number;
  bonusExp: number;
  priceIdr: number;
  badge?: string;
  badgeColor?: 'primary' | 'secondary' | 'warning' | 'success' | 'info' | 'accent';
  description: string;
  perks: string[];
  highlighted?: boolean;
}

export interface CoinPackStoreItem {
  id: string;
  itemName: string;
  title: string;
  baseCoins: number;
  bonusCoins: number;
  totalCoins: number;
  priceIdr: number;
  badge?: string;
  badgeColor?: 'primary' | 'warning' | 'success' | 'info' | 'accent';
  description: string;
}

export interface CosmeticStoreItem {
  id: string;
  itemName: string;
  title: string;
  kind: CosmeticItemKind;
  priceIdr: number;
  coinPrice: number;
  badge?: string;
  badgeColor?: 'primary' | 'secondary' | 'warning' | 'success' | 'info' | 'accent';
  description: string;
  /** Frame decoration ID in AvatarDecoration.tsx */
  frameId?: string;
  /** Custom title label shown on Profile & Comments */
  titleLabel?: string;
  /** Glowing name color ID granted/equipped with this item */
  nameColorId?: string;
  /** Duration in hours for consumable tickets */
  durationHours?: number;
  accentHex: string;
  consumable?: boolean;
}

export const STORE_VIP_PACKAGES: VipStoreItem[] = [
  {
    id: 'vip-3d',
    itemName: 'VIP Harian (3 Hari)',
    title: 'VIP Harian',
    durationDays: 3,
    bonusExp: 100,
    priceIdr: 5000,
    badge: '3 Hari',
    badgeColor: 'info',
    description: 'Coba seluruh akses VIP bebas iklan selama 3 hari.',
    perks: [
      'Bebas Iklan (No Ads) di pemutar video',
      'Early Access episode terbaru & Full HD / 4K',
      'Badge Mahkota VIP di Profil & Komentar',
    ],
  },
  {
    id: 'vip-7d',
    itemName: 'VIP Mingguan (7 Hari)',
    title: 'VIP Mingguan',
    durationDays: 7,
    bonusExp: 200,
    priceIdr: 10000,
    badge: '7 Hari',
    badgeColor: 'accent',
    description: 'Pas untuk maraton donghua & anime sepanjang minggu.',
    perks: [
      'Bebas Iklan (No Ads) penuh 7 hari',
      'Early Access & Kualitas Full HD / 4K',
      'Badge Mahkota VIP + 2x EXP Harian',
    ],
  },
  {
    id: 'vip-30d',
    itemName: 'VIP Bulanan (30 Hari)',
    title: 'VIP Bulanan',
    durationDays: 30,
    bonusExp: 500,
    priceIdr: 15000,
    badge: 'Paling Laris',
    badgeColor: 'warning',
    highlighted: true,
    description: 'Pilihan favorit penonton aktif dengan nilai terbaik.',
    perks: [
      'Bebas Iklan (No Ads) 30 hari penuh',
      'Early Access, Download Offline & Full HD / 4K',
      'Badge Mahkota VIP + Bonus +500 EXP',
    ],
  },
  {
    id: 'vip-365d',
    itemName: 'VIP Tahunan (365 Hari)',
    title: 'VIP Tahunan',
    durationDays: 365,
    bonusExp: 2500,
    priceIdr: 108000,
    badge: 'Hemat 40%',
    badgeColor: 'success',
    description: 'Setahun penuh hiburan tanpa iklan dan akses prioritas.',
    perks: [
      'Bebas Iklan (No Ads) sepanjang 365 hari',
      'Early Access semua rilis & Kualitas 4K Ultra',
      'Badge Mahkota VIP + Bonus +2.500 EXP',
    ],
  },
];

export const STORE_COIN_PACKAGES: CoinPackStoreItem[] = [
  {
    id: 'coins-50',
    itemName: '50 Koin ZoneStream',
    title: '50 Koin',
    baseCoins: 50,
    bonusCoins: 0,
    totalCoins: 50,
    priceIdr: 5000,
    description: 'Cukup untuk membuka 3 episode terbaru satuan.',
  },
  {
    id: 'coins-150',
    itemName: '150 Koin (+10 Bonus)',
    title: '150 Koin',
    baseCoins: 150,
    bonusCoins: 10,
    totalCoins: 160,
    priceIdr: 15000,
    badge: '+10 Bonus',
    badgeColor: 'info',
    description: 'Total 160 Koin untuk buka episode & tiket 24 jam.',
  },
  {
    id: 'coins-500-store',
    itemName: '500 Koin (+50 Bonus)',
    title: '500 Koin',
    baseCoins: 500,
    bonusCoins: 50,
    totalCoins: 550,
    priceIdr: 45000,
    badge: '+50 Bonus',
    badgeColor: 'warning',
    description: 'Total 550 Koin — pas untuk Bingkai Avatar eksklusif.',
  },
  {
    id: 'coins-1200',
    itemName: '1.200 Koin (+150 Bonus)',
    title: '1.200 Koin',
    baseCoins: 1200,
    bonusCoins: 150,
    totalCoins: 1350,
    priceIdr: 100000,
    badge: '+150 Bonus',
    badgeColor: 'success',
    description: 'Total 1.350 Koin — borong semua kosmetik Sultan.',
  },
];

export const STORE_COSMETIC_ITEMS: CosmeticStoreItem[] = [
  {
    id: 'frame-naga-emas',
    itemName: 'Frame Naga Emas',
    title: 'Frame Naga Emas',
    kind: 'frame',
    frameId: 'frame-naga-emas',
    priceIdr: 25000,
    coinPrice: 250,
    badge: 'Animasi',
    badgeColor: 'warning',
    description: 'Bingkai naga emas berkilau 3D dengan aura api kaisar di sekitar avatar.',
    accentHex: '#F59E0B',
  },
  {
    id: 'frame-cyberpunk',
    itemName: 'Frame Cyberpunk',
    title: 'Frame Cyberpunk',
    kind: 'frame',
    frameId: 'frame-cyberpunk',
    priceIdr: 22000,
    coinPrice: 220,
    badge: 'Neon HUD',
    badgeColor: 'info',
    description: 'Bingkai neon magenta-cyan futuristik dengan garis scan hologram.',
    accentHex: '#06B6D4',
  },
  {
    id: 'frame-kultivator',
    itemName: 'Frame Kultivator',
    title: 'Frame Kultivator',
    kind: 'frame',
    frameId: 'frame-kultivator',
    priceIdr: 28000,
    coinPrice: 280,
    badge: 'Eksklusif',
    badgeColor: 'accent',
    description: 'Formasi pedang giok & teratai abadi untuk para pendekar donghua.',
    accentHex: '#10B981',
  },
  {
    id: 'title-sultan',
    itemName: 'Title Sultan ZonaStream',
    title: 'Sultan ZonaStream',
    kind: 'title',
    titleLabel: 'Sultan ZonaStream',
    nameColorId: 'gold-glow',
    priceIdr: 30000,
    coinPrice: 300,
    badge: 'Nama Emas',
    badgeColor: 'warning',
    description: 'Gelar khusus "Sultan ZonaStream" + warna nama emas bercahaya di Profil & Komentar.',
    accentHex: '#FBBF24',
  },
  {
    id: 'title-top-supporter',
    itemName: 'Title Top Supporter',
    title: 'Top Supporter',
    kind: 'title',
    titleLabel: 'Top Supporter',
    nameColorId: 'violet-glow',
    priceIdr: 20000,
    coinPrice: 200,
    badge: 'Nama Neon',
    badgeColor: 'primary',
    description: 'Gelar "Top Supporter" + warna nama ungu elektrik bercahaya di Profil & Komentar.',
    accentHex: '#A78BFA',
  },
  {
    id: 'color-aurora',
    itemName: 'Warna Nama Aurora Cyan',
    title: 'Aurora Cyan',
    kind: 'name-color',
    nameColorId: 'aurora-glow',
    priceIdr: 12000,
    coinPrice: 120,
    badge: 'Warna Nama',
    badgeColor: 'info',
    description: 'Efek teks nama gradasi cyan-biru bercahaya untuk Profil & kolom komentar.',
    accentHex: '#38BDF8',
  },
  {
    id: 'ticket-adfree-24h',
    itemName: 'Tiket Bebas Iklan 24 Jam',
    title: 'Tiket Bebas Iklan 24 Jam',
    kind: 'ticket-adfree',
    durationHours: 24,
    priceIdr: 4000,
    coinPrice: 40,
    badge: 'Sekali Pakai',
    badgeColor: 'success',
    description: 'Matikan seluruh iklan pre-roll selama 24 jam penuh tanpa langganan VIP.',
    accentHex: '#22C55E',
    consumable: true,
  },
  {
    id: 'ticket-offline-24h',
    itemName: 'Tiket Download Offline 24 Jam',
    title: 'Tiket Download Offline 24 Jam',
    kind: 'ticket-offline',
    durationHours: 24,
    priceIdr: 4000,
    coinPrice: 40,
    badge: 'Sekali Pakai',
    badgeColor: 'secondary',
    description: 'Simpan & tonton episode secara offline di perangkat selama 24 jam.',
    accentHex: '#EC4899',
    consumable: true,
  },
];

export interface NameColorMeta {
  id: string;
  label: string;
  className: string;
  previewHex: string;
}

export const GLOWING_NAME_COLORS: Record<string, NameColorMeta> = {
  'gold-glow': {
    id: 'gold-glow',
    label: 'Emas Sultan',
    className:
      'text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.65)]',
    previewHex: '#FBBF24',
  },
  'violet-glow': {
    id: 'violet-glow',
    label: 'Ungu Elektrik',
    className:
      'text-violet-300 drop-shadow-[0_0_8px_rgba(167,139,250,0.75)]',
    previewHex: '#A78BFA',
  },
  'aurora-glow': {
    id: 'aurora-glow',
    label: 'Aurora Cyan',
    className:
      'text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.7)]',
    previewHex: '#22D3EE',
  },
};

export function getNameColorClass(nameColorId?: string): string {
  if (!nameColorId) return '';
  return GLOWING_NAME_COLORS[nameColorId]?.className || '';
}

export function getTitleBadgeClasses(title?: string): string {
  const clean = String(title || '').trim().toLowerCase();
  if (clean.includes('sultan')) {
    return 'bg-amber-500/20 text-amber-300 border border-amber-400/50';
  }
  if (clean.includes('supporter')) {
    return 'bg-primary/20 text-primary border border-primary/45';
  }
  return 'bg-accent/20 text-accent border border-accent/40';
}

export function findCosmeticItemById(id?: string): CosmeticStoreItem | undefined {
  if (!id) return undefined;
  return STORE_COSMETIC_ITEMS.find((item) => item.id === id);
}
