import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../auth.ts';
import { recordCoinLedgerEntry } from '../coins.ts';
import {
  findUserByIdentifier,
  findUserByUid,
  hasEffectivePremiumAccess,
  isFounderAccount,
  sanitizeUser,
  updateUserByUid,
} from '../db.ts';
import { createNotification } from '../notifications.ts';
import {
  DISCORD_COLLECTIBLE_DECORATIONS,
  DISCORD_NAMEPLATES,
  DISCORD_PROFILE_EFFECTS,
} from '../../src/data/discordCollectibles.ts';
import { DISCORD_BADGES } from '../../src/data/discordBadgesData.ts';
import { STAR_RAIL_ITEMS } from '../../src/data/starRailItems.ts';
import { GAME_FUNCTIONAL_ITEMS } from '../../src/data/gameIconsData.ts';

const router = Router();
const userActionLocks = new Set<string>();

export const EPISODE_UNLOCK_COIN_COST = 15;

export interface StoreCosmeticSpec {
  id: string;
  itemName: string;
  kind:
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
  coinPrice: number;
  priceIdr: number;
  frameId?: string;
  profileEffectId?: string;
  nameplateId?: string;
  titleLabel?: string;
  nameColorId?: string;
  badgeLabel?: string;
  collectibleId?: string;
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

