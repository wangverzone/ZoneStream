// Item Fungsional, Tiket, Kotak Gacha, & Gift Dukungan dari game-icons/icons
// Menghadirkan ikon vektor SVG tajam tanpa border abu-abu kaku

export type FunctionalItemKind =
  | 'ticket-vip-ep'
  | 'ticket-adfree'
  | 'ticket-offline'
  | 'ticket-rename'
  | 'sticker-pack'
  | 'mystery-box'
  | 'treasure-chest'
  | 'potion-exp'
  | 'gift-sword'
  | 'gift-crown'
  | 'gift-elixir';

export type FunctionalItemRarity = 'rare' | 'epic' | 'legendary' | 'mythic';

export interface FunctionalStoreItemSpec {
  id: string;
  itemName: string;
  title: string;
  kind: FunctionalItemKind;
  rarity: FunctionalItemRarity;
  priceIdr: number;
  coinPrice: number;
  badge?: string;
  badgeColor?: 'primary' | 'secondary' | 'warning' | 'success' | 'info' | 'accent';
  description: string;
  consumable: boolean;
  accentHex: string;
  glowColor: string;
  svgIcon: string;
}

export const GAME_FUNCTIONAL_ITEMS: FunctionalStoreItemSpec[] = [
  {
    id: 'ticket-vip-ep',
    itemName: 'Tiket Buka 1 Episode VIP Bebas Kunci',
    title: 'Tiket Episode VIP',
    kind: 'ticket-vip-ep',
    rarity: 'epic',
    priceIdr: 3000,
    coinPrice: 30,
    badge: 'Sekali Pakai',
    badgeColor: 'warning',
    description: 'Buka permanen 1 episode VIP anime atau donghua pilihanmu tanpa harus berlangganan bulanan.',
    consumable: true,
    accentHex: '#F59E0B',
    glowColor: 'rgba(245, 158, 11, 0.45)',
    svgIcon: 'ticket-vip',
  },
  {
    id: 'ticket-adfree-24h',
    itemName: 'Pass Bebas Iklan 24 Jam Penuh',
    title: 'Pass Bebas Iklan 24 Jam',
    kind: 'ticket-adfree',
    rarity: 'rare',
    priceIdr: 5000,
    coinPrice: 50,
    badge: '24 Jam Aktif',
    badgeColor: 'success',
    description: 'Nonton ratusan episode tanpa jeda iklan pre-roll maupun banner selama 24 jam berturut-turut.',
    consumable: true,
    accentHex: '#10B981',
    glowColor: 'rgba(16, 185, 129, 0.45)',
    svgIcon: 'shield-adfree',
  },
  {
    id: 'mystery-gacha-box',
    itemName: 'Kotak Misteri Anime (Gacha Mystery Box)',
    title: 'Kotak Misteri Gacha',
    kind: 'mystery-box',
    rarity: 'legendary',
    priceIdr: 15000,
    coinPrice: 150,
    badge: 'Hadiah Acak',
    badgeColor: 'secondary',
    description: 'Buka peti misteri berhadiah acak: Koin Sultan, Tiket VIP, Lencana Langka, atau Bahan Gacha Astral!',
    consumable: true,
    accentHex: '#A855F7',
    glowColor: 'rgba(168, 85, 247, 0.55)',
    svgIcon: 'mystery-box',
  },
  {
    id: 'treasure-chest-otaku',
    itemName: 'Peti Harta Karun Otaku (Grand Loot)',
    title: 'Peti Harta Karun Otaku',
    kind: 'treasure-chest',
    rarity: 'mythic',
    priceIdr: 35000,
    coinPrice: 350,
    badge: 'Grand Loot',
    badgeColor: 'warning',
    description: 'Peti harta karun berisi limpahan 500+ Koin, Tiket Bebas Iklan, dan Relik Bintang legendaris.',
    consumable: true,
    accentHex: '#EAB308',
    glowColor: 'rgba(234, 179, 8, 0.6)',
    svgIcon: 'treasure-chest',
  },
  {
    id: 'potion-exp-double',
    itemName: 'Ramuan Mana Nonton (2x EXP 24 Jam)',
    title: 'Ramuan 2x EXP Nonton',
    kind: 'potion-exp',
    rarity: 'rare',
    priceIdr: 8000,
    coinPrice: 80,
    badge: 'Booster 24 Jam',
    badgeColor: 'info',
    description: 'Teguk ramuan ajaib ini untuk menggandakan perolehan EXP menonton selama 24 jam dan cepat naik level.',
    consumable: true,
    accentHex: '#06B6D4',
    glowColor: 'rgba(6, 182, 212, 0.45)',
    svgIcon: 'potion-mana',
  },
  {
    id: 'gift-sword-knight',
    itemName: 'Pedang Sovereign Ksatria (Gift Dukungan)',
    title: 'Pedang Sovereign Ksatria',
    kind: 'gift-sword',
    rarity: 'epic',
    priceIdr: 12000,
    coinPrice: 120,
    badge: 'Gift Live',
    badgeColor: 'info',
    description: 'Kirimkan pedang kehormatan di kolom komentar atau room tonton bersama untuk mendukung creator.',
    consumable: false,
    accentHex: '#3B82F6',
    glowColor: 'rgba(59, 130, 246, 0.5)',
    svgIcon: 'sword-knight',
  },
  {
    id: 'gift-crown-emperor',
    itemName: 'Mahkota Kaisar Emas (Gift Dukungan Sultan)',
    title: 'Mahkota Kaisar Emas',
    kind: 'gift-crown',
    rarity: 'mythic',
    priceIdr: 40000,
    coinPrice: 400,
    badge: 'Gift Sultan',
    badgeColor: 'warning',
    description: 'Mahkota bertatahkan rubi untuk memberikan efek karisma +500 dan sorak sorai di ruang tayang.',
    consumable: false,
    accentHex: '#F59E0B',
    glowColor: 'rgba(245, 158, 11, 0.65)',
    svgIcon: 'crown-emperor',
  },
  {
    id: 'gift-elixir-heart',
    itemName: 'Ramuan Elixir Cinta (Gift Karisma)',
    title: 'Ramuan Elixir Cinta',
    kind: 'gift-elixir',
    rarity: 'rare',
    priceIdr: 6000,
    coinPrice: 60,
    badge: 'Gift Populer',
    badgeColor: 'accent',
    description: 'Sebarkan aura kehangatan cinta di chat stream dengan kilauan partikel merah muda.',
    consumable: false,
    accentHex: '#EC4899',
    glowColor: 'rgba(236, 72, 153, 0.45)',
    svgIcon: 'potion-heart',
  },
  {
    id: 'ticket-rename',
    itemName: 'Tiket Ganti Username & Nama Tampilan',
    title: 'Tiket Ganti Nama Akun',
    kind: 'ticket-rename',
    rarity: 'rare',
    priceIdr: 10000,
    coinPrice: 100,
    badge: 'Sekali Pakai',
    badgeColor: 'info',
    description: 'Ganti identitas nama panggilan atau username sesukamu di menu Pengaturan Akun.',
    consumable: true,
    accentHex: '#38BDF8',
    glowColor: 'rgba(56, 189, 248, 0.45)',
    svgIcon: 'quill-parchment',
  },
  {
    id: 'card-sticker-zonechat',
    itemName: 'Kartu Stiker Chat Eksklusif ZoneChat',
    title: 'Paket Stiker ZoneChat',
    kind: 'sticker-pack',
    rarity: 'epic',
    priceIdr: 15000,
    coinPrice: 150,
    badge: 'Permanen',
    badgeColor: 'primary',
    description: 'Akses instan koleksi stiker animasi anime ekspresif di ZoneChat selamanya.',
    consumable: false,
    accentHex: '#8B5CF6',
    glowColor: 'rgba(139, 92, 246, 0.5)',
    svgIcon: 'chat-stickers',
  },
  {
    id: 'ticket-offline-24h',
    itemName: 'Tiket Download Offline 24 Jam',
    title: 'Tiket Download Offline',
    kind: 'ticket-offline',
    rarity: 'rare',
    priceIdr: 4000,
    coinPrice: 40,
    badge: '24 Jam Aktif',
    badgeColor: 'secondary',
    description: 'Unduh episode favorit ke memori perangkat dan tonton di mana saja tanpa kuota internet.',
    consumable: true,
    accentHex: '#EC4899',
    glowColor: 'rgba(236, 72, 153, 0.45)',
    svgIcon: 'download-cloud',
  },
];

export const GAME_FUNCTIONAL_MAP = new Map<string, FunctionalStoreItemSpec>();
for (const it of GAME_FUNCTIONAL_ITEMS) {
  GAME_FUNCTIONAL_MAP.set(it.id, it);
}

export function getFunctionalItemById(id?: string): FunctionalStoreItemSpec | undefined {
  if (!id) return undefined;
  return GAME_FUNCTIONAL_MAP.get(id);
}

export const getGameFunctionalItemById = getFunctionalItemById;
