import crypto from 'crypto';
import { Router } from 'express';
import { requireAuth, verifyAuthToken, type AuthenticatedRequest } from '../auth.ts';
import { applyExpAndLevelRewards, recordCoinLedgerEntry } from '../coins.ts';
import {
  connectDB,
  findUserByUid,
  isFounderAccount,
  readFallbackJson,
  sanitizeUser,
  updateUserByUid,
  writeFallbackJson,
} from '../db.ts';
import { TransactionModel, type ITransaction } from '../models/Transaction.ts';
import { createNotification } from '../notifications.ts';

const router = Router();

const TX_FALLBACK_FILE = 'transactions-v1.json';
const fulfillmentLocks = new Set<string>();

export interface CheckoutPackageSpec {
  id: string;
  itemName: string;
  amount: number;
  kind: 'vip' | 'coins' | 'bundle' | 'cosmetic' | 'ticket';
  durationDays: number;
  bonusExp: number;
  coinAmount: number;
  charismaBonus?: number;
  grantBorder?: string;
  grantBadge?: string;
  grantFrameId?: string;
  grantTitle?: string;
  grantNameColorId?: string;
  grantStickerPackId?: string;
  ticketKind?: 'adfree' | 'offline' | 'vip_ep' | 'rename';
  ticketCount?: number;
}

export const CHECKOUT_PACKAGES: CheckoutPackageSpec[] = [
  // Kategori 1: Langganan Premium (VIP)
  {
    id: 'vip-3d',
    itemName: 'VIP Harian (3 Hari)',
    amount: 5000,
    kind: 'vip',
    durationDays: 3,
    bonusExp: 100,
    coinAmount: 0,
  },
  {
    id: 'vip-7d',
    itemName: 'VIP Mingguan (7 Hari)',
    amount: 10000,
    kind: 'vip',
    durationDays: 7,
    bonusExp: 200,
    coinAmount: 0,
  },
  {
    id: 'vip-30d',
    itemName: 'VIP Bulanan (30 Hari)',
    amount: 15000,
    kind: 'vip',
    durationDays: 30,
    bonusExp: 500,
    coinAmount: 0,
  },
  {
    id: 'vip-365d',
    itemName: 'VIP Tahunan (365 Hari)',
    amount: 108000,
    kind: 'vip',
    durationDays: 365,
    bonusExp: 2500,
    coinAmount: 0,
  },
  // Kategori 2: Top Up Koin (dengan Bonus)
  {
    id: 'coins-50',
    itemName: '50 Koin ZoneStream',
    amount: 5000,
    kind: 'coins',
    durationDays: 0,
    bonusExp: 0,
    coinAmount: 50,
  },
  {
    id: 'coins-150',
    itemName: '150 Koin (+10 Bonus)',
    amount: 15000,
    kind: 'coins',
    durationDays: 0,
    bonusExp: 0,
    coinAmount: 160,
  },
  {
    id: 'coins-500-store',
    itemName: '500 Koin (+50 Bonus)',
    amount: 45000,
    kind: 'coins',
    durationDays: 0,
    bonusExp: 0,
    coinAmount: 550,
  },
  {
    id: 'coins-1200',
    itemName: '1.200 Koin (+150 Bonus)',
    amount: 100000,
    kind: 'coins',
    durationDays: 0,
    bonusExp: 0,
    coinAmount: 1350,
  },
  // Kategori 3: Kosmetik, Title, Warna Nama & Tiket 24 Jam
  {
    id: 'frame-naga-emas',
    itemName: 'Frame Naga Emas',
    amount: 25000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 100,
    coinAmount: 0,
    grantFrameId: 'frame-naga-emas',
  },
  {
    id: 'frame-cyberpunk',
    itemName: 'Frame Cyberpunk',
    amount: 22000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 100,
    coinAmount: 0,
    grantFrameId: 'frame-cyberpunk',
  },
  {
    id: 'frame-kultivator',
    itemName: 'Frame Kultivator',
    amount: 28000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 150,
    coinAmount: 0,
    grantFrameId: 'frame-kultivator',
  },
  {
    id: 'frame-iblis-surgawi',
    itemName: 'Frame Iblis Surgawi',
    amount: 30000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 150,
    coinAmount: 0,
    grantFrameId: 'frame-iblis-surgawi',
  },
  {
    id: 'frame-pedang-dewa',
    itemName: 'Frame Pedang Dewa',
    amount: 27000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 120,
    coinAmount: 0,
    grantFrameId: 'frame-pedang-dewa',
  },
  {
    id: 'frame-mecha-overdrive',
    itemName: 'Frame Mecha Overdrive',
    amount: 24000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 100,
    coinAmount: 0,
    grantFrameId: 'frame-mecha-overdrive',
  },
  {
    id: 'frame-sakura-mistik',
    itemName: 'Frame Sakura Mistik',
    amount: 18000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 80,
    coinAmount: 0,
    grantFrameId: 'frame-sakura-mistik',
  },
  {
    id: 'frame-petir-ungu',
    itemName: 'Frame Petir Ungu',
    amount: 26000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 120,
    coinAmount: 0,
    grantFrameId: 'frame-petir-ungu',
  },
  {
    id: 'frame-raja-iblis',
    itemName: 'Frame Raja Iblis',
    amount: 35000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 200,
    coinAmount: 0,
    grantFrameId: 'frame-raja-iblis',
  },
  {
    id: 'title-kaisar-langit',
    itemName: 'Title Kaisar Langit',
    amount: 20000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 100,
    coinAmount: 0,
    grantTitle: 'Kaisar Langit',
    grantNameColorId: 'gold-glow',
  },
  {
    id: 'title-sultan',
    itemName: 'Title Sultan ZonaStream',
    amount: 40000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 200,
    coinAmount: 0,
    grantTitle: 'Sultan ZonaStream',
    grantNameColorId: 'rainbow-neon',
  },
  {
    id: 'title-pendekar-abadi',
    itemName: 'Title Pendekar Abadi',
    amount: 15000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 80,
    coinAmount: 0,
    grantTitle: 'Pendekar Abadi',
    grantNameColorId: 'jade-glow',
  },
  {
    id: 'title-wibu-sepuh',
    itemName: 'Title Wibu Sepuh',
    amount: 12000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 60,
    coinAmount: 0,
    grantTitle: 'Wibu Sepuh',
    grantNameColorId: 'electric-blue',
  },
  {
    id: 'title-top-supporter',
    itemName: 'Title Top Supporter',
    amount: 30000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 150,
    coinAmount: 0,
    grantTitle: 'Top Supporter',
    grantNameColorId: 'diamond-glow',
  },
  {
    id: 'title-pemburu-donghua',
    itemName: 'Title Pemburu Donghua',
    amount: 15000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 80,
    coinAmount: 0,
    grantTitle: 'Pemburu Donghua',
    grantNameColorId: 'fire-red',
  },
  {
    id: 'color-aurora',
    itemName: 'Warna Nama Aurora Cyan',
    amount: 12000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 50,
    coinAmount: 0,
    grantNameColorId: 'aurora-glow',
  },
  {
    id: 'ticket-adfree-24h',
    itemName: 'Tiket Bebas Iklan 24 Jam',
    amount: 5000,
    kind: 'ticket',
    durationDays: 0,
    bonusExp: 0,
    coinAmount: 0,
    ticketKind: 'adfree',
    ticketCount: 1,
  },
  {
    id: 'ticket-vip-ep',
    itemName: 'Tiket Buka 1 Episode VIP Gratis',
    amount: 3000,
    kind: 'ticket',
    durationDays: 0,
    bonusExp: 0,
    coinAmount: 0,
    ticketKind: 'vip_ep',
    ticketCount: 1,
  },
  {
    id: 'ticket-rename',
    itemName: 'Tiket Ganti Username / Nama Tampilan',
    amount: 10000,
    kind: 'ticket',
    durationDays: 0,
    bonusExp: 0,
    coinAmount: 0,
    ticketKind: 'rename',
    ticketCount: 1,
  },
  {
    id: 'card-sticker-zonechat',
    itemName: 'Kartu Stiker Chat Eksklusif ZoneChat',
    amount: 15000,
    kind: 'cosmetic',
    durationDays: 0,
    bonusExp: 100,
    coinAmount: 0,
    grantStickerPackId: 'zonechat-vip-pack',
  },
  {
    id: 'ticket-offline-24h',
    itemName: 'Tiket Download Offline 24 Jam',
    amount: 4000,
    kind: 'ticket',
    durationDays: 0,
    bonusExp: 0,
    coinAmount: 0,
    ticketKind: 'offline',
    ticketCount: 1,
  },
  // Legacy package IDs kept for backward compatibility
  {
    id: 'vip-60d',
    itemName: 'VIP Pro 60 Hari',
    amount: 20000,
    kind: 'vip',
    durationDays: 60,
    bonusExp: 500,
    coinAmount: 0,
  },
  {
    id: 'coins-100',
    itemName: '100 Koin ZoneStream',
    amount: 10000,
    kind: 'coins',
    durationDays: 0,
    bonusExp: 0,
    coinAmount: 100,
  },
  {
    id: 'coins-500',
    itemName: '500 Koin ZoneStream',
    amount: 45000,
    kind: 'coins',
    durationDays: 0,
    bonusExp: 0,
    coinAmount: 500,
  },
  {
    id: 'coins-1500',
    itemName: '1.500 Koin ZoneStream',
    amount: 120000,
    kind: 'coins',
    durationDays: 0,
    bonusExp: 0,
    coinAmount: 1500,
  },
  {
    id: 'bundle-starter',
    itemName: 'Starter Pack Sultan',
    amount: 25000,
    kind: 'bundle',
    durationDays: 30,
    bonusExp: 500,
    coinAmount: 300,
    grantBorder: 'gold',
    grantBadge: 'Verified VIP',
  },
  {
    id: 'bundle-collector',
    itemName: 'Bundle Kolektor Frame',
    amount: 35000,
    kind: 'bundle',
    durationDays: 0,
    bonusExp: 750,
    coinAmount: 500,
    grantBorder: 'diamond',
    grantBadge: 'Royal Patron',
  },
  {
    id: 'bundle-booster',
    itemName: 'Booster EXP & Like',
    amount: 12000,
    kind: 'bundle',
    durationDays: 0,
    bonusExp: 1500,
    coinAmount: 50,
    charismaBonus: 250,
  },
];

