export const EPISODE_UNLOCK_COIN_COST = 15;

export type StoreCategory = 'all' | 'vip' | 'coins' | 'cosmetic';
export type CosmeticSubFilter = 'all' | 'frame' | 'title' | 'name-color' | 'ticket';
export type CosmeticItemKind =
  | 'frame'
  | 'title'
  | 'name-color'
  | 'ticket-adfree'
  | 'ticket-offline'
  | 'ticket-vip-ep'
  | 'ticket-rename'
  | 'sticker-pack';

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
  subCategory: 'frame' | 'title' | 'ticket';
  priceIdr: number;
  coinPrice: number;
  badge?: string;
  badgeColor?: 'primary' | 'secondary' | 'warning' | 'success' | 'info' | 'accent';
  description: string;
  /** Frame decoration ID in AvatarDecoration.tsx */
  frameId?: string;
  /** Custom title label shown on Profile & Comments */
  titleLabel?: string;
  /** Optional icon badge hint shown beside title (e.g., diamond) */
  titleBadgeIcon?: 'diamond' | 'sparkles';
  /** Glowing name color ID granted/equipped with this item */
  nameColorId?: string;
  /** Duration in hours for consumable tickets */
  durationHours?: number;
  /** Sticker pack identifier unlocked for ZoneChat */
  stickerPackId?: string;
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
  // =========================================================================
  // 1. BINGKAI AVATAR (9 item — 3 klasik + 6 animasi baru)
  // =========================================================================
  {
    id: 'frame-naga-emas',
    itemName: 'Frame Naga Emas',
    title: 'Frame Naga Emas',
    kind: 'frame',
    subCategory: 'frame',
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
    subCategory: 'frame',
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
    subCategory: 'frame',
    frameId: 'frame-kultivator',
    priceIdr: 28000,
    coinPrice: 280,
    badge: 'Eksklusif',
    badgeColor: 'accent',
    description: 'Formasi pedang giok & teratai abadi untuk para pendekar donghua.',
    accentHex: '#10B981',
  },
  {
    id: 'frame-iblis-surgawi',
    itemName: 'Frame Iblis Surgawi',
    title: 'Frame Iblis Surgawi',
    kind: 'frame',
    subCategory: 'frame',
    frameId: 'frame-iblis-surgawi',
    priceIdr: 30000,
    coinPrice: 300,
    badge: 'Mythic',
    badgeColor: 'secondary',
    description: 'Api ungu-merah gelap menyala dengan tanduk energi surgawi beranimasi.',
    accentHex: '#9333EA',
  },
  {
    id: 'frame-pedang-dewa',
    itemName: 'Frame Pedang Dewa',
    title: 'Frame Pedang Dewa',
    kind: 'frame',
    subCategory: 'frame',
    frameId: 'frame-pedang-dewa',
    priceIdr: 27000,
    coinPrice: 270,
    badge: 'Animasi',
    badgeColor: 'info',
    description: 'Aura bilah pedang langit biru es berputar tajam mengelilingi avatar.',
    accentHex: '#38BDF8',
  },
  {
    id: 'frame-mecha-overdrive',
    itemName: 'Frame Mecha Overdrive',
    title: 'Frame Mecha Overdrive',
    kind: 'frame',
    subCategory: 'frame',
    frameId: 'frame-mecha-overdrive',
    priceIdr: 24000,
    coinPrice: 240,
    badge: 'Mecha HUD',
    badgeColor: 'warning',
    description: 'Bingkai robotik emas-merah lengkap dengan indikator HUD taktis berputar.',
    accentHex: '#EF4444',
  },
  {
    id: 'frame-sakura-mistik',
    itemName: 'Frame Sakura Mistik',
    title: 'Frame Sakura Mistik',
    kind: 'frame',
    subCategory: 'frame',
    frameId: 'frame-sakura-mistik',
    priceIdr: 18000,
    coinPrice: 180,
    badge: 'Populer',
    badgeColor: 'secondary',
    description: 'Kelopak bunga sakura merah muda bercahaya lembut melayang mengorbit.',
    accentHex: '#F472B6',
  },
  {
    id: 'frame-petir-ungu',
    itemName: 'Frame Petir Ungu',
    title: 'Frame Petir Ungu',
    kind: 'frame',
    subCategory: 'frame',
    frameId: 'frame-petir-ungu',
    priceIdr: 26000,
    coinPrice: 260,
    badge: 'Elektro',
    badgeColor: 'primary',
    description: 'Kilatan petir elektro ungu berkedip dinamis di sekeliling foto profil.',
    accentHex: '#A855F7',
  },
  {
    id: 'frame-raja-iblis',
    itemName: 'Frame Raja Iblis',
    title: 'Frame Raja Iblis',
    kind: 'frame',
    subCategory: 'frame',
    frameId: 'frame-raja-iblis',
    priceIdr: 35000,
    coinPrice: 350,
    badge: 'Eksklusif',
    badgeColor: 'warning',
    description: 'Mahkota bayangan hitam-merah eksklusif dengan aura darah monarki.',
    accentHex: '#DC2626',
  },

  // =========================================================================
  // 2. TITLE KHUSUS & WARNA NAMA BERCAHAYA (7 item)
  // =========================================================================
  {
    id: 'title-kaisar-langit',
    itemName: 'Title Kaisar Langit',
    title: 'Kaisar Langit',
    kind: 'title',
    subCategory: 'title',
    titleLabel: 'Kaisar Langit',
    nameColorId: 'gold-glow',
    priceIdr: 20000,
    coinPrice: 200,
    badge: 'Nama Emas',
    badgeColor: 'warning',
    description: 'Gelar "Kaisar Langit" + warna nama emas bercahaya di Profil & Komentar.',
    accentHex: '#FBBF24',
  },
  {
    id: 'title-sultan',
    itemName: 'Title Sultan ZonaStream',
    title: 'Sultan ZonaStream',
    kind: 'title',
    subCategory: 'title',
    titleLabel: 'Sultan ZonaStream',
    nameColorId: 'rainbow-neon',
    priceIdr: 40000,
    coinPrice: 400,
    badge: 'Pelangi Neon',
    badgeColor: 'secondary',
    description: 'Gelar "Sultan ZonaStream" + efek nama pelangi neon bergerak di Profil & Komentar.',
    accentHex: '#EC4899',
  },
  {
    id: 'title-pendekar-abadi',
    itemName: 'Title Pendekar Abadi',
    title: 'Pendekar Abadi',
    kind: 'title',
    subCategory: 'title',
    titleLabel: 'Pendekar Abadi',
    nameColorId: 'jade-glow',
    priceIdr: 15000,
    coinPrice: 150,
    badge: 'Giok Hijau',
    badgeColor: 'accent',
    description: 'Gelar "Pendekar Abadi" + warna nama giok hijau bercahaya elegan.',
    accentHex: '#10B981',
  },
  {
    id: 'title-wibu-sepuh',
    itemName: 'Title Wibu Sepuh',
    title: 'Wibu Sepuh',
    kind: 'title',
    subCategory: 'title',
    titleLabel: 'Wibu Sepuh',
    nameColorId: 'electric-blue',
    priceIdr: 12000,
    coinPrice: 120,
    badge: 'Biru Elektrik',
    badgeColor: 'info',
    description: 'Gelar legendaris "Wibu Sepuh" + warna nama biru elektrik menyala.',
    accentHex: '#38BDF8',
  },
  {
    id: 'title-top-supporter',
    itemName: 'Title Top Supporter',
    title: 'Top Supporter',
    kind: 'title',
    subCategory: 'title',
    titleLabel: 'Top Supporter',
    titleBadgeIcon: 'diamond',
    nameColorId: 'diamond-glow',
    priceIdr: 30000,
    coinPrice: 300,
    badge: 'Lencana Berlian',
    badgeColor: 'primary',
    description: 'Gelar "Top Supporter" dilengkapi lencana berlian berkilau di Profil & Komentar.',
    accentHex: '#67E8F9',
  },
  {
    id: 'title-pemburu-donghua',
    itemName: 'Title Pemburu Donghua',
    title: 'Pemburu Donghua',
    kind: 'title',
    subCategory: 'title',
    titleLabel: 'Pemburu Donghua',
    nameColorId: 'fire-red',
    priceIdr: 15000,
    coinPrice: 150,
    badge: 'Merah Api',
    badgeColor: 'warning',
    description: 'Gelar "Pemburu Donghua" + warna nama merah api membara.',
    accentHex: '#F97316',
  },
  {
    id: 'color-aurora',
    itemName: 'Warna Nama Aurora Cyan',
    title: 'Aurora Cyan',
    kind: 'name-color',
    subCategory: 'title',
    nameColorId: 'aurora-glow',
    priceIdr: 12000,
    coinPrice: 120,
    badge: 'Warna Nama',
    badgeColor: 'info',
    description: 'Efek teks nama gradasi cyan-biru bercahaya untuk Profil & kolom komentar.',
    accentHex: '#22D3EE',
  },

  // =========================================================================
  // 3. TIKET & ITEM FUNGSIONAL (5 item)
  // =========================================================================
  {
    id: 'ticket-adfree-24h',
    itemName: 'Tiket Bebas Iklan 24 Jam',
    title: 'Tiket Bebas Iklan 24 Jam',
    kind: 'ticket-adfree',
    subCategory: 'ticket',
    durationHours: 24,
    priceIdr: 5000,
    coinPrice: 50,
    badge: 'Sekali Pakai',
    badgeColor: 'success',
    description: 'Matikan seluruh iklan pre-roll selama 24 jam penuh tanpa langganan VIP.',
    accentHex: '#22C55E',
    consumable: true,
  },
  {
    id: 'ticket-vip-ep',
    itemName: 'Tiket Buka 1 Episode VIP Gratis',
    title: 'Tiket Buka 1 Episode VIP',
    kind: 'ticket-vip-ep',
    subCategory: 'ticket',
    priceIdr: 3000,
    coinPrice: 30,
    badge: 'Sekali Pakai',
    badgeColor: 'warning',
    description: 'Buka kunci 1 episode VIP terbaru pilihanmu secara permanen tanpa menunggu.',
    accentHex: '#F59E0B',
    consumable: true,
  },
  {
    id: 'ticket-rename',
    itemName: 'Tiket Ganti Username / Nama Tampilan',
    title: 'Tiket Ganti Nama',
    kind: 'ticket-rename',
    subCategory: 'ticket',
    priceIdr: 10000,
    coinPrice: 100,
    badge: 'Sekali Pakai',
    badgeColor: 'info',
    description: 'Ganti username atau nama tampilan akunmu kapan saja lewat halaman Pengaturan.',
    accentHex: '#38BDF8',
    consumable: true,
  },
  {
    id: 'card-sticker-zonechat',
    itemName: 'Kartu Stiker Chat Eksklusif ZoneChat',
    title: 'Stiker Eksklusif ZoneChat',
    kind: 'sticker-pack',
    subCategory: 'ticket',
    stickerPackId: 'zonechat-vip-pack',
    priceIdr: 15000,
    coinPrice: 150,
    badge: 'Permanen',
    badgeColor: 'primary',
    description: 'Membuka paket stiker animasi eksklusif yang bisa langsung dipakai di ruang obrolan.',
    accentHex: '#8B5CF6',
  },
  {
    id: 'ticket-offline-24h',
    itemName: 'Tiket Download Offline 24 Jam',
    title: 'Tiket Download Offline 24 Jam',
    kind: 'ticket-offline',
    subCategory: 'ticket',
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
    label: 'Emas Bercahaya',
    className: 'text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.7)]',
    previewHex: '#FBBF24',
  },
  'rainbow-neon': {
    id: 'rainbow-neon',
    label: 'Pelangi Neon',
    className: 'text-rainbow-neon font-black',
    previewHex: '#EC4899',
  },
  'jade-glow': {
    id: 'jade-glow',
    label: 'Giok Hijau',
    className: 'text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.75)]',
    previewHex: '#10B981',
  },
  'electric-blue': {
    id: 'electric-blue',
    label: 'Biru Elektrik',
    className: 'text-sky-400 drop-shadow-[0_0_9px_rgba(56,189,248,0.8)]',
    previewHex: '#38BDF8',
  },
  'diamond-glow': {
    id: 'diamond-glow',
    label: 'Berlian Kristal',
    className: 'text-cyan-200 drop-shadow-[0_0_10px_rgba(103,232,249,0.85)]',
    previewHex: '#67E8F9',
  },
  'fire-red': {
    id: 'fire-red',
    label: 'Merah Api',
    className: 'text-orange-400 drop-shadow-[0_0_9px_rgba(239,68,68,0.8)]',
    previewHex: '#EF4444',
  },
  'violet-glow': {
    id: 'violet-glow',
    label: 'Ungu Elektrik',
    className: 'text-violet-300 drop-shadow-[0_0_8px_rgba(167,139,250,0.75)]',
    previewHex: '#A78BFA',
  },
  'aurora-glow': {
    id: 'aurora-glow',
    label: 'Aurora Cyan',
    className: 'text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.7)]',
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
    return 'bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/50';
  }
  if (clean.includes('kaisar')) {
    return 'bg-amber-500/20 text-amber-300 border border-amber-400/50';
  }
  if (clean.includes('pendekar')) {
    return 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50';
  }
  if (clean.includes('wibu')) {
    return 'bg-sky-500/20 text-sky-300 border border-sky-400/50';
  }
  if (clean.includes('supporter')) {
    return 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50';
  }
  if (clean.includes('pemburu')) {
    return 'bg-red-500/20 text-red-300 border border-red-400/50';
  }
  return 'bg-accent/20 text-accent border border-accent/40';
}

