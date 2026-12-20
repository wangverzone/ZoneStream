export interface DokuPackage {
  id:
    | 'vip-30d'
    | 'vip-60d'
    | 'vip-365d'
    | 'coins-100'
    | 'coins-500'
    | 'coins-1500'
    | 'bundle-starter'
    | 'bundle-collector'
    | 'bundle-booster';
  itemName: string;
  title: string;
  badge?: string;
  priceIdr: number;
  description: string;
  perks: string[];
  kind: 'vip' | 'coins' | 'bundle';
}

export const DOKU_PACKAGES: DokuPackage[] = [
  {
    id: 'vip-30d',
    itemName: 'VIP 30 Hari',
    title: 'VIP 30 Hari',
    priceIdr: 15000,
    description: 'Status VIP penuh selama 30 hari aktif.',
    perks: [
      'Bebas iklan pre-roll & banner',
      '2x EXP harian & bonus +300 EXP',
      'Lencana Verified & emoji VIP',
    ],
    kind: 'vip',
  },
  {
    id: 'vip-60d',
    itemName: 'VIP Pro 60 Hari',
    title: 'VIP Pro 60 Hari',
    badge: 'Populer',
    priceIdr: 20000,
    description: 'Paket terlaris 60 hari penuh bebas iklan.',
    perks: [
      'Bebas iklan 60 hari penuh',
      'Bonus langsung +500 EXP & 2x EXP',
      'Lencana Verified & akses penuh VIP',
    ],
    kind: 'vip',
  },
  {
    id: 'vip-365d',
    itemName: 'VIP Immortal 365 Hari',
    title: 'VIP 1 Tahun',
    badge: 'Hemat',
    priceIdr: 30000,
    description: 'Akses VIP 365 hari penuh tanpa jeda.',
    perks: [
      'Bebas iklan sepanjang tahun',
      'Bonus langsung +1.000 EXP',
      'Prioritas fitur & emoji eksklusif',
    ],
    kind: 'vip',
  },
  {
    id: 'coins-100',
    itemName: '100 Koin ZoneStream',
    title: '100 Koin',
    priceIdr: 10000,
    description: 'Top up cepat untuk gift & item komunitas.',
    perks: [
      'Langsung masuk ke dompet koin',
      'Bisa dipakai untuk gift & dekorasi',
      'Tidak ada masa kedaluwarsa koin',
    ],
    kind: 'coins',
  },
  {
    id: 'coins-500',
    itemName: '500 Koin ZoneStream',
    title: '500 Koin',
    badge: 'Hemat 10%',
    priceIdr: 45000,
    description: 'Paket hemat untuk member aktif & kolektor.',
    perks: [
      'Lebih hemat Rp 5.000 dibanding satuan',
      'Cocok untuk bagi hadiah ke teman',
      'Masuk otomatis saat lunas',
    ],
    kind: 'coins',
  },
  {
    id: 'coins-1500',
    itemName: '1.500 Koin ZoneStream',
    title: '1.500 Koin',
    badge: 'Hemat 20%',
    priceIdr: 120000,
    description: 'Paket koin terbesar untuk Sultan komunitas.',
    perks: [
      'Lebih hemat Rp 30.000 dibanding satuan',
      'Cukup untuk banyak gift VIP ke teman',
      'Masuk otomatis saat lunas',
    ],
    kind: 'coins',
  },
  {
    id: 'bundle-starter',
    itemName: 'Starter Pack Sultan',
    title: 'Starter Pack Sultan',
    badge: 'Terlaris',
    priceIdr: 25000,
    description: 'VIP + Koin + Border Gold sekaligus!',
    perks: [
      'VIP 30 Hari + Verified badge',
      'Bonus 300 Koin + 500 EXP',
      'Langsung aktifkan Border Gold',
    ],
    kind: 'bundle',
  },
  {
    id: 'bundle-collector',
    itemName: 'Bundle Kolektor Frame',
    title: 'Kolektor Frame',
    badge: 'Eksklusif',
    priceIdr: 35000,
    description: 'Frame Diamond + Lencana Royal Patron.',
    perks: [
      'Border Diamond + badge Royal Patron',
      'Bonus 500 Koin langsung masuk',
      'Bonus +750 EXP ke akun',
    ],
    kind: 'bundle',
  },
  {
    id: 'bundle-booster',
    itemName: 'Booster EXP & Like',
    title: 'Booster EXP & Like',
    badge: 'Instan',
    priceIdr: 12000,
    description: 'Naik level & karisma profil super cepat.',
    perks: [
      'Bonus langsung +1.500 EXP',
      '+250 Like / Karisma profil',
      'Bonus tambahan +50 Koin',
    ],
    kind: 'bundle',
  },
];

export interface SavedDokuOrder {
  orderId: string;
  amount: number;
  itemName: string;
  customerName: string;
  customerEmail: string;
  paymentUrl: string;
  createdAt: string;
  status: 'pending' | 'success' | 'failed';
}

const LAST_ORDER_STORAGE_KEY = 'zonestream_doku_last_order_v1';

export function formatIdr(amount: number): string {
  return `Rp ${Math.max(0, Math.round(amount)).toLocaleString('id-ID')}`;
}

export function generateDokuOrderId(pkgId: string): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ZS-${pkgId.toUpperCase().replace(/[^A-Z0-9]/g, '')}-${ts}-${rand}`;
}

export function saveLastDokuOrder(order: SavedDokuOrder): void {
  try {
    localStorage.setItem(LAST_ORDER_STORAGE_KEY, JSON.stringify(order));
  } catch {
    // Ignore storage quota errors
  }
}

export function readLastDokuOrder(): SavedDokuOrder | null {
  try {
    const raw = localStorage.getItem(LAST_ORDER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedDokuOrder;
    if (!parsed || typeof parsed.orderId !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function updateLastDokuOrderStatus(status: 'pending' | 'success' | 'failed'): void {
  const existing = readLastDokuOrder();
  if (!existing) return;
  saveLastDokuOrder({ ...existing, status });
}
