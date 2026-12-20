import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../auth.ts';
import { recordCoinLedgerEntry } from '../coins.ts';
import {
  findUserByUid,
  hasEffectivePremiumAccess,
  isFounderAccount,
  sanitizeUser,
  updateUserByUid,
} from '../db.ts';
import { createNotification } from '../notifications.ts';

const router = Router();
const userActionLocks = new Set<string>();

export const EPISODE_UNLOCK_COIN_COST = 15;

export interface StoreCosmeticSpec {
  id: string;
  itemName: string;
  kind:
    | 'frame'
    | 'title'
    | 'name-color'
    | 'ticket-adfree'
    | 'ticket-offline'
    | 'ticket-vip-ep'
    | 'ticket-rename'
    | 'sticker-pack';
  coinPrice: number;
  priceIdr: number;
  frameId?: string;
  titleLabel?: string;
  nameColorId?: string;
  stickerPackId?: string;
  durationHours?: number;
}

export const STORE_COSMETIC_SPECS: Record<string, StoreCosmeticSpec> = {
  // 1. Bingkai Avatar (9 item)
  'frame-naga-emas': {
    id: 'frame-naga-emas',
    itemName: 'Frame Naga Emas',
    kind: 'frame',
    coinPrice: 250,
    priceIdr: 25000,
    frameId: 'frame-naga-emas',
  },
  'frame-cyberpunk': {
    id: 'frame-cyberpunk',
    itemName: 'Frame Cyberpunk',
    kind: 'frame',
    coinPrice: 220,
    priceIdr: 22000,
    frameId: 'frame-cyberpunk',
  },
  'frame-kultivator': {
    id: 'frame-kultivator',
    itemName: 'Frame Kultivator',
    kind: 'frame',
    coinPrice: 280,
    priceIdr: 28000,
    frameId: 'frame-kultivator',
  },
  'frame-iblis-surgawi': {
    id: 'frame-iblis-surgawi',
    itemName: 'Frame Iblis Surgawi',
    kind: 'frame',
    coinPrice: 300,
    priceIdr: 30000,
    frameId: 'frame-iblis-surgawi',
  },
  'frame-pedang-dewa': {
    id: 'frame-pedang-dewa',
    itemName: 'Frame Pedang Dewa',
    kind: 'frame',
    coinPrice: 270,
    priceIdr: 27000,
    frameId: 'frame-pedang-dewa',
  },
  'frame-mecha-overdrive': {
    id: 'frame-mecha-overdrive',
    itemName: 'Frame Mecha Overdrive',
    kind: 'frame',
    coinPrice: 240,
    priceIdr: 24000,
    frameId: 'frame-mecha-overdrive',
  },
  'frame-sakura-mistik': {
    id: 'frame-sakura-mistik',
    itemName: 'Frame Sakura Mistik',
    kind: 'frame',
    coinPrice: 180,
    priceIdr: 18000,
    frameId: 'frame-sakura-mistik',
  },
  'frame-petir-ungu': {
    id: 'frame-petir-ungu',
    itemName: 'Frame Petir Ungu',
    kind: 'frame',
    coinPrice: 260,
    priceIdr: 26000,
    frameId: 'frame-petir-ungu',
  },
  'frame-raja-iblis': {
    id: 'frame-raja-iblis',
    itemName: 'Frame Raja Iblis',
    kind: 'frame',
    coinPrice: 350,
    priceIdr: 35000,
    frameId: 'frame-raja-iblis',
  },

  // 2. Title Khusus & Warna Nama Bercahaya (7 item)
  'title-kaisar-langit': {
    id: 'title-kaisar-langit',
    itemName: 'Title Kaisar Langit',
    kind: 'title',
    coinPrice: 200,
    priceIdr: 20000,
    titleLabel: 'Kaisar Langit',
    nameColorId: 'gold-glow',
  },
  'title-sultan': {
    id: 'title-sultan',
    itemName: 'Title Sultan ZonaStream',
    kind: 'title',
    coinPrice: 400,
    priceIdr: 40000,
    titleLabel: 'Sultan ZonaStream',
    nameColorId: 'rainbow-neon',
  },
  'title-pendekar-abadi': {
    id: 'title-pendekar-abadi',
    itemName: 'Title Pendekar Abadi',
    kind: 'title',
    coinPrice: 150,
    priceIdr: 15000,
    titleLabel: 'Pendekar Abadi',
    nameColorId: 'jade-glow',
  },
  'title-wibu-sepuh': {
    id: 'title-wibu-sepuh',
    itemName: 'Title Wibu Sepuh',
    kind: 'title',
    coinPrice: 120,
    priceIdr: 12000,
    titleLabel: 'Wibu Sepuh',
    nameColorId: 'electric-blue',
  },
  'title-top-supporter': {
    id: 'title-top-supporter',
    itemName: 'Title Top Supporter',
    kind: 'title',
    coinPrice: 300,
    priceIdr: 30000,
    titleLabel: 'Top Supporter',
    nameColorId: 'diamond-glow',
  },
  'title-pemburu-donghua': {
    id: 'title-pemburu-donghua',
    itemName: 'Title Pemburu Donghua',
    kind: 'title',
    coinPrice: 150,
    priceIdr: 15000,
    titleLabel: 'Pemburu Donghua',
    nameColorId: 'fire-red',
  },
  'color-aurora': {
    id: 'color-aurora',
    itemName: 'Warna Nama Aurora Cyan',
    kind: 'name-color',
    coinPrice: 120,
    priceIdr: 12000,
    nameColorId: 'aurora-glow',
  },

  // 3. Tiket & Item Fungsional (5 item)
  'ticket-adfree-24h': {
    id: 'ticket-adfree-24h',
    itemName: 'Tiket Bebas Iklan 24 Jam',
    kind: 'ticket-adfree',
    coinPrice: 50,
    priceIdr: 5000,
    durationHours: 24,
  },
  'ticket-vip-ep': {
    id: 'ticket-vip-ep',
    itemName: 'Tiket Buka 1 Episode VIP Gratis',
    kind: 'ticket-vip-ep',
    coinPrice: 30,
    priceIdr: 3000,
  },
  'ticket-rename': {
    id: 'ticket-rename',
    itemName: 'Tiket Ganti Username / Nama Tampilan',
    kind: 'ticket-rename',
    coinPrice: 100,
    priceIdr: 10000,
  },
  'card-sticker-zonechat': {
    id: 'card-sticker-zonechat',
    itemName: 'Kartu Stiker Chat Eksklusif ZoneChat',
    kind: 'sticker-pack',
    coinPrice: 150,
    priceIdr: 15000,
    stickerPackId: 'zonechat-vip-pack',
  },
  'ticket-offline-24h': {
    id: 'ticket-offline-24h',
    itemName: 'Tiket Download Offline 24 Jam',
    kind: 'ticket-offline',
    coinPrice: 40,
    priceIdr: 4000,
    durationHours: 24,
  },
};

