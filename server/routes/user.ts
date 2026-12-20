import crypto from 'crypto';
import { Router } from 'express';
import nodemailer from 'nodemailer';
import {
  hashPassword,
  requireAuth,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
  type AuthenticatedRequest,
} from '../auth.ts';
import {
  STREAK_FRAME_TIERS,
  connectDB,
  createMemberUser,
  findOrCreateGoogleUser,
  findUserByIdentifier,
  findUserByUid,
  getJakartaDateString,
  hasEffectivePremiumAccess,
  isDbMongoConnected,
  isFounderAccount,
  listAllUsersForFounder,
  readFallbackJson,
  sanitizeUser,
  saveOtpCode,
  setAllUsersBanStatus,
  setUserBanStatus,
  setUserOnlinePresence,
  touchUserLastActive,
  touchUserLogin,
  updateUserByUid,
  upgradeImageToHd,
  verifyAndConsumeOtpCode,
} from '../db.ts';
import { CommentModel } from '../models/Comment.ts';
import { TransactionModel, type ITransaction } from '../models/Transaction.ts';
import { CoinTransactionModel, type ICoinTransaction } from '../models/CoinTransaction.ts';
import type { BookmarkItem, WatchHistoryItem } from '../models/User.ts';
import {
  createNotification,
  getUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  syncFavoriteEpisodeNotifications,
} from '../notifications.ts';
import { broadcastSystemEvent } from '../wsChat.ts';
import { recordClanActivity } from '../clanActivity.ts';
import { getLatestEpisodesSnapshot } from './stream.ts';
import {
  applyExpAndLevelRewards,
  recordCoinLedgerEntry,
  tryClaimWatchDurationWindow,
} from '../coins.ts';

import firebaseAppletConfig from '../../firebase-applet-config.json' with { type: 'json' };

const router = Router();
const FIREBASE_WEB_API_KEYS = Array.from(
  new Set(
    [firebaseAppletConfig?.apiKey, 'AIzaSyBPXKFLf1xPdo9H9Bw8w8KAPFGY0dYH-04'].filter(
      (k): k is string => Boolean(k && k.trim())
    )
  )
);

const authRateWindows = new Map<string, number[]>();
function checkAuthRateLimit(bucket: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entries = (authRateWindows.get(bucket) || []).filter((ts) => now - ts < windowMs);
  if (entries.length >= limit) {
    authRateWindows.set(bucket, entries);
    return false;
  }
  entries.push(now);
  authRateWindows.set(bucket, entries);
  return true;
}

function getClientIp(req: any): string {
  const fwd = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.ip || req.socket?.remoteAddress || 'unknown';
}

export const getExpNeededForLevel = (level: number) => Math.max(100, level * 200);

function detectRequestCountry(req: any): string {
  const raw =
    req.body?.countryCode ||
    req.headers?.['x-client-country'] ||
    req.headers?.['x-vercel-ip-country'] ||
    req.headers?.['cf-ipcountry'] ||
    '';
  const clean = String(raw || '').trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(clean) && clean !== 'XX') {
    return clean;
  }
  return 'ID';
}

function buildOtpHtml(code: string, purposeLabel: string): string {
  return `<div style="font-family:Arial,sans-serif;background:#0b0c0f;color:#f4f5f7;padding:28px;border-radius:16px;max-width:480px;margin:auto;border:1px solid #262936;">
    <h2 style="color:#E84A18;margin-top:0;font-size:20px;">ZoneStream · Kode Verifikasi Keamanan</h2>
    <p style="font-size:14px;line-height:1.6;color:#d1d5db;">Halo Sobat ZoneStream,<br/>Gunakan kode OTP 6 digit di bawah ini untuk <strong>${purposeLabel}</strong>:</p>
    <div style="margin:18px 0;font-size:32px;font-weight:800;letter-spacing:8px;background:#161820;border:1px solid #E84A18;padding:16px 24px;border-radius:12px;display:inline-block;color:#ffffff;">${code}</div>
    <p style="color:#9ca3af;font-size:12px;margin-top:12px;">Kode berlaku selama <strong>10 menit</strong>. Demi keamanan akun, jangan bagikan kode ini kepada siapa pun.</p>
  </div>`;
}

const DEFAULT_GMAIL_USER = 'wanglin72kk@gmail.com';
const DEFAULT_GMAIL_APP_PASSWORD = 'etjadzxgeerlydae';

async function dispatchEmailCode(
  toEmail: string,
  code: string,
  purposeLabel: string
): Promise<'email' | 'in-app'> {
  const html = buildOtpHtml(code, purposeLabel);
  const subject = `Kode Verifikasi ZoneStream: ${code}`;

  const gmailUser = (process.env.GMAIL_USER || DEFAULT_GMAIL_USER).trim();
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || DEFAULT_GMAIL_APP_PASSWORD)
    .replace(/\s+/g, '')
    .trim();
  const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const smtpPort = Number(process.env.SMTP_PORT || 465);
  const smtpUser = process.env.SMTP_USER?.trim() || gmailUser;
  const smtpPass = (process.env.SMTP_PASS || gmailPass).replace(/\s+/g, '').trim();

  if (smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: process.env.EMAIL_FROM || `ZoneStream <${smtpUser}>`,
        to: toEmail,
        subject,
        html,
      });
      return 'email';
    } catch (err) {
      console.warn('[Gmail/SMTP Dispatch Notice]', (err as Error).message);
    }
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || 'ZoneStream <onboarding@resend.dev>',
          to: [toEmail],
          subject,
          html,
        }),
      });
      if (resp.ok) return 'email';
    } catch (err) {
      console.warn('[Resend Dispatch Notice]', (err as Error).message);
    }
  }
  return 'in-app';
}

// Login with username/email + password
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body || {};
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Username/Email dan Password wajib diisi.' });
    }
    const rateKey = `login:${getClientIp(req)}:${String(identifier).trim().toLowerCase()}`;
    if (!checkAuthRateLimit(rateKey, 15, 5 * 60 * 1000)) {
      return res.status(429).json({
        error: 'Terlalu banyak percobaan login. Silakan tunggu beberapa menit lalu coba lagi.',
      });
    }

    const user = await findUserByIdentifier(String(identifier));
    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      return res.status(401).json({ error: 'Username/Email atau Password salah.' });
    }
    if (user.isBanned && user.role !== 'founder') {
      const reasonSuffix = user.banReason ? ` (${user.banReason})` : '';
      return res.status(403).json({
        error: `Akun Anda telah dibanned oleh Founder${reasonSuffix}.`,
        banned: true,
        banReason: user.banReason || '',
      });
    }

    const token = signAuthToken({
      uid: user.uid,
      username: user.username,
      role: user.role,
    });

    await touchUserLogin(user.uid);
    return res.json({ ok: true, token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('[Login Error]', err);
    return res.status(500).json({ error: 'Gagal memproses login' });
  }
});