  // 4. Koleksi Dekorasi Spesial & Efek Profil (10 item tambahan)
  'deco-sakura-hanami': {
    id: 'deco-sakura-hanami',
    itemName: 'Sakura Hanami Blossom',
    kind: 'frame',
    coinPrice: 190,
    priceIdr: 19000,
    frameId: 'deco-sakura-hanami',
  },
  'deco-sakura-moonlight': {
    id: 'deco-sakura-moonlight',
    itemName: 'Sakura Moonlight Kitsune',
    kind: 'frame',
    coinPrice: 260,
    priceIdr: 26000,
    frameId: 'deco-sakura-moonlight',
  },
  'deco-inferno-phoenix': {
    id: 'deco-inferno-phoenix',
    itemName: 'Inferno Phoenix Blaze',
    kind: 'frame',
    coinPrice: 290,
    priceIdr: 29000,
    frameId: 'deco-inferno-phoenix',
  },
  'deco-inferno-abyss': {
    id: 'deco-inferno-abyss',
    itemName: 'Inferno Magma Abyss',
    kind: 'frame',
    coinPrice: 340,
    priceIdr: 34000,
    frameId: 'deco-inferno-abyss',
  },
  'deco-cyberpunk-glitch': {
    id: 'deco-cyberpunk-glitch',
    itemName: 'Cyberpunk Glitch HUD',
    kind: 'frame',
    coinPrice: 230,
    priceIdr: 23000,
    frameId: 'deco-cyberpunk-glitch',
  },
  'deco-cyberpunk-synth': {
    id: 'deco-cyberpunk-synth',
    itemName: 'Cyberpunk Synthwave Halo',
    kind: 'frame',
    coinPrice: 280,
    priceIdr: 28000,
    frameId: 'deco-cyberpunk-synth',
  },
  'deco-galaxy-nebula': {
    id: 'deco-galaxy-nebula',
    itemName: 'Galaksi Nebula Nova',
    kind: 'frame',
    coinPrice: 360,
    priceIdr: 36000,
    frameId: 'deco-galaxy-nebula',
  },
  'deco-fantasy-arcane': {
    id: 'deco-fantasy-arcane',
    itemName: 'Fantasi Arcane Celestial',
    kind: 'frame',
    coinPrice: 270,
    priceIdr: 27000,
    frameId: 'deco-fantasy-arcane',
  },
  'effect-nebula-nova': {
    id: 'effect-nebula-nova',
    itemName: 'Efek Profil Nebula Nova',
    kind: 'name-color',
    coinPrice: 200,
    priceIdr: 20000,
    nameColorId: 'nebula-nova',
  },
  'effect-inferno-ember': {
    id: 'effect-inferno-ember',
    itemName: 'Efek Profil Inferno Ember',
    kind: 'name-color',
    coinPrice: 180,
    priceIdr: 18000,
    nameColorId: 'inferno-ember',
  },
  ...Object.fromEntries(
    DISCORD_COLLECTIBLE_DECORATIONS.map((item) => [
      item.id,
      {
        id: item.id,
        itemName: item.itemName,
        kind: 'frame' as const,
        coinPrice: item.coinPrice,
        priceIdr: item.priceIdr,
        frameId: item.id,
      },
    ])
  ),
  ...Object.fromEntries(
    DISCORD_PROFILE_EFFECTS.map((eff) => [
      eff.id,
      {
        id: eff.id,
        itemName: eff.itemName,
        kind: 'profile-effect' as const,
        coinPrice: eff.coinPrice,
        priceIdr: eff.priceIdr,
        profileEffectId: eff.id,
      },
    ])
  ),
  ...Object.fromEntries(
    DISCORD_NAMEPLATES.map((np) => [
      np.id,
      {
        id: np.id,
        itemName: np.itemName,
        kind: 'nameplate' as const,
        coinPrice: np.coinPrice,
        priceIdr: np.priceIdr,
        nameplateId: np.id,
      },
    ])
  ),
  ...Object.fromEntries(
    DISCORD_BADGES.map((b) => [
      b.id,
      {
        id: b.id,
        itemName: b.itemName,
        kind: 'badge' as const,
        coinPrice: b.coinPrice,
        priceIdr: b.priceIdr,
        badgeLabel: b.label,
      },
    ])
  ),
  ...Object.fromEntries(
    STAR_RAIL_ITEMS.map((s) => [
      s.id,
      {
        id: s.id,
        itemName: s.itemName,
        kind: 'collectible' as const,
        coinPrice: s.coinPrice,
        priceIdr: s.priceIdr,
        collectibleId: s.id,
      },
    ])
  ),
  ...Object.fromEntries(
    GAME_FUNCTIONAL_ITEMS.map((g) => [
      g.id,
      {
        id: g.id,
        itemName: g.itemName,
        kind: g.kind as any,
        coinPrice: g.coinPrice,
        priceIdr: g.priceIdr,
        collectibleId: g.id,
      },
    ])
  ),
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
      ownedProfileEffects: pub.ownedProfileEffects || [],
      ownedNameplates: pub.ownedNameplates || [],
      activeBorder: pub.activeBorder || 'classic',
      activeTitle: pub.activeTitle || '',
      activeNameColor: pub.activeNameColor || '',
      activeProfileEffect: pub.activeProfileEffect || '',
      activeNameplate: pub.activeNameplate || '',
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