function withLock<T>(key: string, fn: () => Promise<T>): Promise<T> | null {
  if (userActionLocks.has(key)) return null;
  userActionLocks.add(key);
  return fn().finally(() => {
    userActionLocks.delete(key);
  });
}

// GET /api/store/inventory — Returns current user's inventory snapshot
router.get('/inventory', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = await findUserByUid(req.authUser!.uid);
  if (!user) return res.status(404).json({ ok: false, error: 'Akun tidak ditemukan.' });
  const pub = sanitizeUser(user);
  return res.json({
    ok: true,
    inventory: {
      coins: pub.coins || 0,
      isPremium: Boolean(pub.isPremium),
      premiumPlan: pub.premiumPlan || '',
      premiumExpiryDate: pub.premiumExpiryDate || '',
      ownedFrames: pub.ownedFrames || [],
      ownedTitles: pub.ownedTitles || [],
      ownedNameColors: pub.ownedNameColors || [],
      activeBorder: pub.activeBorder || 'classic',
      activeTitle: pub.activeTitle || '',
      activeNameColor: pub.activeNameColor || '',
      unlockedEpisodes: pub.unlockedEpisodes || [],
      adFreeTickets: pub.adFreeTickets || 0,
      offlineTickets: pub.offlineTickets || 0,
      vipEpisodeTickets: pub.vipEpisodeTickets || 0,
      renameTickets: pub.renameTickets || 0,
      ownedStickerPacks: pub.ownedStickerPacks || [],
      adFreePassUntil: pub.adFreePassUntil || '',
      offlinePassUntil: pub.offlinePassUntil || '',
    },
  });
});