function findPackage(itemName?: string, packageId?: string): CheckoutPackageSpec | null {
  const cleanId = String(packageId || '').trim().toLowerCase();
  if (cleanId) {
    const byId = CHECKOUT_PACKAGES.find((p) => p.id === cleanId);
    if (byId) return byId;
  }
  const cleanName = String(itemName || '').trim().toLowerCase();
  if (cleanName) {
    const byName = CHECKOUT_PACKAGES.find((p) => p.itemName.toLowerCase() === cleanName);
    if (byName) return byName;
  }
  return null;
}

function getDokuBaseUrl(): string {
  const env = String(process.env.DOKU_ENV || 'sandbox').trim().toLowerCase();
  return env === 'production' || env === 'prod' || env === 'live'
    ? 'https://api.doku.com'
    : 'https://api-sandbox.doku.com';
}

function formatDokuTimestamp(date = new Date()): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function computeDokuDigest(jsonBody: string): string {
  return crypto.createHash('sha256').update(jsonBody, 'utf8').digest('base64');
}

function computeDokuSignature(params: {
  clientId: string;
  secretKey: string;
  requestId: string;
  timestamp: string;
  requestTarget: string;
  digest: string;
}): string {
  const component =
    `Client-Id:${params.clientId}\n` +
    `Request-Id:${params.requestId}\n` +
    `Request-Timestamp:${params.timestamp}\n` +
    `Request-Target:${params.requestTarget}\n` +
    `Digest:${params.digest}`;
  const hmac = crypto
    .createHmac('sha256', params.secretKey)
    .update(component, 'utf8')
    .digest('base64');
  return `HMACSHA256=${hmac}`;
}

function resolvePublicOrigin(req: {
  headers: Record<string, string | string[] | undefined>;
  protocol?: string;
  get: (h: string) => string | undefined;
}): string {
  const originHeader = String(req.headers.origin || '').trim();
  if (/^https?:\/\//i.test(originHeader)) {
    return originHeader.replace(/\/+$/, '');
  }
  const host = String(req.headers['x-forwarded-host'] || req.get('host') || '')
    .split(',')[0]
    .trim();
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
    .split(',')[0]
    .trim();
  if (host) return `${proto}://${host}`;
  return String(process.env.APP_URL || '').replace(/\/+$/, '') || 'https://zonestream-beta.vercel.app';
}