    if (
      spec.kind === 'profile-effect' &&
      spec.profileEffectId &&
      pub.ownedProfileEffects?.includes(spec.profileEffectId)
    ) {
      return res.status(409).json({ ok: false, error: 'Efek profil ini sudah ada di Inventaris kamu.' });
    }
    if (
      spec.kind === 'nameplate' &&
      spec.nameplateId &&
      pub.ownedNameplates?.includes(spec.nameplateId)
    ) {
      return res.status(409).json({ ok: false, error: 'Nameplate ini sudah ada di Inventaris kamu.' });
    }
    if (spec.kind === 'badge' && spec.badgeLabel && pub.ownedBadges?.includes(spec.badgeLabel)) {
      return res.status(409).json({ ok: false, error: 'Lencana ini sudah kamu miliki.' });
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
      const profileEffects = new Set(
        Array.isArray(current.ownedProfileEffects) ? current.ownedProfileEffects : []
      );
      const nameplates = new Set(
        Array.isArray(current.ownedNameplates) ? current.ownedNameplates : []
      );
      const stickerPacks = new Set(
        Array.isArray(current.ownedStickerPacks) ? current.ownedStickerPacks : []
      );
      const badges = new Set(Array.isArray(current.ownedBadges) ? current.ownedBadges : []);
      const collectibles = new Set(
        Array.isArray(current.ownedCollectibles) ? current.ownedCollectibles : []
      );

      if (spec.frameId) frames.add(spec.frameId);
      if (spec.titleLabel) titles.add(spec.titleLabel);
      if (spec.nameColorId) colors.add(spec.nameColorId);
      if (spec.profileEffectId) profileEffects.add(spec.profileEffectId);
      if (spec.nameplateId) nameplates.add(spec.nameplateId);
      if (spec.stickerPackId) stickerPacks.add(spec.stickerPackId);
      if (spec.badgeLabel) badges.add(spec.badgeLabel);
      if (spec.collectibleId) collectibles.add(spec.collectibleId);

      return {
        ...current,
        coins: nextCoins,
        totalCoinsSpent: nextSpent,
        ownedFrames: Array.from(frames),
        ownedTitles: Array.from(titles),
        ownedNameColors: Array.from(colors),
        ownedProfileEffects: Array.from(profileEffects),
        ownedNameplates: Array.from(nameplates),
        ownedStickerPacks: Array.from(stickerPacks),
        ownedBadges: Array.from(badges),
        ownedCollectibles: Array.from(collectibles),
        ...(spec.frameId ? { activeBorder: spec.frameId } : {}),
        ...(spec.titleLabel ? { activeTitle: spec.titleLabel } : {}),
        ...(spec.nameColorId ? { activeNameColor: spec.nameColorId } : {}),
        ...(spec.profileEffectId ? { activeProfileEffect: spec.profileEffectId } : {}),
        ...(spec.nameplateId ? { activeNameplate: spec.nameplateId } : {}),
        ...(spec.badgeLabel ? { activeBadge: spec.badgeLabel } : {}),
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

  if (kind === 'profile-effect') {
    if (value && !isFounder && !pub.ownedProfileEffects?.includes(value)) {
      return res.status(403).json({ ok: false, error: 'Efek profil ini belum kamu miliki.' });
    }
    const updated = await updateUserByUid(uid, (current) => ({
      ...current,
      activeProfileEffect: value,
    }));
    return res.json({ ok: true, user: updated ? sanitizeUser(updated) : pub });
  }

  if (kind === 'nameplate') {
    if (value && !isFounder && !pub.ownedNameplates?.includes(value)) {
      return res.status(403).json({ ok: false, error: 'Nameplate ini belum kamu miliki.' });
    }
    const updated = await updateUserByUid(uid, (current) => ({
      ...current,
      activeNameplate: value,
    }));
    return res.json({ ok: true, user: updated ? sanitizeUser(updated) : pub });
  }

  if (kind === 'badge') {
    const isSpecialDefault =
      value === 'Member' ||
      value === 'Verified VIP' ||
      value === 'Verified Founder' ||
      !value;
    if (value && !isSpecialDefault && !isFounder && !pub.ownedBadges?.includes(value)) {
      return res.status(403).json({ ok: false, error: 'Lencana ini belum kamu miliki.' });
    }
    const safeBadge = value || (hasVip ? 'Verified VIP' : 'Member');
    const updated = await updateUserByUid(uid, (current) => ({
      ...current,
      activeBadge: safeBadge,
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

// POST /api/store/use-rename-ticket — Redeem 1 rename ticket to change display name and/or username
router.post('/use-rename-ticket', requireAuth, async (req: AuthenticatedRequest, res) => {
  const uid = req.authUser!.uid;
  const rawName = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 40) : '';
  const rawUsername =
    typeof req.body?.username === 'string' ? req.body.username.trim().slice(0, 24) : '';

  if (!rawName && !rawUsername) {
    return res.status(400).json({ ok: false, error: 'Isi nama tampilan atau username baru.' });
  }
  if (rawName && rawName.length < 2) {
    return res.status(400).json({ ok: false, error: 'Nama tampilan minimal 2 karakter.' });
  }
  if (rawUsername && !/^[a-zA-Z0-9_.-]{3,24}$/.test(rawUsername)) {
    return res.status(400).json({
      ok: false,
      error: 'Username harus 3–24 karakter (huruf, angka, titik, garis bawah, atau strip).',
    });
  }

  const job = withLock(`rename:${uid}`, async () => {
    const existing = await findUserByUid(uid);
    if (!existing) return res.status(404).json({ ok: false, error: 'Akun tidak ditemukan.' });

    const isFounder = isFounderAccount(existing);
    const ticketCount = Math.max(0, Math.floor(Number(existing.renameTickets ?? 0)));
    if (!isFounder && ticketCount <= 0) {
      return res.status(400).json({
        ok: false,
        error: 'Kamu belum memiliki Tiket Ganti Username / Nama Tampilan. Beli di Toko terlebih dahulu.',
      });
    }

    if (
      !isFounder &&
      (rawName.toLowerCase() === 'verzonfounder' || rawUsername.toLowerCase() === 'verzonfounder')
    ) {
      return res.status(403).json({ ok: false, error: 'Nama ini khusus untuk Founder.' });
    }

    const nextName = rawName || existing.name;
    const nextUsername = rawUsername ? rawUsername.toLowerCase() : existing.username;

    if (nextName === existing.name && nextUsername === existing.username) {
      return res.status(400).json({ ok: false, error: 'Tidak ada perubahan nama atau username.' });
    }

    if (nextUsername !== existing.username) {
      const taken = await findUserByIdentifier(nextUsername);
      if (taken && taken.uid !== uid) {
        return res.status(409).json({ ok: false, error: 'Username tersebut sudah dipakai akun lain.' });
      }
    }

    const updated = await updateUserByUid(uid, (current) => ({
      ...current,
      name: nextName,
      username: nextUsername,
      renameTickets: isFounder
        ? Math.max(0, Math.floor(Number(current.renameTickets ?? 0)))
        : Math.max(0, Math.floor(Number(current.renameTickets ?? 0)) - 1),
    }));

    return res.json({
      ok: true,
      message: `Identitas diperbarui menjadi ${nextName} (@${nextUsername})!`,
      user: updated ? sanitizeUser(updated) : sanitizeUser(existing),
    });
  });

  if (!job) {
    return res.status(429).json({ ok: false, error: 'Perubahan nama sebelumnya masih diproses.' });
  }
  return job;
});

// POST /api/store/unlock-episode — Spend Coins or 1 VIP Episode Ticket to permanently unlock an episode
router.post('/unlock-episode', requireAuth, async (req: AuthenticatedRequest, res) => {
  const uid = req.authUser!.uid;
  const episodeId = String(req.body?.episodeId || '').trim().slice(0, 160);
  const episodeTitle = String(req.body?.episodeTitle || 'Episode').trim().slice(0, 100);
  const useTicket = Boolean(req.body?.useTicket);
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

    const availableTickets = Math.max(0, Math.floor(Number(pub.vipEpisodeTickets ?? 0)));
    if (useTicket) {
      if (availableTickets <= 0) {
        return res.status(400).json({
          ok: false,
          error: 'Kamu belum memiliki Tiket Buka 1 Episode VIP Gratis.',
        });
      }
      const updated = await updateUserByUid(uid, (current) => {
        const unlocked = new Set(Array.isArray(current.unlockedEpisodes) ? current.unlockedEpisodes : []);
        unlocked.add(episodeId);
        return {
          ...current,
          vipEpisodeTickets: Math.max(0, Math.floor(Number(current.vipEpisodeTickets ?? 0)) - 1),
          unlockedEpisodes: Array.from(unlocked),
        };
      });
      return res.json({
        ok: true,
        usedTicket: true,
        message: `${episodeTitle} berhasil dibuka permanen menggunakan Tiket VIP!`,
        cost: 0,
        user: updated ? sanitizeUser(updated) : pub,
      });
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