// POST /api/store/buy-with-coins — Buy cosmetic item or consumable ticket using Koin
router.post('/buy-with-coins', requireAuth, async (req: AuthenticatedRequest, res) => {
  const uid = req.authUser!.uid;
  const itemId = String(req.body?.itemId || '').trim().toLowerCase();
  const spec = STORE_COSMETIC_SPECS[itemId];
  if (!spec) {
    return res.status(400).json({ ok: false, error: 'Item toko tidak ditemukan.' });
  }

  const job = withLock(`store:${uid}`, async () => {
    const existing = await findUserByUid(uid);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Akun tidak ditemukan.' });
    }
    const pub = sanitizeUser(existing);

    // Prevent double-buying non-consumable items already owned
    if (spec.kind === 'frame' && spec.frameId && pub.ownedFrames?.includes(spec.frameId)) {
      return res.status(409).json({ ok: false, error: 'Bingkai ini sudah ada di Inventaris kamu.' });
    }
    if (spec.kind === 'title' && spec.titleLabel && pub.ownedTitles?.includes(spec.titleLabel)) {
      return res.status(409).json({ ok: false, error: 'Title ini sudah ada di Inventaris kamu.' });
    }
    if (
      spec.kind === 'name-color' &&
      spec.nameColorId &&
      pub.ownedNameColors?.includes(spec.nameColorId)
    ) {
      return res.status(409).json({ ok: false, error: 'Warna nama ini sudah kamu miliki.' });
    }
    if (
      spec.kind === 'sticker-pack' &&
      spec.stickerPackId &&
      pub.ownedStickerPacks?.includes(spec.stickerPackId)
    ) {
      return res.status(409).json({ ok: false, error: 'Paket stiker ini sudah aktif di akun kamu.' });
    }

    const currentCoins = Math.max(0, Math.floor(Number(pub.coins ?? 0)));
    if (currentCoins < spec.coinPrice) {
      return res.status(400).json({
        ok: false,
        error: `Saldo Koin tidak cukup. Butuh ${spec.coinPrice} Koin, saldo kamu ${currentCoins} Koin.`,
      });
    }

    let balanceAfter = currentCoins - spec.coinPrice;
    const updated = await updateUserByUid(uid, (current) => {
      const curCoins = Math.max(0, Math.floor(Number(current.coins ?? 0)));
      const nextCoins = Math.max(0, curCoins - spec.coinPrice);
      balanceAfter = nextCoins;
      const nextSpent = Math.max(0, Math.floor(Number(current.totalCoinsSpent ?? 0))) + spec.coinPrice;

      const frames = new Set(Array.isArray(current.ownedFrames) ? current.ownedFrames : []);
      const titles = new Set(Array.isArray(current.ownedTitles) ? current.ownedTitles : []);
      const colors = new Set(Array.isArray(current.ownedNameColors) ? current.ownedNameColors : []);
      const stickerPacks = new Set(
        Array.isArray(current.ownedStickerPacks) ? current.ownedStickerPacks : []
      );

      if (spec.frameId) frames.add(spec.frameId);
      if (spec.titleLabel) titles.add(spec.titleLabel);
      if (spec.nameColorId) colors.add(spec.nameColorId);
      if (spec.stickerPackId) stickerPacks.add(spec.stickerPackId);

      return {
        ...current,
        coins: nextCoins,
        totalCoinsSpent: nextSpent,
        ownedFrames: Array.from(frames),
        ownedTitles: Array.from(titles),
        ownedNameColors: Array.from(colors),
        ownedStickerPacks: Array.from(stickerPacks),
        ...(spec.frameId ? { activeBorder: spec.frameId } : {}),
        ...(spec.titleLabel ? { activeTitle: spec.titleLabel } : {}),
        ...(spec.nameColorId ? { activeNameColor: spec.nameColorId } : {}),
        ...(spec.kind === 'ticket-adfree'
          ? { adFreeTickets: Math.max(0, Number(current.adFreeTickets ?? 0)) + 1 }
          : {}),
        ...(spec.kind === 'ticket-offline'
          ? { offlineTickets: Math.max(0, Number(current.offlineTickets ?? 0)) + 1 }
          : {}),
        ...(spec.kind === 'ticket-vip-ep'
          ? { vipEpisodeTickets: Math.max(0, Number(current.vipEpisodeTickets ?? 0)) + 1 }
          : {}),
        ...(spec.kind === 'ticket-rename'
          ? { renameTickets: Math.max(0, Number(current.renameTickets ?? 0)) + 1 }
          : {}),
      };
    });

    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Gagal memperbarui akun.' });
    }

    void recordCoinLedgerEntry({
      uid,
      type: 'store_purchase',
      amount: -spec.coinPrice,
      balanceAfter,
      packageId: spec.id,
      note: `Beli ${spec.itemName} di Toko ZoneStream`,
    });

    void createNotification({
      uid,
      type: 'system',
      title: `Berhasil Membeli ${spec.itemName}`,
      message: `${spec.coinPrice} Koin digunakan. Item telah ditambahkan ke Inventaris Saya.`,
      link: '/profile?tab=inventory',
    });

    return res.json({
      ok: true,
      message: `${spec.itemName} berhasil dibeli & masuk ke Inventaris!`,
      user: sanitizeUser(updated),
    });
  });

  if (!job) {
    return res.status(429).json({ ok: false, error: 'Transaksi sebelumnya masih diproses.' });
  }
  return job;
});