function extractOptionalUid(req: { headers: Record<string, string | string[] | undefined> }): string {
  const header = String(req.headers.authorization || '').trim();
  if (!header.startsWith('Bearer ')) return '';
  const token = header.slice(7).trim();
  const decoded = verifyAuthToken(token);
  return decoded?.uid || '';
}

function readFallbackTxMap(): Record<string, ITransaction> {
  const raw = readFallbackJson<Record<string, ITransaction> | ITransaction[]>(TX_FALLBACK_FILE, {});
  if (Array.isArray(raw)) {
    const map: Record<string, ITransaction> = {};
    for (const item of raw) {
      if (item?.orderId) map[item.orderId] = item;
    }
    return map;
  }
  return raw || {};
}

function writeFallbackTxMap(map: Record<string, ITransaction>) {
  writeFallbackJson(TX_FALLBACK_FILE, map);
}

async function getTxByOrderId(orderId: string): Promise<ITransaction | null> {
  const mongoOk = await connectDB();
  if (mongoOk) {
    const doc = await TransactionModel.findOne({ orderId }).lean();
    return doc ? (doc as ITransaction) : null;
  }
  const map = readFallbackTxMap();
  return map[orderId] || null;
}

async function saveTxRecord(tx: ITransaction): Promise<void> {
  const mongoOk = await connectDB();
  if (mongoOk) {
    await TransactionModel.findOneAndUpdate(
      { orderId: tx.orderId },
      { $set: tx },
      { upsert: true, new: true }
    );
  } else {
    const map = readFallbackTxMap();
    map[tx.orderId] = { ...tx, createdAt: tx.createdAt || new Date() };
    writeFallbackTxMap(map);
  }
}

async function updateTxStatus(
  orderId: string,
  patch: Partial<ITransaction>
): Promise<ITransaction | null> {
  const mongoOk = await connectDB();
  if (mongoOk) {
    const doc = await TransactionModel.findOneAndUpdate(
      { orderId },
      { $set: patch },
      { new: true }
    ).lean();
    return doc ? (doc as ITransaction) : null;
  }
  const map = readFallbackTxMap();
  if (!map[orderId]) return null;
  map[orderId] = { ...map[orderId], ...patch };
  writeFallbackTxMap(map);
  return map[orderId];
}

async function isFounderRequest(req: AuthenticatedRequest): Promise<boolean> {
  const uid = req.authUser?.uid || '';
  if (!uid) return false;
  const user = await findUserByUid(uid);
  return Boolean(user && isFounderAccount(user));
}

