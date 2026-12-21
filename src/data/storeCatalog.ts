import {
  DISCORD_COLLECTIBLE_DECORATIONS,
  DISCORD_NAMEPLATES,
  DISCORD_PROFILE_EFFECTS,
  STORE_COLLECTION_BANNERS,
  STORE_THEME_FILTERS,
  getCollectibleDecorationById,
  getNameplateById,
  getProfileEffectById,
  type StoreCollectionBanner,
  type StoreThemeCategory,
} from './discordCollectibles';
import { DISCORD_BADGES, type DiscordBadgeSpec } from './discordBadgesData';
import { STAR_RAIL_ITEMS, type StarRailItemSpec } from './starRailItems';
import { GAME_FUNCTIONAL_ITEMS, type FunctionalStoreItemSpec } from './gameIconsData';

export {
  DISCORD_COLLECTIBLE_DECORATIONS,
  DISCORD_NAMEPLATES,
  DISCORD_PROFILE_EFFECTS,
  STORE_COLLECTION_BANNERS,
  STORE_THEME_FILTERS,
  getCollectibleDecorationById,
  getNameplateById,
  getProfileEffectById,
  DISCORD_BADGES,
  STAR_RAIL_ITEMS,
  GAME_FUNCTIONAL_ITEMS,
  type StoreCollectionBanner,
  type StoreThemeCategory,
  type DiscordBadgeSpec,
  type StarRailItemSpec,
  type FunctionalStoreItemSpec,
};

export const EPISODE_UNLOCK_COIN_COST = 15;

export type StoreCategory =
  | 'all'
  | 'vip'
  | 'coins'
  | 'badges'
  | 'collectibles'
  | 'cosmetic'
  | 'utility';

export type CosmeticSubFilter =
  | 'all'
  | 'badge'
  | 'collectible'
  | 'utility'
  | 'frame'
  | 'deco'
  | 'profile-effect'
  | 'nameplate'
  | 'title'
  | 'name-color'
  | 'ticket';

export type CosmeticItemKind =
  | 'frame'
  | 'profile-effect'
  | 'nameplate'
  | 'title'
  | 'name-color'
  | 'badge'
  | 'collectible'
  | 'ticket-adfree'
  | 'ticket-offline'
  | 'ticket-vip-ep'
  | 'ticket-rename'
  | 'sticker-pack'
  | 'mystery-box'
  | 'treasure-chest'
  | 'potion-exp'
  | 'gift-sword'
  | 'gift-crown'
  | 'gift-elixir';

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

export type ItemRarity = 'rare' | 'epic' | 'legendary' | 'mythic';

export interface RarityMeta {
  id: ItemRarity;
  label: string;
  labelClass: string;
  stageBorderClass: string;
  stageBgStyle: string;
  stageExtraClass?: string;
}

export const RARITY_META: Record<ItemRarity, RarityMeta> = {
  rare: {
    id: 'rare',
    label: 'Rare',
    labelClass: 'text-sky-400',
    stageBorderClass: 'border-sky-500/35 shadow-[0_0_16px_rgba(56,189,248,0.12)]',
    stageBgStyle:
      'radial-gradient(circle at 50% 35%, rgba(56,189,248,0.18), rgba(13,15,20,0.92) 74%)',
  },
  epic: {
    id: 'epic',
    label: 'Epic',
    labelClass: 'text-purple-400',
    stageBorderClass: 'border-purple-500/40 shadow-[0_0_18px_rgba(168,85,247,0.16)]',
    stageBgStyle:
      'radial-gradient(circle at 50% 35%, rgba(168,85,247,0.2), rgba(13,15,20,0.92) 74%)',
  },
  legendary: {
    id: 'legendary',
    label: 'Legendary',
    labelClass: 'text-amber-400',
    stageBorderClass: 'border-amber-400/45 shadow-[0_0_20px_rgba(251,191,36,0.18)]',
    stageBgStyle:
      'radial-gradient(circle at 50% 35%, rgba(251,191,36,0.2), rgba(15,14,12,0.93) 74%)',
  },
  mythic: {
    id: 'mythic',
    label: 'Mythic',
    labelClass: 'text-rose-400',
    stageBorderClass: 'border-rose-500/50',
    stageBgStyle:
      'radial-gradient(circle at 50% 35%, rgba(244,63,94,0.24), rgba(168,85,247,0.1) 45%, rgba(13,14,18,0.94) 78%)',
    stageExtraClass: 'rarity-mythic-stage',
  },
};