// POST /api/store/equip — Equip or unequip owned Frame, Title, or Glowing Name Color
router.post('/equip', requireAuth, async (req: AuthenticatedRequest, res) => {
  const uid = req.authUser!.uid;
  const kind = String(req.body?.kind || '').trim().toLowerCase();
  const value = String(req.body?.value || '').trim();

  const existing = await findUserByUid(uid);
  if (!existing) return res.status(404).json({ ok: false, error: 'Akun tidak ditemukan.' });

  const pub = sanitizeUser(existing);
  const isFounder = isFounderAccount(existing);
  const hasVip = hasEffectivePremiumAccess(existing);

  if (kind === 'frame') {
    if (value && value !== 'none' && value !== 'classic') {
      const allowed =
        isFounder ||
        hasVip ||
        pub.ownedFrames?.includes(value) ||
        pub.unlockedStreakFrames?.includes(value);
      if (!allowed) {
        return res.status(403).json({ ok: false, error: 'Bingkai avatar ini belum kamu miliki.' });
      }
    }
    const updated = await updateUserByUid(uid, (current) => ({
      ...current,
      activeBorder: value || 'classic',
    }));
    return res.json({ ok: true, user: updated ? sanitizeUser(updated) : pub });
  }

  if (kind === 'title') {
    if (value && !isFounder && !pub.ownedTitles?.includes(value)) {
      return res.status(403).json({ ok: false, error: 'Title ini belum kamu miliki.' });
    }
    const updated = await updateUserByUid(uid, (current) => ({
      ...current,
      activeTitle: value,
    }));
    return res.json({ ok: true, user: updated ? sanitizeUser(updated) : pub });
  }

  if (kind === 'name-color') {
    if (value && !isFounder && !pub.ownedNameColors?.includes(value)) {
      return res.status(403).json({ ok: false, error: 'Warna nama ini belum kamu miliki.' });
    }
    const updated = await updateUserByUid(uid, (current) => ({
      ...current,
      activeNameColor: value,
    }));
    return res.json({ ok: true, user: updated ? sanitizeUser(updated) : pub });
  }

  return res.status(400).json({ ok: false, error: 'Jenis item tidak valid.' });
});