// Login / Register with Firebase Google Auth ID Token or Native Android Google OAuth ID Token
router.post('/firebase-google', async (req, res) => {
  try {
    const { idToken } = req.body || {};
    if (!idToken || typeof idToken !== 'string') {
      return res.status(400).json({ error: 'Token Google Firebase tidak ditemukan.' });
    }

    let verifiedEmail = '';
    let verifiedName: string | undefined;
    let verifiedPhoto: string | undefined;

    // 1. Primary verification via Firebase IdentityToolkit accounts:lookup (provisioned project + legacy fallback)
    for (const apiKey of FIREBASE_WEB_API_KEYS) {
      if (verifiedEmail) break;
      try {
        const verifyResp = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken }),
          }
        );

        const verifyJson = (await verifyResp.json()) as any;
        const fbUser = verifyJson?.users?.[0];
        if (verifyResp.ok && fbUser?.email && fbUser.emailVerified !== false) {
          verifiedEmail = String(fbUser.email);
          verifiedName = fbUser.displayName ? String(fbUser.displayName) : undefined;
          verifiedPhoto = fbUser.photoUrl ? String(fbUser.photoUrl) : undefined;
        }
      } catch {
        // Try next key or fall through to Google OAuth tokeninfo verification
      }
    }

    // 2. Fallback verification via Google OAuth2 tokeninfo (for Native Android APK Google ID Tokens)
    if (!verifiedEmail) {
      try {
        const googleResp = await fetch(
          `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
        );
        const googleJson = (await googleResp.json()) as any;
        if (
          googleResp.ok &&
          googleJson?.email &&
          String(googleJson.email_verified) !== 'false'
        ) {
          verifiedEmail = String(googleJson.email);
          verifiedName = googleJson.name ? String(googleJson.name) : undefined;
          verifiedPhoto = googleJson.picture ? String(googleJson.picture) : undefined;
        }
      } catch {
        // Ignore
      }
    }

    if (!verifiedEmail) {
      return res.status(401).json({ error: 'Verifikasi akun Google Firebase gagal.' });
    }

    const user = await findOrCreateGoogleUser({
      email: verifiedEmail,
      name: verifiedName,
      photoUrl: verifiedPhoto,
    });

    if (user.isBanned && user.role !== 'founder') {
      const reasonSuffix = user.banReason ? ` (${user.banReason})` : '';
      return res.status(403).json({
        error: `Akun Anda telah dibanned oleh Founder${reasonSuffix}.`,
        banned: true,
        banReason: user.banReason || '',
      });
    }

    const token = signAuthToken({
      uid: user.uid,
      username: user.username,
      role: user.role,
    });

    await touchUserLogin(user.uid);
    return res.json({ ok: true, token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('[Firebase Google Auth Error]', err);
    return res.status(500).json({ error: 'Gagal memproses login Google' });
  }
});

// Register new Member account with 6-digit Email OTP verification (blocks claiming VerzonFounder)
router.post('/register', async (req, res) => {
  try {
    const { username, email, name, password, code } = req.body || {};
    if (!username || !email || !password || !code) {
      return res
        .status(400)
        .json({ error: 'Username, email, password, dan kode verifikasi 6 digit wajib diisi.' });
    }

    const cleanUsername = String(username).trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    const cleanEmail = String(email).trim().toLowerCase();

    if (cleanUsername.length < 3) {
      return res.status(400).json({ error: 'Username minimal 3 karakter.' });
    }
    if (cleanUsername === 'verzonfounder' || cleanEmail === 'wanglin72kk@gmail.com') {
      return res.status(403).json({
        error: 'Akun VerzonFounder bersifat eksklusif dan hanya dapat diakses oleh pemiliknya.',
      });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password minimal 6 karakter.' });
    }

    const existingUser =
      (await findUserByIdentifier(cleanUsername)) || (await findUserByIdentifier(cleanEmail));
    if (existingUser) {
      return res.status(409).json({ error: 'Username atau Email sudah terdaftar.' });
    }

    const validCode = await verifyAndConsumeOtpCode({
      email: cleanEmail,
      purpose: 'register',
      code: String(code),
    });
    if (!validCode) {
      return res
        .status(400)
        .json({ error: 'Kode verifikasi 6 digit salah atau sudah kedaluwarsa.' });
    }

    const created = await createMemberUser({
      username: cleanUsername,
      email: cleanEmail,
      name: String(name || cleanUsername).trim().slice(0, 40),
      password: String(password),
    });

    const token = signAuthToken({
      uid: created.uid,
      username: created.username,
      role: created.role,
    });

    await touchUserLogin(created.uid);
    return res.status(201).json({ ok: true, token, user: sanitizeUser(created) });
  } catch (err) {
    console.error('[Register Error]', err);
    return res.status(500).json({ error: 'Gagal membuat akun baru' });
  }
});

// Send 6-digit OTP verification code (for Register, Change Email, Change Password, or Forgot Password)
router.post('/send-code', async (req, res) => {
  try {
    const { purpose, targetEmail, identifier, email } = req.body || {};
    const validPurposes = ['register', 'change-email', 'change-password', 'forgot-password'];
    if (!validPurposes.includes(purpose)) {
      return res.status(400).json({ error: 'Tujuan kode verifikasi tidak valid.' });
    }

    const sendCodeIpKey = `sendcode:${getClientIp(req)}:${purpose}`;
    if (!checkAuthRateLimit(sendCodeIpKey, 8, 5 * 60 * 1000)) {
      return res.status(429).json({
        error: 'Terlalu banyak permintaan kode verifikasi. Mohon tunggu beberapa menit.',
      });
    }

    let resolvedEmail = String(targetEmail || email || '').trim().toLowerCase();
    let uid = '';

    if (purpose === 'register') {
      if (!resolvedEmail || !resolvedEmail.includes('@')) {
        return res.status(400).json({ error: 'Masukkan alamat email yang valid.' });
      }
      if (resolvedEmail === 'wanglin72kk@gmail.com') {
        return res.status(403).json({
          error: 'Email tersebut khusus untuk akun VerzonFounder. Silakan login langsung.',
        });
      }
      const existing = await findUserByIdentifier(resolvedEmail);
      if (existing) {
        return res.status(409).json({ error: 'Email sudah terdaftar. Silakan langsung masuk.' });
      }
    } else if (purpose === 'forgot-password') {
      const user = await findUserByIdentifier(String(identifier || resolvedEmail));
      if (!user) {
        return res.status(404).json({ error: 'Akun dengan email/username tersebut tidak ditemukan.' });
      }
      resolvedEmail = user.email;
      uid = user.uid;
    } else if (purpose === 'change-password') {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const decoded = token ? verifyAuthToken(token) : null;
      if (!decoded) {
        return res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      }
      const user = await findUserByUid(decoded.uid);
      if (!user) {
        return res.status(404).json({ error: 'Akun tidak ditemukan.' });
      }
      resolvedEmail = user.email;
      uid = user.uid;
    } else if (purpose === 'change-email') {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const decoded = token ? verifyAuthToken(token) : null;
      if (!decoded) {
        return res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      }
      if (!resolvedEmail || !resolvedEmail.includes('@')) {
        return res.status(400).json({ error: 'Masukkan alamat email baru yang valid.' });
      }
      const taken = await findUserByIdentifier(resolvedEmail);
      if (taken) {
        return res.status(409).json({ error: 'Email tersebut sudah digunakan akun lain.' });
      }
      uid = decoded.uid;
    }

    const code = String(crypto.randomInt(100000, 1000000));
    await saveOtpCode({
      email: resolvedEmail,
      uid,
      purpose,
      code,
    });

    const purposeText =
      purpose === 'register'
        ? 'Pendaftaran Akun Baru ZoneStream'
        : purpose === 'change-email'
        ? 'Mengubah Email Akun'
        : purpose === 'change-password'
        ? 'Mengubah Password Akun'
        : 'Reset Password Akun';

    const delivery = await dispatchEmailCode(resolvedEmail, code, purposeText);

    const isSensitiveSecurityFlow =
      purpose === 'forgot-password' || purpose === 'change-password' || purpose === 'change-email';

    if (isSensitiveSecurityFlow && delivery !== 'email') {
      return res.status(503).json({
        error: 'Layanan pengiriman email OTP sedang tidak tersedia. Coba lagi beberapa saat.',
      });
    }

    return res.json({
      ok: true,
      delivery,
      email: resolvedEmail,
      previewCode: !isSensitiveSecurityFlow && delivery === 'in-app' ? code : undefined,
      message:
        delivery === 'email'
          ? `Kode verifikasi 6 digit telah dikirim ke Gmail ${resolvedEmail}. Cek Kotak Masuk atau folder Spam.`
          : `Pengirim Gmail SMTP/Resend belum aktif di server saat ini. Gunakan kode verifikasi sementara berikut untuk ${resolvedEmail}:`,
    });
  } catch (err) {
    console.error('[Send Code Error]', err);
    return res.status(500).json({ error: 'Gagal mengirim kode verifikasi' });
  }
});

// Verify OTP code & change Email
router.post('/verify-change-email', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.authUser!.uid;
    const { newEmail, code, currentPassword } = req.body || {};
    const cleanEmail = String(newEmail || '').trim().toLowerCase();

    if (!cleanEmail || !code || !currentPassword) {
      return res.status(400).json({ error: 'Email baru, kode verifikasi, dan password saat ini wajib diisi.' });
    }

    if (!checkAuthRateLimit(`verify-email:${uid}`, 10, 10 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak percobaan verifikasi. Coba lagi nanti.' });
    }

    const currentUser = await findUserByUid(uid);
    if (!currentUser || !verifyPassword(String(currentPassword), currentUser.passwordHash)) {
      return res.status(401).json({ error: 'Password saat ini salah.' });
    }

    const validCode = await verifyAndConsumeOtpCode({
      email: cleanEmail,
      purpose: 'change-email',
      code: String(code),
    });
    if (!validCode) {
      return res.status(400).json({ error: 'Kode verifikasi salah atau sudah kedaluwarsa.' });
    }

    const updated = await updateUserByUid(uid, (current) => ({
      ...current,
      email: cleanEmail,
    }));

    return res.json({ ok: true, user: updated ? sanitizeUser(updated) : null });
  } catch (err) {
    console.error('[Verify Change Email Error]', err);
    return res.status(500).json({ error: 'Gagal memperbarui email' });
  }
});

// Verify OTP code & change Password (authenticated)
router.post('/verify-change-password', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.authUser!.uid;
    const { code, newPassword } = req.body || {};

    if (!code || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ error: 'Kode verifikasi dan password baru (min. 6 karakter) wajib diisi.' });
    }

    if (!checkAuthRateLimit(`verify-pw:${uid}`, 10, 10 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak percobaan verifikasi. Coba lagi nanti.' });
    }

    const currentUser = await findUserByUid(uid);
    if (!currentUser) {
      return res.status(404).json({ error: 'Akun tidak ditemukan.' });
    }

    const validCode = await verifyAndConsumeOtpCode({
      email: currentUser.email,
      purpose: 'change-password',
      code: String(code),
    });
    if (!validCode) {
      return res.status(400).json({ error: 'Kode verifikasi salah atau sudah kedaluwarsa.' });
    }

    const updated = await updateUserByUid(uid, (current) => ({
      ...current,
      passwordHash: hashPassword(String(newPassword).trim()),
    }));

    return res.json({ ok: true, user: updated ? sanitizeUser(updated) : null });
  } catch (err) {
    console.error('[Verify Change Password Error]', err);
    return res.status(500).json({ error: 'Gagal mengubah password' });
  }
});

// Reset forgotten password using email OTP code
router.post('/forgot-password', async (req, res) => {
  try {
    const { identifier, code, newPassword } = req.body || {};
    if (!identifier || !code || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ error: 'Email/Username, kode verifikasi, dan password baru (min. 6 karakter) wajib diisi.' });
    }

    const rateKey = `forgot:${getClientIp(req)}:${String(identifier).trim().toLowerCase()}`;
    if (!checkAuthRateLimit(rateKey, 10, 10 * 60 * 1000)) {
      return res.status(429).json({ error: 'Terlalu banyak percobaan reset password. Coba lagi nanti.' });
    }

    const user = await findUserByIdentifier(String(identifier));
    if (!user) {
      return res.status(404).json({ error: 'Akun tidak ditemukan.' });
    }

    const validCode = await verifyAndConsumeOtpCode({
      email: user.email,
      purpose: 'forgot-password',
      code: String(code),
    });
    if (!validCode) {
      return res.status(400).json({ error: 'Kode verifikasi salah atau sudah kedaluwarsa.' });
    }

    await updateUserByUid(user.uid, (current) => ({
      ...current,
      passwordHash: hashPassword(String(newPassword).trim()),
    }));

    return res.json({ ok: true, message: 'Password berhasil direset. Silakan masuk.' });
  } catch (err) {
    console.error('[Forgot Password Error]', err);
    return res.status(500).json({ error: 'Gagal mereset password' });
  }
});

// Get authenticated user profile
router.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    let user = await findUserByUid(req.authUser!.uid);
    if (!user) {
      if (!isDbMongoConnected()) {
        return res.status(503).json({
          error: 'Koneksi database sedang sinkronisasi ulang. Sesi tetap dipertahankan.',
          transient: true,
        });
      }
      return res.status(404).json({ error: 'Akun tidak ditemukan' });
    }
    const detectedCountry = detectRequestCountry(req);
    if (!user.countryCode && detectedCountry) {
      const updated = await updateUserByUid(user.uid, (cur) => ({
        ...cur,
        countryCode: detectedCountry,
      }));
      if (updated) user = updated;
    }
    const preserveOffline = req.query.preserveOffline === '1';
    if (!preserveOffline) {
      user.lastActiveAt = new Date();
      void touchUserLastActive(user.uid);
    }
    try {
      const mongoOk = await connectDB();
      if (mongoOk) {
        const dbCommentCount = await CommentModel.countDocuments({ uid: user.uid });
        if (dbCommentCount > (user.totalCommentsCount || 0)) {
          const synced = await updateUserByUid(user.uid, (cur) => ({
            ...cur,
            totalCommentsCount: Math.max(cur.totalCommentsCount || 0, dbCommentCount),
          }));
          if (synced) user = synced;
        }
      }
    } catch {
      // Keep current totalCommentsCount on transient DB error
    }
    return res.json({ ok: true, user: sanitizeUser(user) });
  } catch (err) {
    console.error('[User Me Error]', err);
    return res.status(500).json({ error: 'Gagal memuat profil' });
  }
});

// Sync real-time connection presence (Online / Offline) with database
router.post('/presence', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const online = Boolean(req.body?.online ?? true);
    const updated = await setUserOnlinePresence(req.authUser!.uid, online);
    if (!updated) {
      return res.status(404).json({ error: 'Akun tidak ditemukan' });
    }
    return res.json({
      ok: true,
      isOnline: online,
      user: sanitizeUser(updated),
    });
  } catch (err) {
    console.error('[User Presence Error]', err);
    return res.status(500).json({ error: 'Gagal menyinkronkan status koneksi' });
  }
});

// Update profile (Foto Profil, Latar, Tema Discord, Dekorasi Avatar Discord, Lencana Telegram & Emoji Status wajib Premium/Founder)
const FREE_BORDERS = new Set(['none', 'classic', 'level-auto', 'rank-bronze']);
const LEVEL_RANK_BORDER_TIERS: Record<string, { name: string; minLevel: number }> = {
  'rank-bronze': { name: 'Bronze Vanguard', minLevel: 1 },
  'rank-silver': { name: 'Silver Sentinel', minLevel: 5 },
  'rank-gold': { name: 'Gold Sovereign', minLevel: 15 },
  'rank-platinum': { name: 'Platinum Paragon', minLevel: 30 },
};

router.put('/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.authUser!.uid;
    const {
      name,
      bio,
      photoUrl,
      bannerUrl,
      activeBorder,
      activeBadge,
      profileTheme,
      profileBgColor,
      statusEmoji,
      countryCode,
    } = req.body || {};

    const existing = await findUserByUid(uid);
    if (!existing) {
      return res.status(404).json({ error: 'Akun tidak ditemukan' });
    }

    const isFounderUser = isFounderAccount(existing);
    const hasPremiumAccess = hasEffectivePremiumAccess(existing);
    const cleanBorder =
      typeof activeBorder === 'string'
        ? activeBorder.trim().toLowerCase().slice(0, 64)
        : undefined;
    const cleanTheme = typeof profileTheme === 'string' ? profileTheme.trim().slice(0, 64) : undefined;
    let cleanBgColor: string | undefined;
    if (typeof profileBgColor === 'string') {
      const trimmedColor = profileBgColor.trim();
      if (trimmedColor === '') {
        cleanBgColor = '';
      } else if (/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(trimmedColor)) {
        cleanBgColor = trimmedColor.toUpperCase();
      } else {
        return res.status(400).json({
          error: 'Format warna latar profil tidak valid. Gunakan kode hex seperti #1A1B26.',
        });
      }
    }

    const existingUnlockedSet = new Set(
      (existing.unlockedStreakFrames || []).map((id) => String(id).trim().toLowerCase())
    );
    const streakTier = cleanBorder
      ? STREAK_FRAME_TIERS.find((t) => t.id === cleanBorder)
      : undefined;
    const bestStreak = Math.max(existing.longestStreak || 0, existing.watchStreak || 0);
    const existingOwnedFrames = new Set(
      (existing.ownedFrames || []).map((id) => String(id).trim().toLowerCase())
    );
    const hasOwnedStoreFrame = Boolean(cleanBorder && existingOwnedFrames.has(cleanBorder));
    const hasExplicitUnlockedFrame = Boolean(
      cleanBorder && (existingUnlockedSet.has(cleanBorder) || hasOwnedStoreFrame)
    );
    const hasUnlockedStreakBorder = Boolean(
      hasExplicitUnlockedFrame ||
        (streakTier &&
          (isFounderUser ||
            existingUnlockedSet.has(streakTier.id) ||
            bestStreak >= streakTier.minStreak))
    );

    if (streakTier && !hasUnlockedStreakBorder) {
      return res.status(403).json({
        error: `Frame animasi ${streakTier.name} terkunci. Capai ${streakTier.minStreak} hari streak nonton beruntun untuk membukanya!`,
      });
    }

    const levelRankTier = cleanBorder ? LEVEL_RANK_BORDER_TIERS[cleanBorder] : undefined;
    const userLevel = Math.max(1, Number(existing.level || 1));
    const hasUnlockedLevelRankBorder = Boolean(
      levelRankTier && (isFounderUser || userLevel >= levelRankTier.minLevel)
    );

    if (levelRankTier && !hasUnlockedLevelRankBorder) {
      return res.status(403).json({
        error: `Bingkai ${levelRankTier.name} terkunci. Capai Level ${levelRankTier.minLevel} untuk membukanya!`,
      });
    }

    const tryingPhotoEdit =
      typeof photoUrl === 'string' &&
      upgradeImageToHd(photoUrl) !== upgradeImageToHd(existing.photoUrl || '');
    const tryingBannerEdit =
      typeof bannerUrl === 'string' && bannerUrl !== (existing.bannerUrl || '');
    const tryingPremiumBorder =
      typeof cleanBorder === 'string' &&
      cleanBorder.length > 0 &&
      !FREE_BORDERS.has(cleanBorder) &&
      !hasUnlockedStreakBorder &&
      !hasUnlockedLevelRankBorder &&
      !hasOwnedStoreFrame &&
      cleanBorder !== String(existing.activeBorder || '').trim().toLowerCase();
    const tryingPremiumTheme =
      typeof cleanTheme === 'string' &&
      cleanTheme !== 'default' &&
      cleanTheme !== (existing.profileTheme || 'default');
    const tryingStatusEmoji =
      typeof statusEmoji === 'string' &&
      statusEmoji !== '' &&
      statusEmoji !== (existing.statusEmoji || '');

    const cleanRequestedBadge = typeof activeBadge === 'string' ? activeBadge.trim() : '';
    if (
      !isFounderUser &&
      cleanRequestedBadge.toLowerCase() === 'verified founder'
    ) {
      return res.status(403).json({
        error: 'Lencana Verified Founder hanya khusus untuk akun Founder.',
      });
    }

    if (
      !hasPremiumAccess &&
      (tryingPhotoEdit ||
        tryingBannerEdit ||
        tryingPremiumBorder ||
        tryingPremiumTheme ||
        tryingStatusEmoji)
    ) {
      return res.status(403).json({
        error:
          'Foto Profil, Latar Belakang, Tema Discord, Dekorasi Avatar 3D, & Emoji Status khusus akun Premium! Upgrade ke Premium terlebih dahulu.',
      });
    }

    const updated = await updateUserByUid(uid, (current) => {
      const currentIsFounder = isFounderAccount(current);
      const currentHasPremium = hasEffectivePremiumAccess(current);

      let nextName = current.name;
      if (typeof name === 'string' && name.trim().length > 0) {
        const candidate = name.trim().slice(0, 50);
        if (candidate.toLowerCase() === 'verzonfounder' && !currentIsFounder) {
          nextName = current.name;
        } else {
          nextName = candidate;
        }
      }

      const nextBio =
        typeof bio === 'string' ? bio.trim().slice(0, 160) : current.bio || '';

      const nextPhoto =
        currentHasPremium && typeof photoUrl === 'string'
          ? photoUrl.slice(0, 6_000_000)
          : current.photoUrl;

      const nextBanner =
        currentHasPremium && typeof bannerUrl === 'string'
          ? bannerUrl.slice(0, 6_000_000)
          : current.bannerUrl;

      let nextBorder = current.activeBorder || 'none';
      if (typeof cleanBorder === 'string' && cleanBorder.length > 0) {
        if (
          currentHasPremium ||
          FREE_BORDERS.has(cleanBorder) ||
          hasUnlockedStreakBorder ||
          hasUnlockedLevelRankBorder
        ) {
          nextBorder = cleanBorder;
        }
      }

      let nextBadge = current.activeBadge;
      if (typeof activeBadge === 'string') {
        const trimmedBadge = activeBadge.trim().slice(0, 32);
        if (currentIsFounder) {
          nextBadge = trimmedBadge || 'Verified Founder';
        } else if (currentHasPremium) {
          nextBadge =
            trimmedBadge && trimmedBadge.toLowerCase() !== 'verified founder'
              ? trimmedBadge
              : 'Verified VIP';
        } else {
          nextBadge = 'Member';
        }
      } else if (
        !currentIsFounder &&
        String(current.activeBadge || '').trim().toLowerCase() === 'verified founder'
      ) {
        nextBadge = currentHasPremium ? 'Verified VIP' : 'Member';
      }

      let nextTheme = current.profileTheme || 'default';
      if (typeof cleanTheme === 'string' && cleanTheme.length > 0) {
        nextTheme = currentHasPremium ? cleanTheme : 'default';
      }

      const nextBgColor =
        typeof cleanBgColor === 'string' ? cleanBgColor : current.profileBgColor || '';

      let nextStatusEmoji = current.statusEmoji || '';
      if (typeof statusEmoji === 'string') {
        nextStatusEmoji = currentHasPremium ? statusEmoji.trim().slice(0, 40) : '';
      }

      const cleanCountry =
        typeof countryCode === 'string' && /^[A-Za-z]{2}$/.test(countryCode.trim())
          ? countryCode.trim().toUpperCase()
          : current.countryCode || detectRequestCountry(req);

      return {
        ...current,
        name: nextName,
        bio: nextBio,
        photoUrl: nextPhoto,
        bannerUrl: nextBanner,
        activeBorder: nextBorder,
        activeBadge: nextBadge,
        profileTheme: nextTheme,
        profileBgColor: nextBgColor,
        statusEmoji: nextStatusEmoji,
        countryCode: cleanCountry,
      };
    });

    if (!updated) {
      return res.status(404).json({ error: 'Akun tidak ditemukan' });
    }
    return res.json({ ok: true, user: sanitizeUser(updated) });
  } catch (err) {
    console.error('[Profile Update Error]', err);
    return res.status(500).json({ error: 'Gagal memperbarui profil' });
  }
});

// Direct upgrade endpoint locked for members (must checkout via Pakasir /api/payment/create-transaction)
router.post('/upgrade', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!(await ensureFounderActor(req))) {
      return res.status(402).json({
        error: 'Silakan selesaikan pembayaran paket VIP via Pakasir untuk mengaktifkan Premium.',
      });
    }
    const uid = req.authUser!.uid;
    const updated = await updateUserByUid(uid, (current) => ({
      ...current,
      isPremium: true,
      isVerified: true,
    }));
    if (!updated) return res.status(404).json({ error: 'Akun tidak ditemukan' });
    return res.json({ ok: true, user: sanitizeUser(updated) });
  } catch (err) {
    console.error('[Upgrade Error]', err);
    return res.status(500).json({ error: 'Gagal memproses upgrade' });
  }
});

// Toggle Premium preview mode (Founder only)
router.post('/toggle-ad-preview', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.authUser!.uid;
    const updated = await updateUserByUid(uid, (current) => {
      if (current.role !== 'founder') return current;
      return {
        ...current,
        isPremium: !current.isPremium,
      };
    });
    if (!updated) return res.status(404).json({ error: 'Akun tidak ditemukan' });
    return res.json({ ok: true, user: sanitizeUser(updated) });
  } catch {
    return res.status(500).json({ error: 'Gagal mengubah mode preview' });
  }
});

// Record watch history & grant daily watch + episode EXP + Streak Frame rewards
router.post('/history', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.authUser!.uid;
    const { id, type, title, poster, episodeId, episodeTitle, episodeNumber, progress } =
      req.body || {};

    if (!id || !episodeId || !title) {
      return res.status(400).json({ error: 'Data riwayat tontonan tidak lengkap' });
    }

    const todayStr = getJakartaDateString(0);
    const yesterdayStr = getJakartaDateString(-1);

    let expGained = 0;
    let dailyBonusGained = 0;
    let dailyTaskCoins = 0;
    let levelUp = false;
    let coinsGained = 0;
    let finalCoins = 0;
    let finalStreak = 1;
    let finalLongestStreak = 1;
    let finalLevel = 1;
    let isDoubleExp = false;
    let newlyUnlockedFrame: { id: string; name: string; minStreak: number } | null = null;

    let watchedNewEpisode = false;

    const updated = await updateUserByUid(uid, (current) => {
      const hasValidPremium = Boolean(
        current.role === 'founder' ||
          (current.isPremium &&
            (!current.premiumExpiryDate ||
              new Date(current.premiumExpiryDate).getTime() >= Date.now()))
      );
      const multiplier = hasValidPremium ? 2 : 1;
      isDoubleExp = multiplier === 2;

      const alreadyWatchedEpisode = current.watchHistory.some(
        (h: WatchHistoryItem) => h.episodeId === episodeId
      );
      watchedNewEpisode = !alreadyWatchedEpisode;
      const baseEpisodeExp = (alreadyWatchedEpisode ? 10 : 30) * multiplier;

      const isNewDay = current.lastWatchDate !== todayStr;
      let nextStreak = current.watchStreak || 0;
      let nextDailyCount = current.dailyEpisodesWatched || 0;

      if (isNewDay) {
        nextStreak = current.lastWatchDate === yesterdayStr ? nextStreak + 1 : 1;
        nextDailyCount = 1;
        dailyBonusGained = (nextStreak >= 2 ? 75 : 50) * multiplier;
        dailyTaskCoins = current.role === 'founder' ? 0 : nextStreak >= 3 ? 50 : 25;
      } else {
        nextStreak = Math.max(1, nextStreak);
        nextDailyCount = current.lastWatchDate === todayStr ? nextDailyCount + 1 : 1;
      }

      const nextLongestStreak = Math.max(current.longestStreak || 0, nextStreak);
      const existingDates = Array.isArray(current.streakDates) ? [...current.streakDates] : [];
      if (!existingDates.includes(todayStr)) {
        existingDates.push(todayStr);
      }
      const nextStreakDates = Array.from(new Set(existingDates)).sort().slice(-30);

      const prevUnlocked = new Set(Array.isArray(current.unlockedStreakFrames) ? current.unlockedStreakFrames : []);
      const nextUnlocked = new Set(prevUnlocked);
      for (const tier of STREAK_FRAME_TIERS) {
        if (current.role === 'founder' || nextLongestStreak >= tier.minStreak) {
          if (!prevUnlocked.has(tier.id)) {
            newlyUnlockedFrame = { id: tier.id, name: tier.name, minStreak: tier.minStreak };
          }
          nextUnlocked.add(tier.id);
        }
      }

      expGained = baseEpisodeExp + dailyBonusGained;
      const expRes = applyExpAndLevelRewards(current, expGained);
      levelUp = expRes.levelUp;
      coinsGained = expRes.coinsGained;
      finalCoins = expRes.nextCoins + dailyTaskCoins;

      finalStreak = nextStreak;
      finalLongestStreak = nextLongestStreak;
      finalLevel = expRes.nextLevel;

      const filtered = current.watchHistory.filter((h: WatchHistoryItem) => h.id !== id);
      const entry: WatchHistoryItem = {
        id: String(id),
        type: type === 'donghua' ? 'donghua' : type === 'movie' ? 'movie' : 'anime',
        title: String(title),
        poster: String(poster || ''),
        episodeId: String(episodeId),
        episodeTitle: String(episodeTitle || `Episode ${episodeNumber || 1}`),
        episodeNumber: String(episodeNumber || '1'),
        progress: Math.min(100, Math.max(5, Number(progress) || 35)),
        updatedAt: new Date().toISOString(),
      };

      const nextActiveBorder =
        newlyUnlockedFrame && (!current.activeBorder || current.activeBorder === 'classic' || current.activeBorder === 'none')
          ? newlyUnlockedFrame.id
          : current.activeBorder;

      return {
        ...current,
        level: expRes.nextLevel,
        exp: expRes.nextExp,
        coins: expRes.nextCoins + dailyTaskCoins,
        totalCoinsEarned: expRes.nextTotalCoinsEarned + dailyTaskCoins,
        activeBorder: nextActiveBorder,
        lastWatchDate: todayStr,
        watchStreak: nextStreak,
        longestStreak: nextLongestStreak,
        streakDates: nextStreakDates,
        unlockedStreakFrames: Array.from(nextUnlocked),
        dailyEpisodesWatched: nextDailyCount,
        totalEpisodesWatched: (current.totalEpisodesWatched || 0) + 1,
        totalWatchMinutes: Math.max(
          (current.totalWatchMinutes || 0) + 5,
          ((current.totalEpisodesWatched || 0) + 1) * 18
        ),
        watchHistory: [entry, ...filtered].slice(0, 30),
      };
    });

    if (!updated) {
      return res.status(404).json({ error: 'Akun tidak ditemukan' });
    }

    const cleanTitle = String(title).trim().slice(0, 60);
    const epLabel = String(episodeTitle || `Episode ${episodeNumber || 1}`).trim().slice(0, 40);

    if (levelUp) {
      void recordClanActivity({
        actorUid: uid,
        actorName: updated.name,
        actorPhoto: updated.photoUrl,
        type: 'level_up',
        title: `Naik ke Level ${finalLevel}`,
        detail: `+${expGained} EXP · Menonton ${cleanTitle}`,
        expGained,
        newLevel: finalLevel,
        streakDay: finalStreak,
      });
    }

    if (dailyBonusGained > 0) {
      void recordClanActivity({
        actorUid: uid,
        actorName: updated.name,
        actorPhoto: updated.photoUrl,
        type: 'mission_complete',
        title: `Misi Harian & Streak ${finalStreak} Hari Selesai`,
        detail: `+${dailyBonusGained} Bonus EXP Harian · ${cleanTitle}`,
        expGained: dailyBonusGained,
        streakDay: finalStreak,
      });
    } else if (watchedNewEpisode) {
      void recordClanActivity({
        actorUid: uid,
        actorName: updated.name,
        actorPhoto: updated.photoUrl,
        type: 'mission_complete',
        title: 'Misi Tontonan Episode Selesai',
        detail: `+${expGained} EXP · ${cleanTitle} (${epLabel})`,
        expGained,
        streakDay: finalStreak,
      });
    }

    const unlockedFrame = newlyUnlockedFrame as {
      id: string;
      name: string;
      minStreak: number;
    } | null;
    if (unlockedFrame) {
      void recordClanActivity({
        actorUid: uid,
        actorName: updated.name,
        actorPhoto: updated.photoUrl,
        type: 'mission_complete',
        title: `Misi Streak ${unlockedFrame.minStreak} Hari Tercapai`,
        detail: `Membuka hadiah frame ${unlockedFrame.name}`,
        streakDay: finalStreak,
      });
    }

    if (dailyTaskCoins > 0) {
      void recordCoinLedgerEntry({
        uid,
        type: 'milestone_bonus',
        amount: dailyTaskCoins,
        balanceAfter: Math.max(0, finalCoins - coinsGained),
        note: `Misi Nonton Harian (${finalStreak} hari streak) · ${cleanTitle}`,
      });
    }

    if (coinsGained > 0) {
      void recordCoinLedgerEntry({
        uid,
        type: 'level_up',
        amount: coinsGained,
        balanceAfter: finalCoins,
        note: `Naik ke Level ${finalLevel} dari menonton ${cleanTitle}`,
      });
    }

    return res.json({
      ok: true,
      expGained,
      dailyBonusGained,
      streak: finalStreak,
      longestStreak: finalLongestStreak,
      levelUp,
      newLevel: finalLevel,
      coinsGained: coinsGained + dailyTaskCoins,
      newCoins: finalCoins,
      isDoubleExp,
      newlyUnlockedFrame,
      user: sanitizeUser(updated),
    });
  } catch (err) {
    console.error('[History Error]', err);
    return res.status(500).json({ error: 'Gagal menyimpan history' });
  }
});

// Record live watch duration (in minutes) & grant dynamic EXP (+15 EXP/min, +30 VIP/Founder)
router.post('/watch-duration', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.authUser!.uid;
    // Strict anti-farming guard: max 1 claim per 45s and capped to 1 min per call
    if (!tryClaimWatchDurationWindow(uid)) {
      const existing = await findUserByUid(uid);
      return res.json({
        ok: true,
        throttled: true,
        expGained: 0,
        minutesAdded: 0,
        coinsGained: 0,
        levelUp: false,
        newLevel: existing?.level || 1,
        newCoins: existing?.coins || 0,
        user: existing ? sanitizeUser(existing) : undefined,
      });
    }

    const rawMinutes = Number(req.body?.minutes ?? 1);
    const minutes = Math.min(2, Math.max(1, Math.round(rawMinutes || 1)));
    const cleanTitle = String(req.body?.title || 'Anime').trim().slice(0, 60);

    let expGained = 0;
    let levelUp = false;
    let finalLevel = 1;
    let coinsGained = 0;
    let finalCoins = 0;
    let isDoubleExp = false;
    let finalWatchMinutes = 0;

    const updated = await updateUserByUid(uid, (current) => {
      const hasValidPremium = Boolean(
        current.role === 'founder' ||
          (current.isPremium &&
            (!current.premiumExpiryDate ||
              new Date(current.premiumExpiryDate).getTime() >= Date.now()))
      );
      const multiplier = hasValidPremium ? 2 : 1;
      isDoubleExp = multiplier === 2;

      expGained = minutes * 15 * multiplier;
      const expRes = applyExpAndLevelRewards(current, expGained);
      levelUp = expRes.levelUp;
      coinsGained = expRes.coinsGained;
      finalCoins = expRes.nextCoins;
      finalLevel = expRes.nextLevel;

      const baseMinutes = Math.max(
        current.totalWatchMinutes || 0,
        (current.totalEpisodesWatched || current.watchHistory?.length || 0) * 18
      );
      finalWatchMinutes = baseMinutes + minutes;

      return {
        ...current,
        level: expRes.nextLevel,
        exp: expRes.nextExp,
        coins: expRes.nextCoins,
        totalCoinsEarned: expRes.nextTotalCoinsEarned,
        totalWatchMinutes: finalWatchMinutes,
      };
    });

    if (!updated) {
      return res.status(404).json({ error: 'Akun tidak ditemukan' });
    }

    if (levelUp) {
      void recordClanActivity({
        actorUid: uid,
        actorName: updated.name,
        actorPhoto: updated.photoUrl,
        type: 'level_up',
        title: `Naik ke Level ${finalLevel}`,
        detail: `+${expGained} EXP dari durasi menonton ${cleanTitle}`,
        expGained,
        newLevel: finalLevel,
        streakDay: updated.watchStreak || 1,
      });
    }

    if (coinsGained > 0) {
      void recordCoinLedgerEntry({
        uid,
        type: 'level_up',
        amount: coinsGained,
        balanceAfter: finalCoins,
        note: `Naik ke Level ${finalLevel} dari durasi menonton ${cleanTitle}`,
      });
    }

    return res.json({
      ok: true,
      expGained,
      minutesAdded: minutes,
      totalWatchMinutes: finalWatchMinutes,
      levelUp,
      newLevel: finalLevel,
      coinsGained,
      newCoins: finalCoins,
      isDoubleExp,
      user: sanitizeUser(updated),
    });
  } catch (err) {
    console.error('[Watch Duration Error]', err);
    return res.status(500).json({ error: 'Gagal memperbarui durasi tontonan' });
  }
});

// Toggle bookmark
router.post('/bookmark', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.authUser!.uid;
    const { id, type, title, poster, rating, status } = req.body || {};
    if (!id || !title) {
      return res.status(400).json({ error: 'Data bookmark tidak lengkap' });
    }

    let bookmarked = false;
    const updated = await updateUserByUid(uid, (current) => {
      const exists = current.bookmarks.some(
        (b: BookmarkItem) => b.id === id && b.type === type
      );
      if (exists) {
        bookmarked = false;
        return {
          ...current,
          bookmarks: current.bookmarks.filter(
            (b: BookmarkItem) => !(b.id === id && b.type === type)
          ),
        };
      }
      bookmarked = true;
      return {
        ...current,
        bookmarks: [
          {
            id: String(id),
            type: (type === 'donghua' ? 'donghua' : type === 'movie' ? 'movie' : 'anime') as 'anime' | 'donghua' | 'movie',
            title: String(title),
            poster: String(poster || ''),
            rating: String(rating || '8.0'),
            status: String(status || 'Ongoing'),
            addedAt: new Date().toISOString(),
          },
          ...current.bookmarks,
        ].slice(0, 100),
      };
    });

    if (!updated) {
      return res.status(404).json({ error: 'Akun tidak ditemukan' });
    }
    return res.json({ ok: true, bookmarked, user: sanitizeUser(updated) });
  } catch (err) {
    console.error('[Bookmark Error]', err);
    return res.status(500).json({ error: 'Gagal menyimpan bookmark' });
  }
});

// Toggle episode bookmark (Watch Later)
router.post('/episode-bookmark', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.authUser!.uid;
    const { id, type, title, poster, episodeId, episodeTitle, episodeNumber } = req.body || {};
    if (!episodeId || !title) {
      return res.status(400).json({ error: 'Data episode bookmark tidak lengkap' });
    }

    let bookmarked = false;
    const updated = await updateUserByUid(uid, (current: any) => {
      const eps = current.episodeBookmarks || [];
      const exists = eps.some((b: any) => b.episodeId === episodeId);
      if (exists) {
        bookmarked = false;
        return {
          ...current,
          episodeBookmarks: eps.filter((b: any) => b.episodeId !== episodeId),
        };
      }
      bookmarked = true;
      return {
        ...current,
        episodeBookmarks: [
          {
            id: String(id),
            type: (type === 'donghua' ? 'donghua' : type === 'movie' ? 'movie' : 'anime') as 'anime' | 'donghua' | 'movie',
            title: String(title),
            poster: String(poster || ''),
            episodeId: String(episodeId),
            episodeTitle: String(episodeTitle || ''),
            episodeNumber: String(episodeNumber || '1'),
            addedAt: new Date().toISOString(),
          },
          ...eps,
        ].slice(0, 100),
      };
    });

    if (!updated) {
      return res.status(404).json({ error: 'Akun tidak ditemukan' });
    }
    return res.json({ ok: true, bookmarked, user: sanitizeUser(updated) });
  } catch (err) {
    console.error('[Episode Bookmark Error]', err);
    return res.status(500).json({ error: 'Gagal menyimpan episode bookmark' });
  }
});

// =========================================================================
// FOUNDER EXCLUSIVE: REAL-TIME USER MONITOR + SINGLE & MASS BAN CONTROLS
// =========================================================================

async function ensureFounderActor(req: AuthenticatedRequest): Promise<boolean> {
  if (!req.authUser) return false;
  if (req.authUser.role !== 'founder' && req.authUser.uid !== '00000') return false;
  const actor = await findUserByUid(req.authUser.uid);
  return Boolean(actor && (actor.role === 'founder' || actor.uid === '00000'));
}

function buildFounderUserItem(u: ReturnType<typeof sanitizeUser>) {
  const nowMs = Date.now();
  const lastActiveMs = u.lastActiveAt ? new Date(u.lastActiveAt).getTime() : 0;
  const lastLoginMs = u.lastLoginAt
    ? new Date(u.lastLoginAt).getTime()
    : u.createdAt
    ? new Date(u.createdAt).getTime()
    : lastActiveMs;

  const isOnline = lastActiveMs > 0 && nowMs - lastActiveMs < 3 * 60 * 1000;
  const isRecentlyLoggedIn = lastLoginMs > 0 && nowMs - lastLoginMs < 60 * 60 * 1000;

  return {
    uid: u.uid,
    username: u.username,
    email: u.email,
    name: u.name,
    photoUrl: u.photoUrl || '',
    role: u.role,
    isPremium: Boolean(u.isPremium || u.role === 'founder'),
    isVerified: Boolean(u.isVerified || u.isPremium || u.role === 'founder'),
    activeBadge: u.activeBadge || 'Member',
    activeBorder: u.activeBorder || 'classic',
    level: u.role === 'founder' ? 999999 : u.level || 1,
    exp: u.exp || 0,
    coins: u.coins || 0,
    charisma: u.charisma || 0,
    statusEmoji: u.statusEmoji || '',
    bio: u.bio || '',
    totalCoinsEarned: u.totalCoinsEarned || 0,
    totalCoinsSpent: u.totalCoinsSpent || 0,
    totalGiftsSent: u.totalGiftsSent || 0,
    totalGiftsReceived: u.totalGiftsReceived || 0,
    premiumPlan: u.role === 'founder' ? 'Founder Lifetime' : u.premiumPlan || '',
    premiumExpiryDate: u.premiumExpiryDate ? new Date(u.premiumExpiryDate).toISOString() : null,
    countryCode: (u.countryCode || 'ID').toUpperCase(),
    watchStreak: u.watchStreak || 0,
    checkInStreak: u.checkInStreak || 0,
    totalEpisodesWatched: u.totalEpisodesWatched || 0,
    totalWatchMinutes: u.totalWatchMinutes || 0,
    totalCommentsCount: u.totalCommentsCount || 0,
    isBanned: Boolean(u.isBanned && u.role !== 'founder'),
    bannedAt: u.bannedAt ? new Date(u.bannedAt).toISOString() : '',
    banReason: u.banReason || '',
    lastActiveAt: lastActiveMs > 0 ? new Date(lastActiveMs).toISOString() : '',
    lastLoginAt: lastLoginMs > 0 ? new Date(lastLoginMs).toISOString() : '',
    createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : '',
    isOnline,
    isRecentlyLoggedIn,
  };
}

// GET /api/user/founder/users — List all users & newly logged in users in real-time (Founder only)
router.get('/founder/users', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!(await ensureFounderActor(req))) {
      return res.status(403).json({ error: 'Akses ditolak. Fitur ini khusus untuk Founder.' });
    }

    const rawUsers = await listAllUsersForFounder();
    const mapped = rawUsers.map((u) => buildFounderUserItem(sanitizeUser(u)));

    mapped.sort((a, b) => {
      if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
      const aTime = new Date(a.lastLoginAt || a.lastActiveAt || a.createdAt || 0).getTime();
      const bTime = new Date(b.lastLoginAt || b.lastActiveAt || b.createdAt || 0).getTime();
      return bTime - aTime;
    });

    const stats = {
      total: mapped.length,
      online: mapped.filter((u) => u.isOnline).length,
      recentLogins: mapped.filter((u) => u.isRecentlyLoggedIn).length,
      banned: mapped.filter((u) => u.isBanned).length,
      vip: mapped.filter((u) => u.isPremium && u.role !== 'founder').length,
      members: mapped.filter((u) => u.role !== 'founder').length,
    };

    return res.json({
      ok: true,
      serverTime: new Date().toISOString(),
      stats,
      users: mapped,
    });
  } catch (err) {
    console.error('[Founder Users Error]', err);
    return res.status(500).json({ error: 'Gagal memuat daftar pengguna Founder' });
  }
});

// POST /api/user/founder/ban — Ban or Unban a specific user in real-time (Founder only)
router.post('/founder/ban', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!(await ensureFounderActor(req))) {
      return res.status(403).json({ error: 'Akses ditolak. Fitur ini khusus untuk Founder.' });
    }

    const { targetUid, banned, reason } = req.body || {};
    const cleanUid = String(targetUid || '').trim();
    if (!cleanUid) {
      return res.status(400).json({ error: 'UID pengguna target wajib diisi.' });
    }

    const result = await setUserBanStatus(cleanUid, Boolean(banned), String(reason || ''));
    if (result.blockedFounder) {
      return res.status(400).json({ error: 'Akun Founder tidak dapat dibanned.' });
    }
    if (!result.user) {
      return res.status(404).json({ error: 'Pengguna target tidak ditemukan.' });
    }

    return res.json({
      ok: true,
      user: buildFounderUserItem(sanitizeUser(result.user)),
    });
  } catch (err) {
    console.error('[Founder Ban User Error]', err);
    return res.status(500).json({ error: 'Gagal memperbarui status ban pengguna' });
  }
});

// POST /api/user/founder/ban-all — Mass Ban or Unban all non-founder users in real-time (Founder only)
router.post('/founder/ban-all', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!(await ensureFounderActor(req))) {
      return res.status(403).json({ error: 'Akses ditolak. Fitur ini khusus untuk Founder.' });
    }

    const { banned, reason } = req.body || {};
    const affectedCount = await setAllUsersBanStatus(Boolean(banned), String(reason || ''));

    return res.json({
      ok: true,
      banned: Boolean(banned),
      affectedCount,
    });
  } catch (err) {
    console.error('[Founder Ban All Error]', err);
    return res.status(500).json({ error: 'Gagal memproses aksi ban massal' });
  }
});

// POST /api/user/founder/control — Full Founder control over any user account (VIP, Level, Coin Stats, Verified, Badge)
router.post('/founder/control', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!(await ensureFounderActor(req))) {
      return res.status(403).json({ error: 'Akses ditolak. Fitur ini khusus untuk Founder.' });
    }

    const {
      targetUid,
      vipAction,
      vipDays,
      vipPlan,
      level,
      exp,
      expDelta,
      coins,
      coinDelta,
      totalCoinsEarned,
      totalCoinsSpent,
      totalGiftsSent,
      totalGiftsReceived,
      coinNote,
      isVerified,
      activeBadge,
      activeBorder,
      statusEmoji,
      charisma,
      charismaDelta,
      watchStreak,
      checkInStreak,
      totalEpisodesWatched,
      totalWatchMinutes,
      totalCommentsCount,
      notificationTitle,
      notificationMessage,
      banAction,
      banReason,
    } = req.body || {};

    const cleanUid = String(targetUid || '').trim();
    if (!cleanUid) {
      return res.status(400).json({ error: 'UID pengguna target wajib diisi.' });
    }

    const existing = await findUserByUid(cleanUid);
    if (!existing) {
      return res.status(404).json({ error: 'Pengguna target tidak ditemukan.' });
    }
    if (existing.role === 'founder' && existing.uid !== req.authUser!.uid) {
      return res.status(400).json({ error: 'Akun Founder lain tidak dapat dimodifikasi.' });
    }

    const prevCoins = Math.max(0, Math.floor(Number(existing.coins || 0)));
    let nextCoinsAfter = prevCoins;

    const updated = await updateUserByUid(cleanUid, (current) => {
      const next = { ...current };

      // 1. VIP Subscription Controls
      if (vipAction === 'revoke') {
        next.isPremium = false;
        next.premiumPlan = '';
        next.premiumExpiryDate = '';
        if (next.activeBadge === 'Verified VIP') {
          next.activeBadge = 'Member';
        }
      } else if (vipAction === 'grant' || vipAction === 'extend') {
        const daysNum = Math.max(1, Math.min(3650, Math.floor(Number(vipDays) || 30)));
        const existingExpiryMs = current.premiumExpiryDate
          ? new Date(current.premiumExpiryDate).getTime()
          : 0;
        const baseMs =
          vipAction === 'extend' && current.isPremium && existingExpiryMs > Date.now()
            ? existingExpiryMs
            : Date.now();
        next.isPremium = true;
        next.isVerified = true;
        next.premiumExpiryDate = new Date(baseMs + daysNum * 86_400_000).toISOString();
        next.premiumPlan =
          typeof vipPlan === 'string' && vipPlan.trim()
            ? vipPlan.trim().slice(0, 64)
            : daysNum >= 365
            ? 'VIP Immortal (Founder Grant)'
            : daysNum >= 60
            ? 'VIP Pro (Founder Grant)'
            : `VIP ${daysNum} Hari (Founder Grant)`;
        if (!next.activeBadge || next.activeBadge === 'Member') {
          next.activeBadge = 'Verified VIP';
        }
      }

      // 2. Charisma & Likes Control
      if (charismaDelta !== undefined && charismaDelta !== null && Number.isFinite(Number(charismaDelta))) {
        const cDelta = Math.trunc(Number(charismaDelta));
        const curCharisma = Math.max(0, Math.floor(Number(current.charisma || 0)));
        next.charisma = Math.max(0, Math.min(100_000_000, curCharisma + cDelta));
      } else if (charisma !== undefined && charisma !== null && Number.isFinite(Number(charisma))) {
        const parsedCharisma = Math.max(0, Math.min(100_000_000, Math.floor(Number(charisma))));
        next.charisma = parsedCharisma;
      }

      // 3. Level & EXP Control
      if (expDelta !== undefined && expDelta !== null && Number.isFinite(Number(expDelta))) {
        const eDelta = Math.trunc(Number(expDelta));
        const curExp = Math.max(0, Math.floor(Number(current.exp || 0)));
        next.exp = Math.max(0, Math.min(100_000_000, curExp + eDelta));
      } else if (exp !== undefined && exp !== null && Number.isFinite(Number(exp))) {
        next.exp = Math.max(0, Math.min(100_000_000, Math.floor(Number(exp))));
      }

      if (level !== undefined && level !== null && current.role !== 'founder') {
        const parsedLevel = Math.floor(Number(level));
        if (Number.isFinite(parsedLevel) && parsedLevel >= 1 && parsedLevel <= 99999) {
          next.level = parsedLevel;
        }
      }

      // 4. Streak & Watch Metric Controls
      if (watchStreak !== undefined && watchStreak !== null && Number.isFinite(Number(watchStreak))) {
        next.watchStreak = Math.max(0, Math.min(3650, Math.floor(Number(watchStreak))));
      }
      if (checkInStreak !== undefined && checkInStreak !== null && Number.isFinite(Number(checkInStreak))) {
        next.checkInStreak = Math.max(0, Math.min(3650, Math.floor(Number(checkInStreak))));
      }
      if (totalEpisodesWatched !== undefined && totalEpisodesWatched !== null && Number.isFinite(Number(totalEpisodesWatched))) {
        next.totalEpisodesWatched = Math.max(0, Math.min(1_000_000, Math.floor(Number(totalEpisodesWatched))));
      }
      if (totalWatchMinutes !== undefined && totalWatchMinutes !== null && Number.isFinite(Number(totalWatchMinutes))) {
        next.totalWatchMinutes = Math.max(0, Math.min(50_000_000, Math.floor(Number(totalWatchMinutes))));
      }
      if (totalCommentsCount !== undefined && totalCommentsCount !== null && Number.isFinite(Number(totalCommentsCount))) {
        next.totalCommentsCount = Math.max(0, Math.min(1_000_000, Math.floor(Number(totalCommentsCount))));
      }

      // 5. Coin Balances & Stats
      const curCoins = Math.max(0, Math.floor(Number(current.coins || 0)));
      if (coinDelta !== undefined && coinDelta !== null && Number.isFinite(Number(coinDelta))) {
        const delta = Math.trunc(Number(coinDelta));
        const targetCoins = Math.max(0, Math.min(50_000_000, curCoins + delta));
        next.coins = targetCoins;
        if (delta > 0 && totalCoinsEarned === undefined) {
          next.totalCoinsEarned = Math.max(0, Math.floor(Number(current.totalCoinsEarned || 0))) + delta;
        } else if (delta < 0 && totalCoinsSpent === undefined) {
          next.totalCoinsSpent = Math.max(0, Math.floor(Number(current.totalCoinsSpent || 0))) + Math.abs(delta);
        }
      } else if (coins !== undefined && coins !== null) {
        const parsedCoins = Math.floor(Number(coins));
        if (Number.isFinite(parsedCoins) && parsedCoins >= 0 && parsedCoins <= 50_000_000) {
          next.coins = parsedCoins;
          const diff = parsedCoins - curCoins;
          if (diff > 0 && totalCoinsEarned === undefined) {
            next.totalCoinsEarned = Math.max(0, Math.floor(Number(current.totalCoinsEarned || 0))) + diff;
          }
        }
      }

      if (totalCoinsEarned !== undefined && totalCoinsEarned !== null) {
        const parsed = Math.floor(Number(totalCoinsEarned));
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100_000_000) {
          next.totalCoinsEarned = parsed;
        }
      }

      if (totalCoinsSpent !== undefined && totalCoinsSpent !== null) {
        const parsed = Math.floor(Number(totalCoinsSpent));
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100_000_000) {
          next.totalCoinsSpent = parsed;
        }
      }

      if (totalGiftsSent !== undefined && totalGiftsSent !== null) {
        const parsed = Math.floor(Number(totalGiftsSent));
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100_000) {
          next.totalGiftsSent = parsed;
        }
      }

      if (totalGiftsReceived !== undefined && totalGiftsReceived !== null) {
        const parsed = Math.floor(Number(totalGiftsReceived));
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100_000) {
          next.totalGiftsReceived = parsed;
        }
      }

      // 6. Profile Customization (Badges, Frame Borders, Emoji, Verified)
      if (typeof isVerified === 'boolean' && current.role !== 'founder') {
        next.isVerified = isVerified;
      }

      if (typeof activeBadge === 'string' && activeBadge.trim() && current.role !== 'founder') {
        next.activeBadge = activeBadge.trim().slice(0, 40);
      }

      if (typeof activeBorder === 'string' && activeBorder.trim() && current.role !== 'founder') {
        next.activeBorder = activeBorder.trim().slice(0, 64);
      }

      if (typeof statusEmoji === 'string') {
        next.statusEmoji = statusEmoji.trim().slice(0, 8);
      }

      // 7. Ban / Unban Account Status
      if (banAction === 'ban' && current.role !== 'founder') {
        next.isBanned = true;
        next.bannedAt = new Date();
        next.banReason = typeof banReason === 'string' && banReason.trim()
          ? banReason.trim().slice(0, 200)
          : 'Diblokir oleh Founder';
      } else if (banAction === 'unban' && current.role !== 'founder') {
        next.isBanned = false;
        next.bannedAt = null;
        next.banReason = '';
      }

      nextCoinsAfter = Math.max(0, Math.floor(Number(next.coins || 0)));
      return next;
    });

    if (!updated) {
      return res.status(404).json({ error: 'Gagal memperbarui akun pengguna.' });
    }

    // Record coin audit ledger if balance shifted
    const effectiveDelta = nextCoinsAfter - prevCoins;
    if (effectiveDelta !== 0) {
      await recordCoinLedgerEntry({
        uid: cleanUid,
        type: 'founder_adjust',
        amount: effectiveDelta,
        balanceAfter: nextCoinsAfter,
        peerUid: req.authUser!.uid,
        peerName: 'VerzonFounder',
        peerUsername: 'verzonfounder',
        note:
          typeof coinNote === 'string' && coinNote.trim()
            ? coinNote.trim().slice(0, 180)
            : `Penyesuaian saldo koin oleh Founder (${effectiveDelta > 0 ? `+${effectiveDelta}` : effectiveDelta} Koin)`,
      });
    }

    // Broadcast charisma/likes update in real-time
    if (updated.charisma !== undefined) {
      broadcastSystemEvent({
        type: 'user:charisma_updated',
        uid: cleanUid,
        charisma: updated.charisma,
      });
    }

    // Send direct system notification to user if requested
    if (typeof notificationMessage === 'string' && notificationMessage.trim()) {
      const founderUser = await findUserByUid(req.authUser!.uid);
      await createNotification({
        uid: cleanUid,
        type: 'system',
        title:
          typeof notificationTitle === 'string' && notificationTitle.trim()
            ? notificationTitle.trim().slice(0, 140)
            : 'Pesan Resmi Founder Verzon',
        message: notificationMessage.trim().slice(0, 360),
        link: '/profile',
        actorUid: req.authUser!.uid,
        actorName: founderUser?.name || 'Verzon Founder',
        actorPhoto: founderUser?.photoUrl || '',
      });
    }

    return res.json({
      ok: true,
      user: buildFounderUserItem(sanitizeUser(updated)),
    });
  } catch (err) {
    console.error('[Founder Control Error]', err);
    return res.status(500).json({ error: 'Gagal memproses kontrol akun Founder' });
  }
});

// GET /api/user/founder/transactions — Global payment & coin ledger transaction history (Founder only)
router.get('/founder/transactions', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!(await ensureFounderActor(req))) {
      return res.status(403).json({ error: 'Akses ditolak. Fitur ini khusus untuk Founder.' });
    }

    await connectDB();
    const allUsers = await listAllUsersForFounder();
    const userMap = new Map(
      allUsers.map((u) => [
        u.uid,
        { name: u.name || 'User', username: u.username || '', email: u.email || '' },
      ])
    );

    let paymentsRaw: Array<ITransaction & { createdAt?: Date | string }> = [];
    let coinLedgerRaw: Array<ICoinTransaction & { createdAt?: Date | string }> = [];

    if (isDbMongoConnected()) {
      const [txDocs, coinDocs] = await Promise.all([
        TransactionModel.find({}).sort({ createdAt: -1 }).limit(150).lean(),
        CoinTransactionModel.find({}).sort({ createdAt: -1 }).limit(150).lean(),
      ]);
      paymentsRaw = txDocs as any[];
      coinLedgerRaw = coinDocs as any[];
    } else {
      const rawTxFallback = readFallbackJson<
        Record<string, ITransaction & { createdAt?: string }> | Array<ITransaction & { createdAt?: string }>
      >('transactions-v1.json', {});
      const txList = Array.isArray(rawTxFallback)
        ? rawTxFallback
        : Object.values(rawTxFallback || {});
      paymentsRaw = txList.slice(0, 150);
      const rawCoinFallback = readFallbackJson<Array<ICoinTransaction & { createdAt?: string }>>(
        'coin-ledger-v1.json',
        []
      );
      coinLedgerRaw = (Array.isArray(rawCoinFallback) ? rawCoinFallback : []).slice(0, 150);
    }

    const payments = paymentsRaw
      .map((p) => {
        const owner = userMap.get(String(p.uid || ''));
        return {
          orderId: String(p.orderId || ''),
          uid: String(p.uid || ''),
          userName: p.userName || owner?.name || 'Member ZoneStream',
          username: owner?.username || '',
          userEmail: p.userEmail || owner?.email || '',
          planId: String(p.planId || ''),
          planName: String(p.planName || ''),
          durationDays: Number(p.durationDays) || 0,
          amount: Number(p.amount) || 0,
          totalPayment: Number(p.totalPayment) || Number(p.amount) || 0,
          paymentMethod: String(p.paymentMethod || 'qris'),
          status: p.status || 'pending',
          verificationStage: p.verificationStage || 'awaiting_payment',
          paidAt: p.paidAt ? new Date(p.paidAt).toISOString() : null,
          createdAt: p.createdAt ? new Date(p.createdAt).toISOString() : new Date().toISOString(),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const coinLedger = coinLedgerRaw
      .map((c) => {
        const owner = userMap.get(String(c.uid || ''));
        return {
          txId: String(c.txId || ''),
          uid: String(c.uid || ''),
          userName: owner?.name || 'Member ZoneStream',
          username: owner?.username || '',
          type: c.type,
          amount: Number(c.amount) || 0,
          balanceAfter: Number(c.balanceAfter) || 0,
          peerUid: String(c.peerUid || ''),
          peerName: String(c.peerName || ''),
          peerUsername: String(c.peerUsername || ''),
          packageId: String(c.packageId || ''),
          durationDays: Number(c.durationDays) || 0,
          note: String(c.note || ''),
          createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const paidOrders = payments.filter((p) => p.status === 'paid');
    const summary = {
      totalPayments: payments.length,
      paidPayments: paidOrders.length,
      pendingPayments: payments.filter((p) => p.status === 'pending').length,
      totalRevenueIdr: paidOrders.reduce((acc, p) => acc + (p.totalPayment || p.amount || 0), 0),
      totalCoinTransactions: coinLedger.length,
      totalCoinsIssued: coinLedger
        .filter((c) => c.amount > 0)
        .reduce((acc, c) => acc + c.amount, 0),
      totalCoinsSpent: coinLedger
        .filter((c) => c.amount < 0)
        .reduce((acc, c) => acc + Math.abs(c.amount), 0),
    };

    return res.json({
      ok: true,
      summary,
      payments,
      coinLedger,
    });
  } catch (err) {
    console.error('[Founder Transactions Error]', err);
    return res.status(500).json({ error: 'Gagal memuat riwayat transaksi global' });
  }
});

// POST /api/user/founder/broadcast — Send global announcement notification to all non-banned users (Founder only)
router.post('/founder/broadcast', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const actor = await findUserByUid(req.authUser!.uid);
    if (!actor || !isFounderAccount(actor)) {
      return res.status(403).json({ ok: false, error: 'Akses khusus Founder.' });
    }
    const title = String(req.body?.title || '').trim().slice(0, 120);
    const message = String(req.body?.message || '').trim().slice(0, 320);
    const link = String(req.body?.link || '/').trim().slice(0, 180) || '/';
    if (!title || !message) {
      return res.status(400).json({ ok: false, error: 'Judul dan isi pengumuman wajib diisi.' });
    }

    const allUsers = await listAllUsersForFounder();
    const recipients = allUsers.filter((u) => !u.isBanned && u.uid);
    const dedupeKey = `broadcast:${Date.now()}`;
    const BATCH = 20;
    let sent = 0;

    for (let i = 0; i < recipients.length; i += BATCH) {
      const slice = recipients.slice(i, i + BATCH);
      const results = await Promise.allSettled(
        slice.map((u) =>
          createNotification({
            uid: u.uid,
            type: 'system',
            title,
            message,
            link: link.startsWith('/') ? link : '/',
            actorUid: actor.uid,
            actorName: actor.name || 'VerzonFounder',
            actorPhoto: actor.photoUrl || '',
            dedupeKey,
          })
        )
      );
      sent += results.filter((r) => r.status === 'fulfilled').length;
    }

    broadcastSystemEvent({
      type: 'founder:broadcast',
      title,
      message,
      link: link.startsWith('/') ? link : '/',
    });

    return res.json({
      ok: true,
      sentCount: sent,
      totalRecipients: recipients.length,
    });
  } catch (err) {
    console.error('[Founder Broadcast Error]', err);
    return res.status(500).json({ ok: false, error: 'Gagal mengirim pengumuman global.' });
  }
});

// GET /api/user/notifications — Fetch recent notifications (synced with favorite anime/donghua releases & replies)
router.get('/notifications', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.authUser!.uid;
    const user = await findUserByUid(uid);
    if (!user) {
      return res.status(404).json({ error: 'Akun tidak ditemukan' });
    }

    const latestSnapshot = getLatestEpisodesSnapshot();
    if (latestSnapshot.length > 0) {
      await syncFavoriteEpisodeNotifications(user, latestSnapshot);
    }

    const result = await getUserNotifications(uid, 30);
    return res.json({
      ok: true,
      notifications: result.notifications,
      unreadCount: result.unreadCount,
    });
  } catch (err) {
    console.error('[Notifications GET Error]', err);
    return res.status(500).json({ error: 'Gagal memuat notifikasi' });
  }
});

// POST /api/user/notifications/read-all — Mark all notifications as read
router.post('/notifications/read-all', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.authUser!.uid;
    await markAllNotificationsRead(uid);
    return res.json({ ok: true, unreadCount: 0 });
  } catch (err) {
    console.error('[Notifications Read-All Error]', err);
    return res.status(500).json({ error: 'Gagal menandai semua notifikasi' });
  }
});

// POST /api/user/notifications/:id/read — Mark single notification as read
router.post('/notifications/:id/read', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const uid = req.authUser!.uid;
    const unreadCount = await markNotificationRead(uid, String(req.params.id || ''));
    return res.json({ ok: true, unreadCount });
  } catch (err) {
    console.error('[Notification Read Error]', err);
    return res.status(500).json({ error: 'Gagal menandai notifikasi' });
  }
});

export default router;