function safeEqualStrings(aStr: string, bStr: string): boolean {
  const a = Buffer.from(aStr, 'utf8');
  const b = Buffer.from(bStr, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function resolveWebhookPaymentChannel(body: Record<string, any> | undefined): string {
  const channelId = typeof body?.channel?.id === 'string' ? body.channel.id.trim() : '';
  const serviceId = typeof body?.service?.id === 'string' ? body.service.id.trim() : '';
  const acquirerId = typeof body?.acquirer?.id === 'string' ? body.acquirer.id.trim() : '';
  if (channelId) return channelId.slice(0, 48);
  if (serviceId && acquirerId) return `${serviceId}_${acquirerId}`.slice(0, 48);
  if (serviceId) return serviceId.slice(0, 48);
  return '';
}

async function updateTxStatusIfNotPaid(
  orderId: string,
  patch: Partial<ITransaction>
): Promise<{ updated: boolean; tx: ITransaction | null }> {
  const mongoOk = await connectDB();
  if (mongoOk) {
    const doc = await TransactionModel.findOneAndUpdate(
      { orderId, status: { $ne: 'paid' } },
      { $set: patch },
      { new: true }
    ).lean();
    if (doc) return { updated: true, tx: doc as ITransaction };
    const current = await TransactionModel.findOne({ orderId }).lean();
    return { updated: false, tx: current ? (current as ITransaction) : null };
  }
  const map = readFallbackTxMap();
  const existing = map[orderId];
  if (!existing) return { updated: false, tx: null };
  if (existing.status === 'paid') return { updated: false, tx: existing };
  map[orderId] = { ...existing, ...patch };
  writeFallbackTxMap(map);
  return { updated: true, tx: map[orderId] };
}

async function rollbackClaimedTx(
  orderId: string,
  prevStatus: ITransaction['status'],
  prevStage: ITransaction['verificationStage'],
  prevTxnId: string,
  prevPaidAt: string
): Promise<void> {
  try {
    const mongoOk = await connectDB();
    if (mongoOk) {
      await TransactionModel.findOneAndUpdate(
        { orderId },
        {
          $set: {
            status: prevStatus,
            verificationStage: prevStage || 'awaiting_payment',
            txnId: prevTxnId || '',
            paidAt: prevPaidAt || '',
          },
        }
      );
    } else {
      const map = readFallbackTxMap();
      if (map[orderId]) {
        map[orderId].status = prevStatus;
        map[orderId].verificationStage = prevStage || 'awaiting_payment';
        map[orderId].txnId = prevTxnId || '';
        map[orderId].paidAt = prevPaidAt || '';
        writeFallbackTxMap(map);
      }
    }
  } catch (rollbackErr) {
    console.error(`[DOKU] Failed to rollback claimed tx ${orderId}:`, rollbackErr);
  }
}

export async function fulfillCheckoutTransaction(
  tx: ITransaction,
  txnId: string,
  method: 'doku_webhook' | 'doku_polling' | 'doku_founder_test' | 'founder_manual',
  paymentChannel?: string
) {
  if (fulfillmentLocks.has(tx.orderId)) {
    const currentUser = tx.uid ? await findUserByUid(tx.uid) : null;
    return { alreadyPaid: true, tx, user: currentUser };
  }
  fulfillmentLocks.add(tx.orderId);

  try {
    const now = new Date();
    const paidAtIso = now.toISOString();
    const finalTxnId = txnId || tx.txnId || tx.orderId;
    const mongoOk = await connectDB();
    let claimed = false;
    let updatedTx: ITransaction | null = null;

    const prevStatus = tx.status;
    const prevStage = tx.verificationStage;
    const prevTxnId = tx.txnId || '';
    const prevPaidAt = tx.paidAt || '';
    const cleanChannel = String(paymentChannel || '').trim().slice(0, 48);

    const claimSet: Partial<ITransaction> = {
      status: 'paid',
      verificationStage: 'verified',
      verificationMethod: method,
      txnId: finalTxnId,
      paidAt: paidAtIso,
      ...(cleanChannel ? { paymentMethod: cleanChannel } : {}),
    };

    if (mongoOk) {
      const doc = await TransactionModel.findOneAndUpdate(
        { orderId: tx.orderId, status: { $ne: 'paid' } },
        { $set: claimSet },
        { new: true }
      ).lean();
      if (doc) {
        claimed = true;
        updatedTx = doc as ITransaction;
      }
    } else {
      const map = readFallbackTxMap();
      const existing = map[tx.orderId];
      if (existing && existing.status !== 'paid') {
        Object.assign(existing, claimSet);
        writeFallbackTxMap(map);
        claimed = true;
        updatedTx = existing;
      }
    }

    if (!claimed) {
      const existingUser = tx.uid ? await findUserByUid(tx.uid) : null;
      return { alreadyPaid: true, tx: (await getTxByOrderId(tx.orderId)) || tx, user: existingUser };
    }

    const activeTx = updatedTx || tx;
    const pkg = findPackage(activeTx.planName, activeTx.planId);
    let updatedUser = activeTx.uid ? await findUserByUid(activeTx.uid) : null;

    try {
    if (activeTx.uid && updatedUser) {
      if (pkg?.kind === 'bundle') {
        const durationDays = Math.max(0, Number(pkg.durationDays || activeTx.durationDays || 0));
        const bonusExp = Math.max(0, Number(pkg.bonusExp || activeTx.bonusExp || 0));
        const coinBonus = Math.max(0, Number(pkg.coinAmount || 0));
        const charismaBonus = Math.max(0, Number(pkg.charismaBonus || 0));
        let nextBalance = 0;
        let levelCoinsGained = 0;
        let levelAfter = 1;

        updatedUser = await updateUserByUid(activeTx.uid, (current) => {
          const currentExpiryMs = current.premiumExpiryDate
            ? new Date(current.premiumExpiryDate).getTime()
            : 0;
          const baseMs = currentExpiryMs > now.getTime() ? currentExpiryMs : now.getTime();
          const newExpiryIso =
            durationDays > 0
              ? new Date(baseMs + durationDays * 24 * 60 * 60 * 1000).toISOString()
              : current.premiumExpiryDate;

          const expRes = applyExpAndLevelRewards(current, bonusExp);
          levelCoinsGained = expRes.coinsGained;
          levelAfter = expRes.nextLevel;
          nextBalance = expRes.nextCoins + coinBonus;

          return {
            ...current,
            ...(durationDays > 0
              ? {
                  isPremium: true,
                  isVerified: true,
                  premiumPlan: activeTx.planName || pkg.itemName,
                  premiumExpiryDate: newExpiryIso,
                }
              : {}),
            ...(pkg.grantBorder ? { activeBorder: pkg.grantBorder } : {}),
            ...(pkg.grantBadge ? { activeBadge: pkg.grantBadge, isVerified: true } : {}),
            ...(charismaBonus > 0
              ? { charisma: Math.max(0, Number(current.charisma ?? 0)) + charismaBonus }
              : {}),
            level: expRes.nextLevel,
            exp: expRes.nextExp,
            coins: nextBalance,
            totalCoinsEarned: expRes.nextTotalCoinsEarned + coinBonus,
          };
        });

        if (coinBonus > 0) {
          await recordCoinLedgerEntry({
            uid: activeTx.uid,
            type: 'topup',
            amount: coinBonus,
            balanceAfter: nextBalance,
            packageId: pkg.id,
            note: `Bonus +${coinBonus} Koin dari ${pkg.itemName} (${activeTx.orderId})`,
            requestId: activeTx.orderId,
          }).catch(() => {});
        }
        if (levelCoinsGained > 0) {
          void recordCoinLedgerEntry({
            uid: activeTx.uid,
            type: 'level_up',
            amount: levelCoinsGained,
            balanceAfter: nextBalance,
            note: `Naik ke Level ${levelAfter} dari bonus EXP ${pkg.itemName}`,
          });
        }

        const perksSummary = [
          durationDays > 0 ? `+${durationDays} hari VIP` : '',
          coinBonus > 0 ? `+${coinBonus} Koin` : '',
          bonusExp > 0 ? `+${bonusExp} EXP` : '',
          charismaBonus > 0 ? `+${charismaBonus} Like` : '',
          pkg.grantBorder ? `Border ${pkg.grantBorder}` : '',
          pkg.grantBadge ? `Lencana ${pkg.grantBadge}` : '',
        ]
          .filter(Boolean)
          .join(', ');

        await createNotification({
          uid: activeTx.uid,
          type: 'system',
          title: `${pkg.itemName} Aktif!`,
          message: `Pembayaran ${activeTx.orderId} selesai. Hadiah diterima: ${perksSummary}.`,
          link: '/profile?tab=wallet',
        }).catch(() => {});
      } else if (pkg?.kind === 'coins' && pkg.coinAmount > 0) {
        let nextBalance = 0;
        updatedUser = await updateUserByUid(activeTx.uid, (current) => {
          const curCoins = Math.max(0, Math.floor(Number(current.coins ?? 0)));
          const curEarned = Math.max(curCoins, Math.floor(Number(current.totalCoinsEarned ?? curCoins)));
          nextBalance = curCoins + pkg.coinAmount;
          return {
            ...current,
            coins: nextBalance,
            totalCoinsEarned: curEarned + pkg.coinAmount,
          };
        });

        await recordCoinLedgerEntry({
          uid: activeTx.uid,
          type: 'topup',
          amount: pkg.coinAmount,
          balanceAfter: nextBalance,
          packageId: pkg.id,
          note:
            method === 'doku_founder_test'
              ? `[Tes Founder] Top Up ${pkg.coinAmount} Koin (${activeTx.orderId})`
              : `Top Up ${pkg.coinAmount} Koin (${activeTx.orderId})`,
          requestId: activeTx.orderId,
        }).catch(() => {});

        await createNotification({
          uid: activeTx.uid,
          type: 'system',
          title: `Top Up +${pkg.coinAmount} Koin Berhasil!`,
          message: `Pembayaran ${activeTx.orderId} telah terkonfirmasi. Saldo koin Anda kini ${nextBalance.toLocaleString('id-ID')} Koin.`,
          link: '/profile?tab=wallet',
        }).catch(() => {});
      } else if (pkg?.kind === 'cosmetic') {
        const bonusExp = Math.max(0, Number(pkg.bonusExp || 0));
        updatedUser = await updateUserByUid(activeTx.uid, (current) => {
          const nextFrames = new Set(Array.isArray(current.ownedFrames) ? current.ownedFrames : []);
          const nextTitles = new Set(Array.isArray(current.ownedTitles) ? current.ownedTitles : []);
          const nextColors = new Set(Array.isArray(current.ownedNameColors) ? current.ownedNameColors : []);
          const nextStickerPacks = new Set(
            Array.isArray(current.ownedStickerPacks) ? current.ownedStickerPacks : []
          );
          if (pkg.grantFrameId) nextFrames.add(pkg.grantFrameId);
          if (pkg.grantTitle) nextTitles.add(pkg.grantTitle);
          if (pkg.grantNameColorId) nextColors.add(pkg.grantNameColorId);
          if (pkg.grantStickerPackId) nextStickerPacks.add(pkg.grantStickerPackId);
          const expRes = applyExpAndLevelRewards(current, bonusExp);
          return {
            ...current,
            ownedFrames: Array.from(nextFrames),
            ownedTitles: Array.from(nextTitles),
            ownedNameColors: Array.from(nextColors),
            ownedStickerPacks: Array.from(nextStickerPacks),
            ...(pkg.grantFrameId ? { activeBorder: pkg.grantFrameId } : {}),
            ...(pkg.grantTitle ? { activeTitle: pkg.grantTitle } : {}),
            ...(pkg.grantNameColorId ? { activeNameColor: pkg.grantNameColorId } : {}),
            level: expRes.nextLevel,
            exp: expRes.nextExp,
            coins: expRes.nextCoins,
            totalCoinsEarned: expRes.nextTotalCoinsEarned,
          };
        });

        await createNotification({
          uid: activeTx.uid,
          type: 'system',
          title: `${pkg.itemName} Masuk ke Inventaris!`,
          message: `Pembayaran ${activeTx.orderId} berhasil. Item langsung aktif dan dapat diatur kapan saja di Inventaris Saya.`,
          link: '/profile?tab=inventory',
        }).catch(() => {});
      } else if (pkg?.kind === 'ticket') {
        const addCount = Math.max(1, Number(pkg.ticketCount || 1));
        updatedUser = await updateUserByUid(activeTx.uid, (current) => ({
          ...current,
          ...(pkg.ticketKind === 'offline'
            ? { offlineTickets: Math.max(0, Number(current.offlineTickets ?? 0)) + addCount }
            : pkg.ticketKind === 'vip_ep'
            ? { vipEpisodeTickets: Math.max(0, Number(current.vipEpisodeTickets ?? 0)) + addCount }
            : pkg.ticketKind === 'rename'
            ? { renameTickets: Math.max(0, Number(current.renameTickets ?? 0)) + addCount }
            : { adFreeTickets: Math.max(0, Number(current.adFreeTickets ?? 0)) + addCount }),
        }));

        await createNotification({
          uid: activeTx.uid,
          type: 'system',
          title: `${pkg.itemName} Diterima!`,
          message: `Pembayaran ${activeTx.orderId} berhasil. Aktifkan tiketmu kapan saja melalui menu Inventaris Saya di Profil.`,
          link: '/profile?tab=inventory',
        }).catch(() => {});
      } else {
        const durationDays = Math.max(1, Number(activeTx.durationDays || pkg?.durationDays || 30));
        const bonusExp = Math.max(0, Number(activeTx.bonusExp || pkg?.bonusExp || 300));
        let levelCoinsGained = 0;
        let levelAfter = 1;
        let coinsAfter = 0;

        updatedUser = await updateUserByUid(activeTx.uid, (current) => {
          const currentExpiryMs = current.premiumExpiryDate
            ? new Date(current.premiumExpiryDate).getTime()
            : 0;
          const baseMs = currentExpiryMs > now.getTime() ? currentExpiryMs : now.getTime();
          const newExpiryIso = new Date(
            baseMs + durationDays * 24 * 60 * 60 * 1000
          ).toISOString();

          const expRes = applyExpAndLevelRewards(current, bonusExp);
          levelCoinsGained = expRes.coinsGained;
          levelAfter = expRes.nextLevel;
          coinsAfter = expRes.nextCoins;

          return {
            ...current,
            isPremium: true,
            isVerified: true,
            premiumPlan: activeTx.planName || pkg?.itemName || `VIP ${durationDays} Hari`,
            premiumExpiryDate: newExpiryIso,
            activeBadge:
              current.activeBadge === 'Member' || !current.activeBadge
                ? 'Verified VIP'
                : current.activeBadge,
            activeBorder: current.activeBorder === 'classic' ? 'gold' : current.activeBorder,
            level: expRes.nextLevel,
            exp: expRes.nextExp,
            coins: expRes.nextCoins,
            totalCoinsEarned: expRes.nextTotalCoinsEarned,
          };
        });

        if (levelCoinsGained > 0) {
          void recordCoinLedgerEntry({
            uid: activeTx.uid,
            type: 'level_up',
            amount: levelCoinsGained,
            balanceAfter: coinsAfter,
            note: `Naik ke Level ${levelAfter} dari bonus EXP ${activeTx.planName}`,
          });
        }

        await createNotification({
          uid: activeTx.uid,
          type: 'system',
          title: `Status Verified & ${activeTx.planName} Aktif!`,
          message: `Pembayaran ${activeTx.orderId} telah diverifikasi. Status VIP aktif selama +${durationDays} hari${bonusExp > 0 ? ` + bonus ${bonusExp} EXP` : ''}!`,
          link: '/profile',
        }).catch(() => {});
      }
    }

    } catch (fulfillErr) {
      await rollbackClaimedTx(activeTx.orderId, prevStatus, prevStage, prevTxnId, prevPaidAt);
      throw fulfillErr;
    }

    return { alreadyPaid: false, tx: activeTx, user: updatedUser, fulfilledKind: pkg?.kind || 'vip' };
  } finally {
    fulfillmentLocks.delete(tx.orderId);
  }
}

// POST /api/doku/create-payment — Create checkout session accepting ALL active payment channels (no payment_method_types filter)
router.post('/create-payment', async (req, res) => {
  const clientId = String(process.env.DOKU_CLIENT_ID || '').trim();
  const secretKey = String(process.env.DOKU_SECRET_KEY || '').trim();

  if (!clientId || !secretKey) {
    return res.status(503).json({
      ok: false,
      error:
        'Layanan pembayaran belum dikonfigurasi di server. Tambahkan kredensial pada Environment Variables.',
    });
  }

  const rawOrderId = String(req.body?.orderId || '').trim();
  const rawPackageId = String(req.body?.packageId || '').trim();
  const rawCustomerName = String(req.body?.customerName || '').trim();
  const rawCustomerEmail = String(req.body?.customerEmail || '').trim();
  const rawItemName = String(req.body?.itemName || '').trim();
  const rawAmount = Math.round(Number(req.body?.amount || 0));

  if (!rawOrderId || !rawCustomerName || !rawCustomerEmail || !rawCustomerEmail.includes('@')) {
    return res.status(400).json({
      ok: false,
      error: 'Data orderId, nama pembeli, atau email pembeli tidak lengkap.',
    });
  }

  const matchedPkg = findPackage(rawItemName, rawPackageId);
  const amount = matchedPkg ? matchedPkg.amount : rawAmount;
  const itemName = matchedPkg ? matchedPkg.itemName : rawItemName || 'Pembayaran ZoneStream';

  if (!Number.isFinite(amount) || amount < 1000) {
    return res.status(400).json({ ok: false, error: 'Nominal pembayaran tidak valid.' });
  }

  const uid = extractOptionalUid(req);
  const origin = resolvePublicOrigin(req);
  const returnBase = `${origin}/payment/status`;
  const returnUrl = `${returnBase}?orderId=${encodeURIComponent(rawOrderId)}&amount=${amount}&item=${encodeURIComponent(itemName)}`;
  const successUrl = `${returnBase}?status=success&orderId=${encodeURIComponent(rawOrderId)}&amount=${amount}&item=${encodeURIComponent(itemName)}`;
  const cancelUrl = `${returnBase}?status=failed&orderId=${encodeURIComponent(rawOrderId)}&amount=${amount}&item=${encodeURIComponent(itemName)}`;

  const configuredMethodTypes = String(process.env.DOKU_PAYMENT_METHOD_TYPES || '')
    .split(',')
    .map((m) => m.trim().toUpperCase())
    .filter(Boolean);

  const buildCheckoutPayload = (methodTypes?: string[]) => ({
    order: {
      amount,
      invoice_number: rawOrderId.slice(0, 64),
      currency: 'IDR',
      callback_url: successUrl,
      callback_url_cancel: cancelUrl,
      return_url: returnUrl,
      line_items: [
        {
          id: (matchedPkg?.id || rawOrderId).slice(0, 32),
          name: itemName.slice(0, 50),
          price: amount,
          quantity: 1,
        },
      ],
    },
    payment: {
      payment_due_date: 60,
      ...(methodTypes && methodTypes.length > 0 ? { payment_method_types: methodTypes } : {}),
    },
    customer: {
      ...(uid ? { id: uid.slice(0, 32) } : {}),
      name: rawCustomerName.slice(0, 50),
      email: rawCustomerEmail.slice(0, 80),
    },
  });

  // Persist pending transaction record before calling gateway
  const txRecord: ITransaction = {
    orderId: rawOrderId.slice(0, 64),
    txnId: '',
    uid: uid || 'guest',
    userEmail: rawCustomerEmail.slice(0, 80),
    userName: rawCustomerName.slice(0, 50),
    planId: matchedPkg?.id || 'custom',
    planName: itemName.slice(0, 60),
    durationDays: matchedPkg?.durationDays || 0,
    bonusExp: matchedPkg?.bonusExp || 0,
    amount,
    fee: 0,
    totalPayment: amount,
    paymentMethod: 'online_checkout',
    paymentNumber: '',
    paymentUrl: '',
    status: 'pending',
    verificationStage: 'awaiting_payment',
    verificationMethod: 'doku_polling',
    expiredAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  };

  const requestTarget = '/checkout/v1/payment';
  const sendCheckoutRequest = async (methodTypes?: string[]) => {
    const jsonBody = JSON.stringify(buildCheckoutPayload(methodTypes));
    const requestId = crypto.randomUUID();
    const timestamp = formatDokuTimestamp();
    const digest = computeDokuDigest(jsonBody);
    const signature = computeDokuSignature({
      clientId,
      secretKey,
      requestId,
      timestamp,
      requestTarget,
      digest,
    });

    const upstream = await fetch(`${getDokuBaseUrl()}${requestTarget}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Client-Id': clientId,
        'Request-Id': requestId,
        'Request-Timestamp': timestamp,
        Signature: signature,
      },
      body: jsonBody,
    });
    const data = await upstream.json().catch(() => null);
    return { upstream, data };
  };

  const extractUpstreamMsg = (upstream: Response, data: any) => {
    const messages: string[] = [];
    if (data?.error?.message) messages.push(String(data.error.message));
    if (Array.isArray(data?.error?.messages)) messages.push(...data.error.messages.map(String));
    if (Array.isArray(data?.message)) messages.push(...data.message.map(String));
    else if (typeof data?.message === 'string') messages.push(data.message);
    return messages.filter(Boolean).join(', ') || `HTTP ${upstream.status}`;
  };

  try {
    let { upstream, data } = await sendCheckoutRequest(
      configuredMethodTypes.length > 0 ? configuredMethodTypes : undefined
    );

    if (!upstream.ok && configuredMethodTypes.length === 0) {
      const initialMsg = extractUpstreamMsg(upstream, data);
      if (/another payment method/i.test(initialMsg)) {
        const fallbackSets: string[][] = [
          ['EMONEY_DOKU', 'ONLINE_TO_ONLINE_ALFA'],
          ['EMONEY_DOKU'],
        ];
        for (const candidateSet of fallbackSets) {
          const retry = await sendCheckoutRequest(candidateSet);
          if (retry.upstream.ok) {
            upstream = retry.upstream;
            data = retry.data;
            break;
          }
        }
      }
    }

    if (!upstream.ok) {
      const upstreamMsg = extractUpstreamMsg(upstream, data);
      const errorCode = String(data?.error?.code || data?.code || '').trim();

      const detailHint = /another payment method/i.test(upstreamMsg)
        ? 'Pastikan layanan Checkout aktif di Settings → Service dan centang metode pembayaran yang sudah ACTIVE (mis. DOKU e-Wallet / Alfa Group / VA) di Settings → Accept Payments → Checkout Appearance → Payment Method Settings lalu Save.'
        : /channel is inactive/i.test(upstreamMsg)
        ? 'Saluran pembayaran yang dipilih belum berstatus ACTIVE di dashboard merchant.'
        : '';

      await saveTxRecord({ ...txRecord, status: 'failed', verificationStage: 'rejected' }).catch(
        () => {}
      );

      return res.status(upstream.status >= 400 && upstream.status < 500 ? 400 : 502).json({
        ok: false,
        orderId: txRecord.orderId,
        upstreamStatus: upstream.status,
        errorCode: errorCode || undefined,
        error: `Gagal membuat transaksi pembayaran: ${upstreamMsg}${detailHint ? ` — ${detailHint}` : ''}`,
      });
    }

    const paymentUrl = String(data?.response?.payment?.url || '').trim();
    if (!paymentUrl) {
      await saveTxRecord({ ...txRecord, status: 'failed', verificationStage: 'rejected' }).catch(
        () => {}
      );
      return res.status(502).json({
        ok: false,
        orderId: txRecord.orderId,
        error: 'Server pembayaran tidak mengembalikan tautan pembayaran.',
      });
    }

    await saveTxRecord({
      ...txRecord,
      paymentUrl,
      txnId: String(data?.response?.payment?.token_id || data?.response?.uuid || ''),
    });

    return res.json({
      ok: true,
      orderId: txRecord.orderId,
      amount,
      itemName,
      status: 'pending',
      payment_url: paymentUrl,
    });
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Koneksi gagal';
    return res.status(502).json({
      ok: false,
      error: `Gagal menghubungi server pembayaran (${reason}).`,
    });
  }
});

// POST /api/doku/webhook — Receives payment notifications, verifies raw-body HMAC-SHA256 signature, and auto-fulfills VIP/Coins
router.post('/webhook', async (req, res) => {
  try {
    const clientId = String(process.env.DOKU_CLIENT_ID || '').trim();
    const secretKey = String(process.env.DOKU_SECRET_KEY || '').trim();
    if (!clientId || !secretKey) {
      return res.status(503).json({ ok: false, error: 'Payment credentials not configured' });
    }

    const receivedSignature = String(req.get('signature') || '').trim();
    const requestId = String(req.get('request-id') || '').trim();
    const timestamp = String(req.get('request-timestamp') || '').trim();
    const receivedClientId = String(req.get('client-id') || '').trim();

    if (!receivedSignature || !requestId || !timestamp) {
      return res.status(400).json({ ok: false, error: 'Missing verification headers' });
    }

    if (receivedClientId && !safeEqualStrings(receivedClientId, clientId)) {
      return res.status(401).json({ ok: false, error: 'Invalid Client-Id' });
    }

    if (Number.isNaN(Date.parse(timestamp))) {
      return res.status(400).json({ ok: false, error: 'Invalid Request-Timestamp' });
    }

    const rawBody =
      typeof (req as { rawBody?: unknown }).rawBody === 'string'
        ? ((req as { rawBody?: string }).rawBody as string)
        : JSON.stringify(req.body || {});
    const requestTarget = String(req.originalUrl || '/api/doku/webhook').split('?')[0] || '/api/doku/webhook';
    const digest = computeDokuDigest(rawBody);
    const expected = computeDokuSignature({
      clientId,
      secretKey,
      requestId,
      timestamp,
      requestTarget,
      digest,
    });

    if (!safeEqualStrings(receivedSignature, expected)) {
      return res.status(401).json({ ok: false, error: 'Invalid signature' });
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, any>) : {};
    const rawInvoice =
      typeof body?.order?.invoice_number === 'string'
        ? body.order.invoice_number
        : typeof body?.orderId === 'string'
        ? body.orderId
        : '';
    const invoiceNumber = rawInvoice.trim().slice(0, 64);

    const rawStatus =
      typeof body?.transaction?.status === 'string'
        ? body.transaction.status
        : typeof body?.status === 'string'
        ? body.status
        : '';
    const txStatus = rawStatus.trim().toUpperCase();

    const gatewayTxnId = String(
      (typeof body?.transaction?.original_request_id === 'string' && body.transaction.original_request_id) ||
        (typeof body?.transaction?.id === 'string' && body.transaction.id) ||
        (typeof body?.order?.session_id === 'string' && body.order.session_id) ||
        requestId
    )
      .trim()
      .slice(0, 128);

    const paymentChannel = resolveWebhookPaymentChannel(body);

    if (!invoiceNumber) {
      return res.status(200).json({ ok: true, received: true, ignored: 'missing_invoice_number' });
    }

    const existingTx = await getTxByOrderId(invoiceNumber);
    if (!existingTx) {
      return res.status(200).json({ ok: true, received: true, warning: 'order_not_found' });
    }

    if (['SUCCESS', 'PAID', 'COMPLETED', 'SETTLED'].includes(txStatus)) {
      const currency = typeof body?.order?.currency === 'string' ? body.order.currency.trim().toUpperCase() : '';
      if (currency && currency !== 'IDR') {
        return res.status(400).json({ ok: false, error: 'Currency mismatch' });
      }

      if (body?.order?.amount !== undefined && body?.order?.amount !== null && body?.order?.amount !== '') {
        const paidAmount = Number(body.order.amount);
        if (!Number.isFinite(paidAmount) || paidAmount < existingTx.amount) {
          return res.status(400).json({ ok: false, error: 'Amount mismatch' });
        }
      }

      const result = await fulfillCheckoutTransaction(
        existingTx,
        gatewayTxnId,
        'doku_webhook',
        paymentChannel
      );
      return res.status(200).json({
        ok: true,
        received: true,
        status: 'paid',
        alreadyPaid: result.alreadyPaid,
        orderId: invoiceNumber,
        fulfilledKind: 'fulfilledKind' in result ? result.fulfilledKind : undefined,
      });
    }

    if (['FAILED', 'EXPIRED', 'CANCELLED', 'CANCELED'].includes(txStatus)) {
      const nextStatus = txStatus === 'EXPIRED' ? 'expired' : 'failed';
      const { updated, tx: latest } = await updateTxStatusIfNotPaid(invoiceNumber, {
        status: nextStatus,
        verificationStage: 'rejected',
        ...(paymentChannel ? { paymentMethod: paymentChannel } : {}),
      });
      return res.status(200).json({
        ok: true,
        received: true,
        status: updated ? nextStatus : latest?.status || 'paid',
        ignored: updated ? undefined : 'already_paid',
        orderId: invoiceNumber,
      });
    }

    return res.status(200).json({
      ok: true,
      received: true,
      status: txStatus || 'PENDING',
      orderId: invoiceNumber,
    });
  } catch (err) {
    console.error('[DOKU Webhook] Processing error:', err);
    return res.status(500).json({ ok: false, error: 'Webhook processing failed' });
  }
});

// GET /api/doku/order-status/:orderId — Real server-backed status polling for PaymentStatusPage
router.get('/order-status/:orderId', async (req, res) => {
  const orderId = String(req.params.orderId || '').trim();
  if (!orderId) {
    return res.status(400).json({ ok: false, error: 'orderId wajib diisi.' });
  }

  const tx = await getTxByOrderId(orderId);
  if (!tx) {
    return res.status(404).json({ ok: false, error: 'Transaksi tidak ditemukan.' });
  }

  const requesterUid = extractOptionalUid(req);
  const ownsOrder = Boolean(requesterUid && requesterUid === tx.uid);
  const ownerUser = ownsOrder && tx.status === 'paid' ? await findUserByUid(tx.uid) : null;
  const pkg = findPackage(tx.planName, tx.planId);

  return res.json({
    ok: true,
    orderId: tx.orderId,
    status: tx.status,
    verificationStage: tx.verificationStage || 'awaiting_payment',
    itemName: tx.planName,
    amount: tx.totalPayment || tx.amount,
    kind: pkg?.kind || 'vip',
    paymentUrl: tx.status === 'pending' ? tx.paymentUrl : '',
    paidAt: tx.paidAt || null,
    createdAt: tx.createdAt ? new Date(tx.createdAt).toISOString() : null,
    ...(ownerUser ? { user: sanitizeUser(ownerUser) } : {}),
  });
});

// GET /api/doku/my-orders — Logged-in user's own payment order history
router.get('/my-orders', requireAuth, async (req: AuthenticatedRequest, res) => {
  const uid = req.authUser!.uid;
  const mongoOk = await connectDB();
  let list: ITransaction[] = [];

  if (mongoOk) {
    list = (await TransactionModel.find({ uid })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean()) as ITransaction[];
  } else {
    const map = readFallbackTxMap();
    list = Object.values(map)
      .filter((tx) => tx.uid === uid)
      .sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      })
      .slice(0, 50);
  }

  return res.json({
    ok: true,
    orders: list.map((tx) => ({
      orderId: tx.orderId,
      planId: tx.planId,
      itemName: tx.planName,
      amount: tx.totalPayment || tx.amount,
      status: tx.status,
      verificationStage: tx.verificationStage || 'awaiting_payment',
      paymentMethod: tx.paymentMethod === 'online_checkout' ? 'Pembayaran Online' : tx.paymentMethod,
      paymentUrl: tx.status === 'pending' ? tx.paymentUrl : '',
      paidAt: tx.paidAt || null,
      createdAt: tx.createdAt ? new Date(tx.createdAt).toISOString() : new Date().toISOString(),
    })),
  });
});

// POST /api/doku/founder/transactions/:orderId/action — Founder manual approve or reject any pending payment
router.post(
  '/founder/transactions/:orderId/action',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    if (!(await isFounderRequest(req))) {
      return res.status(403).json({ ok: false, error: 'Akses khusus Founder.' });
    }

    const orderId = String(req.params.orderId || '').trim();
    const action = String(req.body?.action || '').trim().toLowerCase();
    if (!orderId || !['approve', 'reject'].includes(action)) {
      return res.status(400).json({ ok: false, error: 'Order ID atau aksi tidak valid.' });
    }

    const tx = await getTxByOrderId(orderId);
    if (!tx) {
      return res.status(404).json({ ok: false, error: 'Transaksi tidak ditemukan.' });
    }

    if (action === 'reject') {
      const updated = await updateTxStatus(orderId, {
        status: 'failed',
        verificationStage: 'rejected',
        verificationMethod: 'founder_manual',
      });
      return res.json({
        ok: true,
        status: 'failed',
        transaction: updated || tx,
        message: `Transaksi ${orderId} ditandai Gagal/Ditolak.`,
      });
    }

    const result = await fulfillCheckoutTransaction(
      tx,
      tx.txnId || `MANUAL-${orderId}`,
      'founder_manual'
    );
    return res.json({
      ok: true,
      status: 'paid',
      alreadyPaid: result.alreadyPaid,
      transaction: result.tx,
      message: result.alreadyPaid
        ? `Transaksi ${orderId} sudah berstatus Lunas sebelumnya.`
        : `Transaksi ${orderId} disetujui manual & paket telah diaktifkan.`,
    });
  }
);

// GET /api/doku/status — Lightweight readiness check (never exposes secrets)
router.get('/status', (_req, res) => {
  const configured = Boolean(
    String(process.env.DOKU_CLIENT_ID || '').trim() &&
      String(process.env.DOKU_SECRET_KEY || '').trim()
  );
  const env =
    String(process.env.DOKU_ENV || 'sandbox').trim().toLowerCase() === 'production'
      ? 'production'
      : 'sandbox';
  return res.json({ ok: true, configured, env, packages: CHECKOUT_PACKAGES });
});

export default router;