// POST /api/store/use-ticket — Activate consumable 24h Ad-Free or Offline Download ticket
router.post('/use-ticket', requireAuth, async (req: AuthenticatedRequest, res) => {
  const uid = req.authUser!.uid;
  const ticketType = String(req.body?.ticketType || '').trim().toLowerCase();
  if (ticketType !== 'adfree' && ticketType !== 'offline') {
    return res.status(400).json({ ok: false, error: 'Jenis tiket tidak valid.' });
  }

  const job = withLock(`ticket:${uid}`, async () => {
    const existing = await findUserByUid(uid);
    if (!existing) return res.status(404).json({ ok: false, error: 'Akun tidak ditemukan.' });

    const field = ticketType === 'offline' ? 'offlineTickets' : 'adFreeTickets';
    const passField = ticketType === 'offline' ? 'offlinePassUntil' : 'adFreePassUntil';
    const count = Math.max(0, Math.floor(Number(existing[field] ?? 0)));
    if (count <= 0) {
      return res.status(400).json({
        ok: false,
        error:
          ticketType === 'offline'
            ? 'Kamu belum memiliki Tiket Download Offline 24 Jam.'
            : 'Kamu belum memiliki Tiket Bebas Iklan 24 Jam.',
      });
    }

    const nowMs = Date.now();
    const curUntilMs = existing[passField] ? new Date(String(existing[passField])).getTime() : 0;
    const baseMs = curUntilMs > nowMs ? curUntilMs : nowMs;
    const nextUntilIso = new Date(baseMs + 24 * 60 * 60 * 1000).toISOString();

    const updated = await updateUserByUid(uid, (current) => ({
      ...current,
      [field]: Math.max(0, Math.floor(Number(current[field] ?? 0)) - 1),
      [passField]: nextUntilIso,
    }));

    return res.json({
      ok: true,
      message:
        ticketType === 'offline'
          ? 'Tiket Download Offline aktif selama +24 Jam!'
          : 'Tiket Bebas Iklan aktif selama +24 Jam!',
      activeUntil: nextUntilIso,
      user: updated ? sanitizeUser(updated) : null,
    });
  });

  if (!job) {
    return res.status(429).json({ ok: false, error: 'Aktivasi tiket sebelumnya masih diproses.' });
  }
  return job;
});

// POST /api/store/unlock-episode — Spend Coins to permanently unlock a single episode
router.post('/unlock-episode', requireAuth, async (req: AuthenticatedRequest, res) => {
  const uid = req.authUser!.uid;
  const episodeId = String(req.body?.episodeId || '').trim().slice(0, 160);
  const episodeTitle = String(req.body?.episodeTitle || 'Episode').trim().slice(0, 100);
  if (!episodeId) {
    return res.status(400).json({ ok: false, error: 'episodeId wajib diisi.' });
  }

  const job = withLock(`unlock:${uid}`, async () => {
    const existing = await findUserByUid(uid);
    if (!existing) return res.status(404).json({ ok: false, error: 'Akun tidak ditemukan.' });
    const pub = sanitizeUser(existing);

    if (pub.isPremium || isFounderAccount(existing)) {
      return res.json({ ok: true, alreadyUnlocked: true, user: pub });
    }
    if (pub.unlockedEpisodes?.includes(episodeId)) {
      return res.json({ ok: true, alreadyUnlocked: true, user: pub });
    }

    const curCoins = Math.max(0, Math.floor(Number(pub.coins ?? 0)));
    if (curCoins < EPISODE_UNLOCK_COIN_COST) {
      return res.status(400).json({
        ok: false,
        error: `Koin tidak cukup. Butuh ${EPISODE_UNLOCK_COIN_COST} Koin untuk membuka episode ini (saldo: ${curCoins} Koin).`,
      });
    }

    let balanceAfter = curCoins - EPISODE_UNLOCK_COIN_COST;
    const updated = await updateUserByUid(uid, (current) => {
      const nextCoins = Math.max(0, Math.floor(Number(current.coins ?? 0)) - EPISODE_UNLOCK_COIN_COST);
      balanceAfter = nextCoins;
      const unlocked = new Set(Array.isArray(current.unlockedEpisodes) ? current.unlockedEpisodes : []);
      unlocked.add(episodeId);
      return {
        ...current,
        coins: nextCoins,
        totalCoinsSpent: Math.max(0, Math.floor(Number(current.totalCoinsSpent ?? 0))) + EPISODE_UNLOCK_COIN_COST,
        unlockedEpisodes: Array.from(unlocked),
      };
    });

    void recordCoinLedgerEntry({
      uid,
      type: 'episode_unlock',
      amount: -EPISODE_UNLOCK_COIN_COST,
      balanceAfter,
      note: `Buka kunci ${episodeTitle}`,
    });

    return res.json({
      ok: true,
      message: `${episodeTitle} berhasil dibuka permanen!`,
      cost: EPISODE_UNLOCK_COIN_COST,
      user: updated ? sanitizeUser(updated) : pub,
    });
  });

  if (!job) {
    return res.status(429).json({ ok: false, error: 'Proses buka episode sebelumnya belum selesai.' });
  }
  return job;
});

export default router;