export interface CosmeticStoreItem {
  id: string;
  itemName: string;
  title: string;
  kind: CosmeticItemKind;
  subCategory:
    | 'frame'
    | 'deco'
    | 'profile-effect'
    | 'nameplate'
    | 'title'
    | 'ticket'
    | 'badge'
    | 'collectible'
    | 'utility';
  rarity: ItemRarity;
  priceIdr: number;
  coinPrice: number;
  badge?: string;
  badgeColor?: 'primary' | 'secondary' | 'warning' | 'success' | 'info' | 'accent';
  description: string;
  /** Frame decoration ID in AvatarDecoration.tsx */
  frameId?: string;
  /** Profile effect ID in discordCollectibles.ts */
  profileEffectId?: string;
  /** Nameplate ID in discordCollectibles.ts */
  nameplateId?: string;
  /** Optional sharp PNG/APNG asset URL for avatar decoration preview */
  cdnAssetUrl?: string;
  /** Optional preview thumbnail for profile effects */
  previewImageUrl?: string;
  /** Optional store theme grouping */
  themeCategory?: StoreThemeCategory;
  /** Optional collection banner grouping */
  collectionId?: string;
  collectionName?: string;
  /** Custom title label shown on Profile & Comments */
  titleLabel?: string;
  /** Optional icon badge hint shown beside title (e.g., diamond) */
  titleBadgeIcon?: 'diamond' | 'sparkles';
  /** Glowing name color ID granted/equipped with this item */
  nameColorId?: string;
  /** Badge label equipped on Profile & Chat */
  badgeLabel?: string;
  /** SVG or icon identifier */
  iconType?: string;
  /** Glow shadow color */
  glowColor?: string;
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
    description: 'Akses bebas iklan dan rilis tercepat selama 30 hari penuh.',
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
    rarity: 'legendary',
    frameId: 'frame-naga-emas',
    priceIdr: 25000,
    coinPrice: 250,
    badge: 'Animasi',
    badgeColor: 'warning',
    description: 'Bingkai naga emas 3D dengan aura api kaisar.',
    accentHex: '#F59E0B',
  },
  {
    id: 'frame-cyberpunk',
    itemName: 'Frame Cyberpunk',
    title: 'Frame Cyberpunk',
    kind: 'frame',
    subCategory: 'frame',
    rarity: 'epic',
    frameId: 'frame-cyberpunk',
    priceIdr: 22000,
    coinPrice: 220,
    badge: 'Neon HUD',
    badgeColor: 'info',
    description: 'Bingkai neon magenta-cyan dengan garis hologram.',
    accentHex: '#06B6D4',
  },
  {
    id: 'frame-kultivator',
    itemName: 'Frame Kultivator',
    title: 'Frame Kultivator',
    kind: 'frame',
    subCategory: 'frame',
    rarity: 'legendary',
    frameId: 'frame-kultivator',
    priceIdr: 28000,
    coinPrice: 280,
    badge: 'Eksklusif',
    badgeColor: 'accent',
    description: 'Formasi pedang giok & teratai abadi.',
    accentHex: '#10B981',
  },
  {
    id: 'frame-iblis-surgawi',
    itemName: 'Frame Iblis Surgawi',
    title: 'Frame Iblis Surgawi',
    kind: 'frame',
    subCategory: 'frame',
    rarity: 'mythic',
    frameId: 'frame-iblis-surgawi',
    priceIdr: 30000,
    coinPrice: 300,
    badge: 'Mythic',
    badgeColor: 'secondary',
    description: 'Api ungu-merah gelap dengan tanduk energi surgawi.',
    accentHex: '#9333EA',
  },
  {
    id: 'frame-pedang-dewa',
    itemName: 'Frame Pedang Dewa',
    title: 'Frame Pedang Dewa',
    kind: 'frame',
    subCategory: 'frame',
    rarity: 'legendary',
    frameId: 'frame-pedang-dewa',
    priceIdr: 27000,
    coinPrice: 270,
    badge: 'Animasi',
    badgeColor: 'info',
    description: 'Aura bilah pedang langit biru es berputar.',
    accentHex: '#38BDF8',
  },
  {
    id: 'frame-mecha-overdrive',
    itemName: 'Frame Mecha Overdrive',
    title: 'Frame Mecha Overdrive',
    kind: 'frame',
    subCategory: 'frame',
    rarity: 'legendary',
    frameId: 'frame-mecha-overdrive',
    priceIdr: 24000,
    coinPrice: 240,
    badge: 'Mecha HUD',
    badgeColor: 'warning',
    description: 'Bingkai robotik emas-merah dengan indikator HUD.',
    accentHex: '#EF4444',
  },
  {
    id: 'frame-sakura-mistik',
    itemName: 'Frame Sakura Mistik',
    title: 'Frame Sakura Mistik',
    kind: 'frame',
    subCategory: 'frame',
    rarity: 'epic',
    frameId: 'frame-sakura-mistik',
    priceIdr: 18000,
    coinPrice: 180,
    badge: 'Populer',
    badgeColor: 'secondary',
    description: 'Kelopak bunga sakura bercahaya lembut mengorbit.',
    accentHex: '#F472B6',
  },
  {
    id: 'frame-petir-ungu',
    itemName: 'Frame Petir Ungu',
    title: 'Frame Petir Ungu',
    kind: 'frame',
    subCategory: 'frame',
    rarity: 'epic',
    frameId: 'frame-petir-ungu',
    priceIdr: 26000,
    coinPrice: 260,
    badge: 'Elektro',
    badgeColor: 'primary',
    description: 'Kilatan petir elektro ungu dinamis mengelilingi avatar.',
    accentHex: '#A855F7',
  },
  {
    id: 'frame-raja-iblis',
    itemName: 'Frame Raja Iblis',
    title: 'Frame Raja Iblis',
    kind: 'frame',
    subCategory: 'frame',
    rarity: 'mythic',
    frameId: 'frame-raja-iblis',
    priceIdr: 35000,
    coinPrice: 350,
    badge: 'Eksklusif',
    badgeColor: 'warning',
    description: 'Mahkota bayangan hitam-merah dengan aura monarki.',
    accentHex: '#DC2626',
  },

  // =========================================================================
  // 1B. KOLEKSI DEKORASI SPESIAL & EFEK PROFIL (Sakura, Inferno, Cyberpunk, Galaksi, Fantasi)
  // =========================================================================
  {
    id: 'deco-sakura-hanami',
    itemName: 'Sakura Hanami Blossom',
    title: 'Sakura Hanami Blossom',
    kind: 'frame',
    subCategory: 'deco',
    rarity: 'epic',
    frameId: 'deco-sakura-hanami',
    priceIdr: 19000,
    coinPrice: 190,
    badge: 'Dekorasi Spesial',
    badgeColor: 'secondary',
    description: 'Rangkaian bunga sakura musim semi dengan kelopak berterbangan.',
    accentHex: '#F472B6',
  },
  {
    id: 'deco-sakura-moonlight',
    itemName: 'Sakura Moonlight Kitsune',
    title: 'Sakura Moonlight Kitsune',
    kind: 'frame',
    subCategory: 'deco',
    rarity: 'legendary',
    frameId: 'deco-sakura-moonlight',
    priceIdr: 26000,
    coinPrice: 260,
    badge: 'Dekorasi Spesial',
    badgeColor: 'secondary',
    description: 'Telinga kitsune & bulan sabit ungu di bawah cahaya malam.',
    accentHex: '#E879F9',
  },
  {
    id: 'deco-inferno-phoenix',
    itemName: 'Inferno Phoenix Blaze',
    title: 'Inferno Phoenix Blaze',
    kind: 'frame',
    subCategory: 'deco',
    rarity: 'legendary',
    frameId: 'deco-inferno-phoenix',
    priceIdr: 29000,
    coinPrice: 290,
    badge: 'Dekorasi Spesial',
    badgeColor: 'warning',
    description: 'Sayap api phoenix keemasan menyala di sekeliling avatar.',
    accentHex: '#F97316',
  },
  {
    id: 'deco-inferno-abyss',
    itemName: 'Inferno Magma Abyss',
    title: 'Inferno Magma Abyss',
    kind: 'frame',
    subCategory: 'deco',
    rarity: 'mythic',
    frameId: 'deco-inferno-abyss',
    priceIdr: 34000,
    coinPrice: 340,
    badge: 'Mythic',
    badgeColor: 'warning',
    description: 'Cincin obsidian retak dengan bara magma dan tombak neraka.',
    accentHex: '#EF4444',
  },
  {
    id: 'deco-cyberpunk-glitch',
    itemName: 'Cyberpunk Glitch HUD',
    title: 'Cyberpunk Glitch HUD',
    kind: 'frame',
    subCategory: 'deco',
    rarity: 'epic',
    frameId: 'deco-cyberpunk-glitch',
    priceIdr: 23000,
    coinPrice: 230,
    badge: 'Dekorasi Spesial',
    badgeColor: 'info',
    description: 'Bingkai scanline glitch neon cyan-magenta bergaya Night City.',
    accentHex: '#22D3EE',
  },
  {
    id: 'deco-cyberpunk-synth',
    itemName: 'Cyberpunk Synthwave Halo',
    title: 'Cyberpunk Synthwave Halo',
    kind: 'frame',
    subCategory: 'deco',
    rarity: 'legendary',
    frameId: 'deco-cyberpunk-synth',
    priceIdr: 28000,
    coinPrice: 280,
    badge: 'Dekorasi Spesial',
    badgeColor: 'primary',
    description: 'Headset siber neon dengan halo retro synthwave berkilau.',
    accentHex: '#EC4899',
  },
  {
    id: 'deco-galaxy-nebula',
    itemName: 'Galaksi Nebula Nova',
    title: 'Galaksi Nebula Nova',
    kind: 'frame',
    subCategory: 'deco',
    rarity: 'mythic',
    frameId: 'deco-galaxy-nebula',
    priceIdr: 36000,
    coinPrice: 360,
    badge: 'Mythic',
    badgeColor: 'primary',
    description: 'Cincin orbit planet kosmik dengan taburan bintang supernova.',
    accentHex: '#A855F7',
  },
  {
    id: 'deco-fantasy-arcane',
    itemName: 'Fantasi Arcane Celestial',
    title: 'Fantasi Arcane Celestial',
    kind: 'frame',
    subCategory: 'deco',
    rarity: 'legendary',
    frameId: 'deco-fantasy-arcane',
    priceIdr: 27000,
    coinPrice: 270,
    badge: 'Dekorasi Spesial',
    badgeColor: 'info',
    description: 'Lingkaran sihir rune kuno lengkap dengan sayap malaikat.',
    accentHex: '#818CF8',
  },
  {
    id: 'effect-nebula-nova',
    itemName: 'Efek Profil Nebula Nova',
    title: 'Efek Nebula Nova',
    kind: 'name-color',
    subCategory: 'deco',
    rarity: 'mythic',
    nameColorId: 'nebula-nova',
    priceIdr: 20000,
    coinPrice: 200,
    badge: 'Efek Profil',
    badgeColor: 'primary',
    description: 'Aura nama gradasi galaksi ungu-biru bergerak animasi.',
    accentHex: '#C084FC',
  },
  {
    id: 'effect-inferno-ember',
    itemName: 'Efek Profil Inferno Ember',
    title: 'Efek Inferno Ember',
    kind: 'name-color',
    subCategory: 'deco',
    rarity: 'legendary',
    nameColorId: 'inferno-ember',
    priceIdr: 18000,
    coinPrice: 180,
    badge: 'Efek Profil',
    badgeColor: 'warning',
    description: 'Efek nama kilauan bara api emas-merah yang menyala.',
    accentHex: '#F97316',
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
    rarity: 'legendary',
    titleLabel: 'Kaisar Langit',
    nameColorId: 'gold-glow',
    priceIdr: 20000,
    coinPrice: 200,
    badge: 'Nama Emas',
    badgeColor: 'warning',
    description: 'Gelar Kaisar Langit dengan kilauan nama emas.',
    accentHex: '#FBBF24',
  },
  {
    id: 'title-sultan',
    itemName: 'Title Sultan ZonaStream',
    title: 'Sultan ZonaStream',
    kind: 'title',
    subCategory: 'title',
    rarity: 'mythic',
    titleLabel: 'Sultan ZonaStream',
    nameColorId: 'rainbow-neon',
    priceIdr: 40000,
    coinPrice: 400,
    badge: 'Pelangi Neon',
    badgeColor: 'secondary',
    description: 'Gelar Sultan dengan gradasi nama pelangi animasi.',
    accentHex: '#EC4899',
  },
  {
    id: 'title-pendekar-abadi',
    itemName: 'Title Pendekar Abadi',
    title: 'Pendekar Abadi',
    kind: 'title',
    subCategory: 'title',
    rarity: 'rare',
    titleLabel: 'Pendekar Abadi',
    nameColorId: 'jade-glow',
    priceIdr: 15000,
    coinPrice: 150,
    badge: 'Giok Hijau',
    badgeColor: 'accent',
    description: 'Gelar Pendekar Abadi dengan warna nama giok hijau.',
    accentHex: '#10B981',
  },
  {
    id: 'title-wibu-sepuh',
    itemName: 'Title Wibu Sepuh',
    title: 'Wibu Sepuh',
    kind: 'title',
    subCategory: 'title',
    rarity: 'rare',
    titleLabel: 'Wibu Sepuh',
    nameColorId: 'electric-blue',
    priceIdr: 12000,
    coinPrice: 120,
    badge: 'Biru Elektrik',
    badgeColor: 'info',
    description: 'Gelar Wibu Sepuh dengan warna nama biru elektrik.',
    accentHex: '#38BDF8',
  },
  {
    id: 'title-top-supporter',
    itemName: 'Title Top Supporter',
    title: 'Top Supporter',
    kind: 'title',
    subCategory: 'title',
    rarity: 'legendary',
    titleLabel: 'Top Supporter',
    titleBadgeIcon: 'diamond',
    nameColorId: 'diamond-glow',
    priceIdr: 30000,
    coinPrice: 300,
    badge: 'Lencana Berlian',
    badgeColor: 'primary',
    description: 'Gelar Top Supporter beserta lencana berlian kristal.',
    accentHex: '#67E8F9',
  },
  {
    id: 'title-pemburu-donghua',
    itemName: 'Title Pemburu Donghua',
    title: 'Pemburu Donghua',
    kind: 'title',
    subCategory: 'title',
    rarity: 'epic',
    titleLabel: 'Pemburu Donghua',
    nameColorId: 'fire-red',
    priceIdr: 15000,
    coinPrice: 150,
    badge: 'Merah Api',
    badgeColor: 'warning',
    description: 'Gelar Pemburu Donghua dengan warna nama merah api.',
    accentHex: '#F97316',
  },
  {
    id: 'color-aurora',
    itemName: 'Warna Nama Aurora Cyan',
    title: 'Aurora Cyan',
    kind: 'name-color',
    subCategory: 'title',
    rarity: 'rare',
    nameColorId: 'aurora-glow',
    priceIdr: 12000,
    coinPrice: 120,
    badge: 'Warna Nama',
    badgeColor: 'info',
    description: 'Efek nama gradasi cyan-biru bercahaya.',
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
    rarity: 'rare',
    durationHours: 24,
    priceIdr: 5000,
    coinPrice: 50,
    badge: 'Sekali Pakai',
    badgeColor: 'success',
    description: 'Nonton tanpa iklan pre-roll selama 24 jam.',
    accentHex: '#22C55E',
    consumable: true,
  },
  {
    id: 'ticket-vip-ep',
    itemName: 'Tiket Buka 1 Episode VIP Gratis',
    title: 'Tiket Buka 1 Episode VIP',
    kind: 'ticket-vip-ep',
    subCategory: 'ticket',
    rarity: 'epic',
    priceIdr: 3000,
    coinPrice: 30,
    badge: 'Sekali Pakai',
    badgeColor: 'warning',
    description: 'Buka kunci permanen 1 episode VIP pilihanmu.',
    accentHex: '#F59E0B',
    consumable: true,
  },
  {
    id: 'ticket-rename',
    itemName: 'Tiket Ganti Username / Nama Tampilan',
    title: 'Tiket Ganti Nama',
    kind: 'ticket-rename',
    subCategory: 'ticket',
    rarity: 'rare',
    priceIdr: 10000,
    coinPrice: 100,
    badge: 'Sekali Pakai',
    badgeColor: 'info',
    description: 'Ubah username atau nama tampilan di Pengaturan.',
    accentHex: '#38BDF8',
    consumable: true,
  },
  {
    id: 'card-sticker-zonechat',
    itemName: 'Kartu Stiker Chat Eksklusif ZoneChat',
    title: 'Stiker Eksklusif ZoneChat',
    kind: 'sticker-pack',
    subCategory: 'ticket',
    rarity: 'epic',
    stickerPackId: 'zonechat-vip-pack',
    priceIdr: 15000,
    coinPrice: 150,
    badge: 'Permanen',
    badgeColor: 'primary',
    description: 'Buka paket stiker animasi eksklusif di ZoneChat.',
    accentHex: '#8B5CF6',
  },
  {
    id: 'ticket-offline-24h',
    itemName: 'Tiket Download Offline 24 Jam',
    title: 'Tiket Download Offline 24 Jam',
    kind: 'ticket-offline',
    subCategory: 'ticket',
    rarity: 'rare',
    durationHours: 24,
    priceIdr: 4000,
    coinPrice: 40,
    badge: 'Sekali Pakai',
    badgeColor: 'secondary',
    description: 'Simpan & tonton episode secara offline 24 jam.',
    accentHex: '#EC4899',
    consumable: true,
  },
  // =========================================================================
  // 4. KOLEKSI DEKORASI AVATAR RESMI (DISCORD COLLECTIBLES ARCHIVE)
  // =========================================================================
  ...DISCORD_COLLECTIBLE_DECORATIONS.map(
    (item): CosmeticStoreItem => ({
      id: item.id,
      itemName: item.itemName,
      title: item.itemName,
      kind: 'frame',
      subCategory: 'deco',
      rarity: item.rarity,
      priceIdr: item.priceIdr,
      coinPrice: item.coinPrice,
      badge: item.collectionName,
      badgeColor: 'primary',
      description: item.summary,
      frameId: item.id,
      cdnAssetUrl: item.cdnAssetUrl,
      themeCategory: item.themeCategory,
      collectionId: item.collectionId,
      collectionName: item.collectionName,
      accentHex: item.accentColor,
    })
  ),
  // =========================================================================
  // 5. EFEK PROFIL ANIMASI (PROFILE EFFECTS)
  // =========================================================================
  ...DISCORD_PROFILE_EFFECTS.map(
    (eff): CosmeticStoreItem => ({
      id: eff.id,
      itemName: eff.itemName,
      title: eff.itemName,
      kind: 'profile-effect',
      subCategory: 'profile-effect',
      rarity: eff.rarity,
      priceIdr: eff.priceIdr,
      coinPrice: eff.coinPrice,
      badge: eff.collectionName,
      badgeColor: 'accent',
      description: eff.summary,
      profileEffectId: eff.id,
      previewImageUrl: eff.thumbnailPreviewSrc || eff.reducedMotionSrc || eff.staticFrameSrc,
      themeCategory: eff.themeCategory,
      collectionId: eff.collectionId,
      collectionName: eff.collectionName,
      accentHex: eff.accentColor,
    })
  ),
  // =========================================================================
  // 6. NAMEPLATE TEMATIK
  // =========================================================================
  ...DISCORD_NAMEPLATES.map(
    (np): CosmeticStoreItem => ({
      id: np.id,
      itemName: np.itemName,
      title: np.itemName,
      kind: 'nameplate',
      subCategory: 'nameplate',
      rarity: np.rarity,
      priceIdr: np.priceIdr,
      coinPrice: np.coinPrice,
      badge: np.collectionName || 'Nameplate',
      badgeColor: 'info',
      description: np.summary,
      nameplateId: np.id,
      themeCategory: np.themeCategory,
      collectionId: np.collectionId,
      collectionName: np.collectionName,
      accentHex: np.accentColor,
    })
  ),
  // =========================================================================
  // 7. LENCANA PROFIL EKSKLUSIF (DISCORD BADGES ARCHIVE)
  // =========================================================================
  ...DISCORD_BADGES.map(
    (b): CosmeticStoreItem => ({
      id: b.id,
      itemName: b.itemName,
      title: b.label,
      kind: 'badge',
      subCategory: 'badge',
      rarity: b.rarity,
      priceIdr: b.priceIdr,
      coinPrice: b.coinPrice,
      badge: b.categoryLabel,
      badgeColor: 'accent',
      description: b.description,
      badgeLabel: b.label,
      accentHex: b.accentHex,
      glowColor: b.glowColor,
      iconType: b.svgType,
    })
  ),
  // =========================================================================
  // 8. KOLEKSI ITEM ANIME & GACHA (STAR RAIL RESOURCE ARCHIVE)
  // =========================================================================
  ...STAR_RAIL_ITEMS.map(
    (s): CosmeticStoreItem => ({
      id: s.id,
      itemName: s.itemName,
      title: s.title,
      kind: 'collectible',
      subCategory: 'collectible',
      rarity: s.rarity,
      priceIdr: s.priceIdr,
      coinPrice: s.coinPrice,
      badge: s.categoryLabel,
      badgeColor: 'warning',
      description: s.description,
      accentHex: s.accentHex,
      glowColor: s.glowColor,
      iconType: s.iconType,
    })
  ),
  // =========================================================================
  // 9. ITEM FUNGSIONAL, TIKET & GIFT EPISODE (GAME ICONS NET)
  // =========================================================================
  ...GAME_FUNCTIONAL_ITEMS.map(
    (g): CosmeticStoreItem => ({
      id: g.id,
      itemName: g.itemName,
      title: g.title,
      kind: g.kind as any,
      subCategory: 'utility',
      rarity: g.rarity,
      priceIdr: g.priceIdr,
      coinPrice: g.coinPrice,
      badge: g.badge,
      badgeColor: g.badgeColor,
      description: g.description,
      consumable: g.consumable,
      accentHex: g.accentHex,
      glowColor: g.glowColor,
      iconType: g.svgIcon,
    })
  ),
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
    className: 'text-gold-shimmer font-black',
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
    className: 'text-diamond-shimmer font-black',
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
  'nebula-nova': {
    id: 'nebula-nova',
    label: 'Nebula Nova',
    className: 'text-nebula-nova font-black',
    previewHex: '#C084FC',
  },
  'inferno-ember': {
    id: 'inferno-ember',
    label: 'Inferno Ember',
    className: 'text-inferno-ember font-black',
    previewHex: '#F97316',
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