export function findCosmeticItemById(id?: string): CosmeticStoreItem | undefined {
  if (!id) return undefined;
  return STORE_COSMETIC_ITEMS.find((item) => item.id === id);
}

export interface StoreRewardMeta {
  kind: 'vip' | 'coins' | 'cosmetic';
  itemName: string;
  coinsAdded: number;
  bonusExp: number;
  durationDays: number;
}

export function resolveStoreRewardMeta(packageIdOrName?: string): StoreRewardMeta {
  const clean = String(packageIdOrName || '').trim().toLowerCase();
  const vip = STORE_VIP_PACKAGES.find(
    (p) => p.id.toLowerCase() === clean || p.itemName.toLowerCase() === clean || p.title.toLowerCase() === clean
  );
  if (vip) {
    return {
      kind: 'vip',
      itemName: vip.itemName,
      coinsAdded: 0,
      bonusExp: vip.bonusExp,
      durationDays: vip.durationDays,
    };
  }
  const coin = STORE_COIN_PACKAGES.find(
    (p) => p.id.toLowerCase() === clean || p.itemName.toLowerCase() === clean || p.title.toLowerCase() === clean
  );
  if (coin) {
    return {
      kind: 'coins',
      itemName: coin.itemName,
      coinsAdded: coin.totalCoins,
      bonusExp: 0,
      durationDays: 0,
    };
  }
  const cos = STORE_COSMETIC_ITEMS.find(
    (p) => p.id.toLowerCase() === clean || p.itemName.toLowerCase() === clean || p.title.toLowerCase() === clean
  );
  if (cos) {
    return {
      kind: 'cosmetic',
      itemName: cos.itemName,
      coinsAdded: 0,
      bonusExp: 0,
      durationDays: 0,
    };
  }
  return {
    kind: 'vip',
    itemName: packageIdOrName || 'Paket VIP / Item ZonaStream',
    coinsAdded: 0,
    bonusExp: 0,
    durationDays: 0,
  };
}
