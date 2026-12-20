import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Camera,
  CheckCircle2,
  Coins,
  CreditCard,
  Crown,
  ExternalLink,
  KeyRound,
  Loader2,
  LogOut,
  PlaySquare,
  Plus,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  Subtitles,
  User as UserIcon,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { AvatarDecoration } from '../components/AvatarDecoration';
import { DokuCheckoutModal } from '../components/DokuCheckoutModal';
import { NinnaBadge, NinnaButton, NinnaCard } from '../components/ui/ninna';
import { useAuth } from '../context/AuthContext';
import { formatIdr } from '../data/dokuPackages';
import { getNameColorClass, getTitleBadgeClasses } from '../data/storeCatalog';
import { setSubtitleLanguage } from '../utils/language';
import {
  loadNotificationPreferences,
  saveNotificationPreferences,
  type NotificationPreferences,
} from '../utils/notificationPreferences';
import {
  loadPlayerPreferences,
  savePlayerPreferences,
  type DefaultSubtitleLang,
  type DefaultVideoQuality,
  type PlayerPreferences,
} from '../utils/playerPreferences';
import type { CoinLedgerEntry } from '../types';

type SettingsTab = 'profile' | 'player' | 'transactions' | 'notifications';

interface DokuOrderRecord {
  orderId: string;
  planId: string;
  itemName: string;
  amount: number;
  status: 'pending' | 'paid' | 'expired' | 'failed';
  paymentMethod?: string;
  paymentUrl?: string;
  paidAt?: string | null;
  createdAt: string;
}

function getStoredToken(): string {
  try {
    return (
      localStorage.getItem('zonestream_session_token_v1') ||
      localStorage.getItem('donghive_session_token_v1') ||
      ''
    );
  } catch {
    return '';
  }
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function formatPaymentChannel(raw?: string): string {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  const upper = clean.toUpperCase();
  if (upper.includes('QRIS')) return 'QRIS';
  if (upper.includes('GOPAY')) return 'E-Wallet GoPay';
  if (upper.includes('DANA')) return 'E-Wallet DANA';
  if (upper.includes('OVO')) return 'E-Wallet OVO';
  if (upper.includes('SHOPEEPAY')) return 'E-Wallet ShopeePay';
  if (upper.includes('LINKAJA')) return 'E-Wallet LinkAja';
  if (upper.includes('BCA')) return 'Transfer Bank BCA';
  if (upper.includes('MANDIRI')) return 'Transfer Bank Mandiri';
  if (upper.includes('BRI')) return 'Transfer Bank BRI';
  if (upper.includes('BNI')) return 'Transfer Bank BNI';
  if (upper.includes('PERMATA')) return 'Transfer Bank Permata';
  if (upper.includes('CIMB')) return 'Transfer Bank CIMB';
  if (upper.includes('ALFA')) return 'Alfamart';
  if (upper.includes('INDOMARET')) return 'Indomaret';
  if (upper.includes('CREDIT_CARD') || upper.includes('CARD')) return 'Kartu Kredit / Debit';
  if (upper.includes('VIRTUAL_ACCOUNT') || upper.includes('_VA')) return 'Transfer Bank (VA)';
  if (upper.includes('EMONEY') || upper.includes('EWALLET')) return 'E-Wallet';
  if (
    upper.includes('CHECKOUT') ||
    upper.includes('ONLINE_CHECKOUT') ||
    upper.includes('DOKU')
  ) {
    return 'Pembayaran Instan';
  }
  return clean.replace(/DOKU/gi, '').replace(/_/g, ' ').trim() || 'Pembayaran Instan';
}

function getCoinTxLabel(type: CoinLedgerEntry['type']): string {
  switch (type) {
    case 'store_purchase':
      return 'Pembelian Item Toko';
    case 'episode_unlock':
      return 'Buka Kunci Episode';
    case 'topup':
      return 'Top Up Koin';
    case 'daily_checkin':
      return 'Daily Check-in';
    case 'level_up':
      return 'Hadiah Naik Level';
    case 'milestone_bonus':
      return 'Bonus Misi';
    case 'self_redeem':
      return 'Tukar VIP';
    case 'gift_sent':
      return 'Gift VIP Terkirim';
    case 'gift_received':
      return 'Gift VIP Diterima';
    case 'refund':
      return 'Pengembalian Koin';
    case 'ad_reward':
      return 'Bonus Sponsor';
    case 'founder_adjust':
      return 'Penyesuaian Admin';
    default:
      return 'Transaksi Koin';
  }
}

function ToggleSwitch({
  id,
  checked,
  onChange,
  title,
  description,
}: {
  id: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-4 border-b border-border/70 last:border-b-0">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <p className="text-sm font-bold text-base-content">{title}</p>
        <p className="text-xs text-base-content/60 mt-0.5 leading-relaxed">{description}</p>
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-base-100 ${
          checked
            ? 'bg-primary border-primary'
            : 'bg-base-300/70 border-border hover:border-border-hover'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-150 ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

const VALID_TABS: SettingsTab[] = ['profile', 'player', 'transactions', 'notifications'];

export function SettingsPage() {
  const { user, loading, isPremium, refreshUser, logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') as SettingsTab | null;
  const activeTab: SettingsTab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'profile';

  const setActiveTab = (tab: SettingsTab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  // Profile form state
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Password change (existing OTP flow)
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Player preferences
  const [playerPrefs, setPlayerPrefs] = useState<PlayerPreferences>(() => loadPlayerPreferences());
  const [playerSavedAt, setPlayerSavedAt] = useState<string | null>(null);

  // Notification preferences
  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(() =>
    loadNotificationPreferences()
  );
  const [notifSavedAt, setNotifSavedAt] = useState<string | null>(null);

  // Transactions state
  const [orders, setOrders] = useState<DokuOrderRecord[]>([]);
  const [coinEntries, setCoinEntries] = useState<CoinLedgerEntry[]>([]);
  const [txSubTab, setTxSubTab] = useState<'doku' | 'coins'>('doku');
  const [loadingTx, setLoadingTx] = useState(false);
  const [txError, setTxError] = useState<string | null>(null);
  const [coinSummary, setCoinSummary] = useState({ coins: 0, earned: 0, spent: 0 });
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);

  const isFounderUser = user?.role === 'founder';

  useEffect(() => {
    if (user) {
      setDisplayName(user.name || '');
      setBio(user.bio || '');
      setPhotoUrl(user.photoUrl || '');
      setCoinSummary((prev) => ({
        ...prev,
        coins: Math.max(0, Math.floor(Number(user.coins ?? 0))),
      }));
    }
  }, [user]);

  const fetchTransactions = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setTxError('Silakan masuk terlebih dahulu untuk melihat riwayat transaksi.');
      return;
    }
    setLoadingTx(true);
    setTxError(null);
    try {
      const [ordersRes, coinsRes] = await Promise.all([
        fetch('/api/doku/my-orders', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/coins/history', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (ordersRes.ok) {
        const ordersJson = await ordersRes.json().catch(() => null);
        if (ordersJson?.ok && Array.isArray(ordersJson.orders)) {
          setOrders(ordersJson.orders);
        }
      }
      if (coinsRes.ok) {
        const coinsJson = await coinsRes.json().catch(() => null);
        if (coinsJson?.ok) {
          setCoinEntries(Array.isArray(coinsJson.history) ? coinsJson.history : []);
          setCoinSummary({
            coins: Number(coinsJson.coins ?? user?.coins ?? 0),
            earned: Number(coinsJson.totalCoinsEarned ?? user?.totalCoinsEarned ?? 0),
            spent: Number(coinsJson.totalCoinsSpent ?? user?.totalCoinsSpent ?? 0),
          });
        }
      } else {
        setTxError('Gagal memuat riwayat transaksi koin dari server.');
      }
    } catch {
      setTxError('Tidak dapat terhubung ke server untuk memuat riwayat transaksi.');
    } finally {
      setLoadingTx(false);
    }
  }, [user?.coins, user?.totalCoinsEarned, user?.totalCoinsSpent]);

  useEffect(() => {
    if (activeTab === 'transactions' && user) {
      void fetchTransactions();
    }
  }, [activeTab, user, fetchTransactions]);

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setProfileNotice({ type: 'err', text: 'Ukuran foto maksimal 2 MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoUrl(reader.result);
        setProfileNotice(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const token = getStoredToken();
    if (!token) {
      setProfileNotice({ type: 'err', text: 'Sesi login tidak ditemukan.' });
      return;
    }
    const cleanName = displayName.trim();
    if (!cleanName) {
      setProfileNotice({ type: 'err', text: 'Nama tampilan wajib diisi.' });
      return;
    }

    setSavingProfile(true);
    setProfileNotice(null);
    try {
      const payload: Record<string, string> = {
        name: cleanName,
        bio: bio.trim(),
      };
      // Only send photoUrl if changed (server restricts custom avatar changes to VIP)
      if (photoUrl.trim() !== (user.photoUrl || '').trim()) {
        payload.photoUrl = photoUrl.trim();
      }

      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setProfileNotice({
          type: 'err',
          text: json.error || 'Gagal menyimpan perubahan profil.',
        });
        return;
      }
      await refreshUser();
      setProfileNotice({
        type: 'ok',
        text: 'Perubahan profil berhasil disimpan.',
      });
    } catch {
      setProfileNotice({
        type: 'err',
        text: 'Terjadi gangguan jaringan saat menyimpan profil.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSendPasswordOtp = async () => {
    const token = getStoredToken();
    if (!token) {
      setPasswordNotice({ type: 'err', text: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    setSendingOtp(true);
    setPasswordNotice(null);
    try {
      const res = await fetch('/api/user/send-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ purpose: 'change-password' }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPasswordNotice({
          type: 'err',
          text: json.error || 'Gagal mengirim kode verifikasi.',
        });
        return;
      }
      setOtpSent(true);
      setPasswordNotice({
        type: 'ok',
        text: json.message || `Kode verifikasi telah dikirim ke ${user?.email || 'email akunmu'}.`,
      });
    } catch {
      setPasswordNotice({
        type: 'err',
        text: 'Tidak dapat terhubung ke server untuk mengirim kode verifikasi.',
      });
    } finally {
      setSendingOtp(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getStoredToken();
    if (!token) {
      setPasswordNotice({ type: 'err', text: 'Sesi login tidak ditemukan.' });
      return;
    }
    if (!otpCode.trim()) {
      setPasswordNotice({ type: 'err', text: 'Masukkan kode verifikasi dari email.' });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordNotice({ type: 'err', text: 'Password baru minimal 6 karakter.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordNotice({ type: 'err', text: 'Konfirmasi password tidak cocok.' });
      return;
    }

    setChangingPassword(true);
    setPasswordNotice(null);
    try {
      const res = await fetch('/api/user/verify-change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          code: otpCode.trim(),
          newPassword: newPassword.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPasswordNotice({
          type: 'err',
          text: json.error || 'Gagal mengubah password.',
        });
        return;
      }
      setOtpCode('');
      setNewPassword('');
      setConfirmPassword('');
      setOtpSent(false);
      setPasswordNotice({
        type: 'ok',
        text: 'Password akun berhasil diperbarui.',
      });
    } catch {
      setPasswordNotice({
        type: 'err',
        text: 'Tidak dapat terhubung ke server saat mengubah password.',
      });
    } finally {
      setChangingPassword(false);
    }
  };

  const updatePlayerPrefs = (patch: Partial<PlayerPreferences>) => {
    setPlayerPrefs((prev) => {
      const next: PlayerPreferences = { ...prev, ...patch };
      savePlayerPreferences(next);
      return next;
    });
    if (patch.defaultSubtitleLang) {
      setSubtitleLanguage(patch.defaultSubtitleLang);
    }
    setPlayerSavedAt(
      new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    );
  };

  const updateNotifPrefs = (patch: Partial<NotificationPreferences>) => {
    setNotifPrefs((prev) => {
      const next: NotificationPreferences = { ...prev, ...patch };
      saveNotificationPreferences(next);
      return next;
    });
    setNotifSavedAt(
      new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    );
  };

  const navItems: Array<{
    id: SettingsTab;
    label: string;
    description: string;
    icon: typeof UserIcon;
  }> = [
    {
      id: 'profile',
      label: 'Profil & Keamanan',
      description: 'Avatar, nama, bio, dan password',
      icon: UserIcon,
    },
    {
      id: 'player',
      label: 'Pemutar Video',
      description: 'Kualitas, subtitle, autoplay, skip OP/ED',
      icon: PlaySquare,
    },
    {
      id: 'transactions',
      label: 'Riwayat Pembelian & Top Up',
      description: 'Invoice pembelian dan riwayat koin',
      icon: Receipt,
    },
    {
      id: 'notifications',
      label: 'Notifikasi',
      description: 'Episode favorit dan pengingat VIP',
      icon: Bell,
    },
  ];

  const renderOrderStatusBadge = (status: DokuOrderRecord['status']) => {
    if (status === 'paid') {
      return (
        <NinnaBadge variant="soft" color="success" size="sm">
          Lunas
        </NinnaBadge>
      );
    }
    if (status === 'pending') {
      return (
        <NinnaBadge variant="soft" color="warning" size="sm">
          Pending
        </NinnaBadge>
      );
    }
    return (
      <NinnaBadge variant="soft" color="danger" size="sm">
        Gagal
      </NinnaBadge>
    );
  };

  if (!loading && !user) {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
          <NinnaCard variant="outline" className="p-6 sm:p-8 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/15 text-primary flex items-center justify-center">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-extrabold text-base-content">Masuk ke ZonaStream</h1>
              <p className="text-sm text-base-content/65 max-w-md mx-auto">
                Pengaturan akun, keamanan, preferensi pemutar, dan riwayat pembelian &amp; top up tersedia setelah kamu masuk.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <Link to="/login">
                <NinnaButton variant="solid" color="primary" size="md">
                  Masuk / Daftar
                </NinnaButton>
              </Link>
              <Link to="/">
                <NinnaButton variant="outline" color="neutral" size="md">
                  Kembali ke Beranda
                </NinnaButton>
              </Link>
            </div>
          </NinnaCard>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 space-y-6">
        {/* SaaS-Boilerplate Inspired TitleBar */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-border/70">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-base-content/65 hover:text-primary transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Profil</span>
              </Link>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-base-content">
              Pengaturan Akun &amp; Pemutar
            </h1>
            <p className="text-sm text-base-content/65">
              Kelola profil, keamanan akun, preferensi pemutar video, riwayat pembelian &amp; top up, dan notifikasi dalam satu dashboard.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link to="/store">
              <NinnaButton variant="outline" color="primary" size="md">
                <Store className="w-4 h-4" />
                <span>Buka ZonaStream Store</span>
              </NinnaButton>
            </Link>
            <Link to="/profile">
              <NinnaButton variant="soft" color="neutral" size="md">
                <UserIcon className="w-4 h-4" />
                <span>Profil Saya</span>
              </NinnaButton>
            </Link>
          </div>
        </header>

        {/* SaaS-Boilerplate UserProfile Two-Column Dashboard Shell */}
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
          {/* Left Sidebar Navigation (Desktop vertical, Mobile horizontal scroll) */}
          <aside className="lg:sticky lg:top-20 space-y-4">
            <NinnaCard variant="outline" className="p-2.5 sm:p-3">
              {/* Compact Identity Header in Sidebar */}
              {user && (
                <div className="hidden lg:flex items-center gap-3 px-2.5 pt-1 pb-3.5 mb-2 border-b border-border/70">
                  <AvatarDecoration
                    src={user.photoUrl}
                    alt={user.name}
                    decorationId={user.activeBorder}
                    level={user.level}
                    isFounder={isFounderUser}
                    bgColor={user.profileBgColor}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <p
                        className={`text-xs font-extrabold truncate ${
                          getNameColorClass(user.activeNameColor) || 'text-base-content'
                        }`}
                      >
                        {user.name}
                      </p>
                      {isPremium && (
                        <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-label="VIP" />
                      )}
                    </div>
                    {user.activeTitle ? (
                      <span
                        className={`mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${getTitleBadgeClasses(
                          user.activeTitle
                        )}`}
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                        {user.activeTitle}
                      </span>
                    ) : (
                      <p className="text-[11px] text-base-content/55 truncate font-mono tabular-nums">
                        UID {user.uid}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <nav
                aria-label="Navigasi Pengaturan"
                className="flex lg:flex-col gap-1 overflow-x-auto no-scrollbar"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`min-h-[42px] px-3 py-2.5 rounded-xl text-left flex items-center gap-3 transition-colors whitespace-nowrap lg:whitespace-normal shrink-0 cursor-pointer ${
                        active
                          ? 'bg-primary text-primary-content shadow-sm shadow-primary/20'
                          : 'text-base-content/75 hover:bg-base-200 hover:text-base-content'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold leading-tight">{item.label}</p>
                        <p
                          className={`hidden lg:block text-[11px] mt-0.5 leading-snug ${
                            active ? 'text-primary-content/80' : 'text-base-content/50'
                          }`}
                        >
                          {item.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </nav>

              {user && (
                <div className="hidden lg:block pt-3 mt-3 border-t border-border/70">
                  <button
                    type="button"
                    onClick={logout}
                    className="w-full min-h-[40px] px-3 rounded-xl text-xs font-bold text-danger hover:bg-danger/10 inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar Akun</span>
                  </button>
                </div>
              )}
            </NinnaCard>
          </aside>

          {/* Right Workspace Panel */}
          <main className="min-w-0 space-y-5">
            {/* TAB 1: PROFIL & KEAMANAN */}
            {activeTab === 'profile' && user && (
              <>
                <NinnaCard variant="outline">
                  <NinnaCard.Header className="border-b border-border/70 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <NinnaCard.Title className="text-lg">Informasi Profil</NinnaCard.Title>
                        <NinnaCard.Description>
                          Ubah foto avatar, nama tampilan, dan bio singkat yang tampil di halaman profil serta kolom komentar.
                        </NinnaCard.Description>
                      </div>
                      <NinnaBadge variant="soft" color={isPremium ? 'warning' : 'neutral'}>
                        {isFounderUser ? 'Founder' : isPremium ? 'VIP Aktif' : 'Member Reguler'}
                      </NinnaBadge>
                    </div>
                  </NinnaCard.Header>

                  <form onSubmit={handleSaveProfile}>
                    <NinnaCard.Body className="space-y-6 py-5">
                      {/* Avatar Row */}
                      <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-border/70">
                        <div className="shrink-0">
                          <AvatarDecoration
                            src={photoUrl || user.photoUrl}
                            alt={displayName || user.name}
                            decorationId={user.activeBorder}
                            level={user.level}
                            isFounder={isFounderUser}
                            bgColor={user.profileBgColor}
                            size="xl"
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-2.5">
                          <div>
                            <p className="text-sm font-bold text-base-content">Foto Avatar</p>
                            <p className="text-xs text-base-content/60">
                              Unggah gambar JPG/PNG/WebP (maks. 2 MB) atau masukkan URL gambar.
                              {!isPremium && !isFounderUser && (
                                <span className="block mt-1 text-warning font-semibold">
                                  Catatan: Mengubah foto avatar kustom memerlukan status VIP aktif.
                                </span>
                              )}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/gif"
                              onChange={handleAvatarFileChange}
                              className="hidden"
                            />
                            <NinnaButton
                              type="button"
                              variant="outline"
                              color="neutral"
                              size="sm"
                              onClick={() => fileInputRef.current?.click()}
                            >
                              <Camera className="w-3.5 h-3.5" />
                              <span>Pilih Foto</span>
                            </NinnaButton>
                            {photoUrl !== (user.photoUrl || '') && (
                              <NinnaButton
                                type="button"
                                variant="ghost"
                                color="neutral"
                                size="sm"
                                onClick={() => setPhotoUrl(user.photoUrl || '')}
                              >
                                Reset
                              </NinnaButton>
                            )}
                          </div>
                          <input
                            type="url"
                            value={photoUrl.startsWith('data:') ? '' : photoUrl}
                            onChange={(e) => setPhotoUrl(e.target.value)}
                            placeholder="https://contoh.com/avatar.jpg (opsional)"
                            className="w-full h-10 px-3 rounded-xl bg-base-50 border border-border text-xs sm:text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/40"
                          />
                        </div>
                      </div>

                      {/* Name & Username Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label
                            htmlFor="settings-display-name"
                            className="block text-xs font-bold text-base-content/85"
                          >
                            Nama Tampilan
                          </label>
                          <input
                            id="settings-display-name"
                            type="text"
                            maxLength={40}
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            placeholder="Nama kamu di ZonaStream"
                            className="w-full h-11 px-3.5 rounded-xl bg-base-50 border border-border text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/40"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-xs font-bold text-base-content/85">
                            Email &amp; Username
                          </label>
                          <input
                            type="text"
                            disabled
                            value={`${user.username ? `@${user.username} · ` : ''}${user.email}`}
                            className="w-full h-11 px-3.5 rounded-xl bg-base-200/60 border border-border text-sm text-base-content/60 cursor-not-allowed"
                          />
                        </div>
                      </div>

                      {/* Short Bio */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="settings-bio"
                            className="block text-xs font-bold text-base-content/85"
                          >
                            Bio Singkat
                          </label>
                          <span className="text-[11px] font-mono tabular-nums text-base-content/50">
                            {bio.length}/200
                          </span>
                        </div>
                        <textarea
                          id="settings-bio"
                          rows={3}
                          maxLength={200}
                          value={bio}
                          onChange={(e) => setBio(e.target.value)}
                          placeholder="Ceritakan anime, donghua, atau genre favoritmu..."
                          className="w-full p-3.5 rounded-xl bg-base-50 border border-border text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/40 resize-none"
                        />
                      </div>

                      {profileNotice && (
                        <div
                          className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 border ${
                            profileNotice.type === 'ok'
                              ? 'bg-success/10 border-success/30 text-success'
                              : 'bg-danger/10 border-danger/30 text-danger'
                          }`}
                        >
                          {profileNotice.type === 'ok' ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                          ) : (
                            <AlertCircle className="w-4 h-4 shrink-0" />
                          )}
                          <span>{profileNotice.text}</span>
                        </div>
                      )}
                    </NinnaCard.Body>

                    <NinnaCard.Footer className="border-t border-border/70 pt-4 flex items-center justify-end gap-2">
                      <NinnaButton
                        type="submit"
                        variant="solid"
                        color="primary"
                        size="md"
                        loading={savingProfile}
                      >
                        {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>Simpan Perubahan Profil</span>
                      </NinnaButton>
                    </NinnaCard.Footer>
                  </form>
                </NinnaCard>

                {/* Security / Password Change Card */}
                <NinnaCard variant="outline">
                  <NinnaCard.Header className="border-b border-border/70 pb-4">
                    <div className="flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-primary" />
                      <NinnaCard.Title className="text-lg">Keamanan &amp; Password</NinnaCard.Title>
                    </div>
                    <NinnaCard.Description>
                      Ubah password akun menggunakan verifikasi kode OTP resmi yang dikirim ke{' '}
                      <span className="font-semibold text-base-content/85">{user.email}</span>.
                    </NinnaCard.Description>
                  </NinnaCard.Header>

                  <form onSubmit={handleChangePassword}>
                    <NinnaCard.Body className="space-y-4 py-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-base-200/50 border border-border/70">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-base-content">
                            Langkah 1: Verifikasi Email Akun
                          </p>
                          <p className="text-[11px] text-base-content/60 mt-0.5">
                            Kami akan mengirim 6 digit kode OTP ke email terdaftar untuk menjaga keamanan akunmu.
                          </p>
                        </div>
                        <NinnaButton
                          type="button"
                          variant={otpSent ? 'soft' : 'outline'}
                          color="primary"
                          size="sm"
                          loading={sendingOtp}
                          onClick={handleSendPasswordOtp}
                        >
                          {sendingOtp && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>{otpSent ? 'Kirim Ulang Kode' : 'Kirim Kode OTP'}</span>
                        </NinnaButton>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                          <label
                            htmlFor="settings-otp-code"
                            className="block text-xs font-bold text-base-content/85"
                          >
                            Kode OTP Email
                          </label>
                          <input
                            id="settings-otp-code"
                            type="text"
                            inputMode="numeric"
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value)}
                            placeholder="123456"
                            className="w-full h-11 px-3.5 rounded-xl bg-base-50 border border-border text-sm font-mono tabular-nums text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/40"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="settings-new-pw"
                            className="block text-xs font-bold text-base-content/85"
                          >
                            Password Baru
                          </label>
                          <input
                            id="settings-new-pw"
                            type="password"
                            minLength={6}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Minimal 6 karakter"
                            className="w-full h-11 px-3.5 rounded-xl bg-base-50 border border-border text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/40"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="settings-confirm-pw"
                            className="block text-xs font-bold text-base-content/85"
                          >
                            Ulangi Password Baru
                          </label>
                          <input
                            id="settings-confirm-pw"
                            type="password"
                            minLength={6}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Ketik ulang password"
                            className="w-full h-11 px-3.5 rounded-xl bg-base-50 border border-border text-sm text-base-content placeholder:text-base-content/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/40"
                          />
                        </div>
                      </div>

                      {passwordNotice && (
                        <div
                          className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 border ${
                            passwordNotice.type === 'ok'
                              ? 'bg-success/10 border-success/30 text-success'
                              : 'bg-danger/10 border-danger/30 text-danger'
                          }`}
                        >
                          {passwordNotice.type === 'ok' ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                          ) : (
                            <AlertCircle className="w-4 h-4 shrink-0" />
                          )}
                          <span>{passwordNotice.text}</span>
                        </div>
                      )}
                    </NinnaCard.Body>

                    <NinnaCard.Footer className="border-t border-border/70 pt-4 flex items-center justify-end gap-2">
                      <NinnaButton
                        type="submit"
                        variant="solid"
                        color="primary"
                        size="md"
                        loading={changingPassword}
                      >
                        {changingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>Perbarui Password</span>
                      </NinnaButton>
                    </NinnaCard.Footer>
                  </form>
                </NinnaCard>
              </>
            )}

            {/* TAB 2: PREFERENSI PEMUTAR VIDEO */}
            {activeTab === 'player' && (
              <NinnaCard variant="outline">
                <NinnaCard.Header className="border-b border-border/70 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <NinnaCard.Title className="text-lg">
                        Preferensi Pemutar Video
                      </NinnaCard.Title>
                      <NinnaCard.Description>
                        Pengaturan ini langsung disimpan dan diterapkan otomatis setiap kali kamu memutar episode baru.
                      </NinnaCard.Description>
                    </div>
                    {playerSavedAt && (
                      <NinnaBadge variant="soft" color="success" size="sm">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Tersimpan {playerSavedAt}</span>
                      </NinnaBadge>
                    )}
                  </div>
                </NinnaCard.Header>

                <NinnaCard.Body className="py-5 space-y-6">
                  {/* Default Video Quality */}
                  <div className="space-y-2.5 pb-6 border-b border-border/70">
                    <div>
                      <p className="text-sm font-bold text-base-content">Kualitas Video Default</p>
                      <p className="text-xs text-base-content/60 mt-0.5">
                        Pilih resolusi awal saat pemutar video dibuka. Kualitas tertinggi otomatis menyesuaikan ketersediaan server.
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 max-w-md">
                      {(
                        [
                          { id: 'auto', label: 'Auto', sub: 'Adaptif' },
                          { id: '1080p', label: '1080p', sub: 'Full HD' },
                          { id: '720p', label: '720p', sub: 'HD Hemat' },
                        ] as Array<{ id: DefaultVideoQuality; label: string; sub: string }>
                      ).map((opt) => {
                        const active = playerPrefs.defaultQuality === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updatePlayerPrefs({ defaultQuality: opt.id })}
                            className={`min-h-[58px] px-3 py-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                              active
                                ? 'bg-primary/15 border-primary text-primary ring-1 ring-primary/40'
                                : 'bg-base-50 border-border text-base-content hover:border-border-hover'
                            }`}
                          >
                            <p className="text-sm font-extrabold font-mono tabular-nums">
                              {opt.label}
                            </p>
                            <p
                              className={`text-[11px] ${
                                active ? 'text-primary/85' : 'text-base-content/55'
                              }`}
                            >
                              {opt.sub}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Default Subtitle Language */}
                  <div className="space-y-2.5 pb-6 border-b border-border/70">
                    <div className="flex items-center gap-2">
                      <Subtitles className="w-4 h-4 text-primary" />
                      <p className="text-sm font-bold text-base-content">Bahasa Subtitle Default</p>
                    </div>
                    <p className="text-xs text-base-content/60">
                      Digunakan otomatis ketika video menyediakan beberapa trek subtitle.
                    </p>
                    <div className="grid grid-cols-2 gap-2.5 max-w-sm">
                      {(
                        [
                          { id: 'id', label: 'Bahasa Indonesia', sub: 'Subtitle ID' },
                          { id: 'en', label: 'English', sub: 'Subtitle EN' },
                        ] as Array<{ id: DefaultSubtitleLang; label: string; sub: string }>
                      ).map((opt) => {
                        const active = playerPrefs.defaultSubtitleLang === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updatePlayerPrefs({ defaultSubtitleLang: opt.id })}
                            className={`min-h-[58px] px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                              active
                                ? 'bg-primary/15 border-primary text-primary ring-1 ring-primary/40'
                                : 'bg-base-50 border-border text-base-content hover:border-border-hover'
                            }`}
                          >
                            <p className="text-sm font-bold">{opt.label}</p>
                            <p
                              className={`text-[11px] ${
                                active ? 'text-primary/85' : 'text-base-content/55'
                              }`}
                            >
                              {opt.sub}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Toggle Switches */}
                  <div>
                    <ToggleSwitch
                      id="toggle-autoplay-next"
                      checked={playerPrefs.autoPlayNext}
                      onChange={(next) => updatePlayerPrefs({ autoPlayNext: next })}
                      title="Autoplay Episode Berikutnya"
                      description="Otomatis melanjutkan ke episode selanjutnya saat video selesai diputar dengan hitungan mundur singkat."
                    />
                    <ToggleSwitch
                      id="toggle-autoskip-oped"
                      checked={playerPrefs.autoSkipIntro && playerPrefs.autoSkipOutro}
                      onChange={(next) =>
                        updatePlayerPrefs({
                          autoSkipIntro: next,
                          autoSkipOutro: next,
                        })
                      }
                      title="Auto-Skip OP/ED"
                      description={`Lewati lagu pembuka (OP ~${playerPrefs.introSkipSeconds} detik) dan penutup (ED ~${playerPrefs.outroThresholdSeconds} detik sebelum selesai) secara otomatis.`}
                    />
                  </div>
                </NinnaCard.Body>
              </NinnaCard>
            )}

            {/* TAB 3: RIWAYAT PEMBELIAN & TOP UP */}
            {activeTab === 'transactions' && (
              <div className="space-y-5">
                {/* Summary KPI Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <NinnaCard variant="outline" className="p-4">
                    <div className="flex items-center justify-between text-base-content/60">
                      <span className="text-xs font-semibold">Saldo Koin Saat Ini</span>
                      <Coins className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <p className="text-xl font-extrabold text-base-content font-mono tabular-nums">
                        {coinSummary.coins.toLocaleString('id-ID')}
                      </p>
                      <NinnaButton
                        variant="soft"
                        color="warning"
                        size="xs"
                        onClick={() => setShowCheckoutModal(true)}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Top Up</span>
                      </NinnaButton>
                    </div>
                  </NinnaCard>

                  <NinnaCard variant="outline" className="p-4">
                    <div className="flex items-center justify-between text-base-content/60">
                      <span className="text-xs font-semibold">Pembelian &amp; Top Up</span>
                      <CreditCard className="w-4 h-4 text-primary" />
                    </div>
                    <p className="mt-1.5 text-xl font-extrabold text-base-content font-mono tabular-nums">
                      {orders.length} Invoice
                    </p>
                  </NinnaCard>

                  <NinnaCard variant="outline" className="p-4">
                    <div className="flex items-center justify-between text-base-content/60">
                      <span className="text-xs font-semibold">Total Koin Terpakai</span>
                      <ArrowUpRight className="w-4 h-4 text-danger" />
                    </div>
                    <p className="mt-1.5 text-xl font-extrabold text-base-content font-mono tabular-nums">
                      {coinSummary.spent.toLocaleString('id-ID')}
                    </p>
                  </NinnaCard>
                </div>

                <NinnaCard variant="outline">
                  <NinnaCard.Header className="border-b border-border/70 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <NinnaCard.Title className="text-lg">
                        Riwayat Pembelian &amp; Top Up
                      </NinnaCard.Title>
                      <NinnaCard.Description>
                        Semua pembelian paket VIP, Top Up Koin, item kosmetik, dan penggunaan koin tercatat otomatis.
                      </NinnaCard.Description>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <NinnaButton
                        variant="outline"
                        color="neutral"
                        size="sm"
                        loading={loadingTx}
                        onClick={() => void fetchTransactions()}
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${loadingTx ? 'animate-spin' : ''}`} />
                        <span>Muat Ulang</span>
                      </NinnaButton>
                      <NinnaButton
                        variant="solid"
                        color="primary"
                        size="sm"
                        onClick={() => setShowCheckoutModal(true)}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Top Up Koin</span>
                      </NinnaButton>
                    </div>
                  </NinnaCard.Header>

                  <div className="px-4 sm:px-5 pt-3 flex items-center gap-2 border-b border-border/70">
                    <button
                      type="button"
                      onClick={() => setTxSubTab('doku')}
                      className={`min-h-[42px] px-3.5 border-b-2 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer -mb-px ${
                        txSubTab === 'doku'
                          ? 'border-primary text-primary'
                          : 'border-transparent text-base-content/60 hover:text-base-content'
                      }`}
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Pembayaran ({orders.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTxSubTab('coins')}
                      className={`min-h-[42px] px-3.5 border-b-2 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer -mb-px ${
                        txSubTab === 'coins'
                          ? 'border-primary text-primary'
                          : 'border-transparent text-base-content/60 hover:text-base-content'
                      }`}
                    >
                      <Coins className="w-4 h-4" />
                      <span>Mutasi Koin ({coinEntries.length})</span>
                    </button>
                  </div>

                  <NinnaCard.Body className="py-4">
                    {txError && (
                      <div className="mb-4 rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 border bg-danger/10 border-danger/30 text-danger">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{txError}</span>
                      </div>
                    )}

                    {loadingTx ? (
                      <div className="py-12 flex flex-col items-center justify-center gap-2 text-base-content/60">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        <p className="text-xs font-semibold">Memuat riwayat transaksi...</p>
                      </div>
                    ) : txSubTab === 'doku' ? (
                      orders.length === 0 ? (
                        <div className="py-10 text-center space-y-2.5">
                          <Receipt className="w-9 h-9 text-base-content/35 mx-auto" />
                          <p className="text-sm font-bold text-base-content">
                            Belum ada transaksi pembelian
                          </p>
                          <p className="text-xs text-base-content/60 max-w-sm mx-auto">
                            Pembelian paket VIP, Top Up Koin, atau item kosmetik akan muncul lengkap dengan nomor invoice dan metode pembayaran di sini.
                          </p>
                          <Link to="/store" className="inline-block pt-1">
                            <NinnaButton variant="solid" color="primary" size="sm">
                              Kunjungi ZonaStream Store
                            </NinnaButton>
                          </Link>
                        </div>
                      ) : (
                        <div className="overflow-x-auto -mx-4 sm:-mx-5">
                          <table className="w-full text-left border-collapse min-w-[600px]">
                            <thead>
                              <tr className="border-b border-border/70 text-[11px] uppercase tracking-wider text-base-content/55">
                                <th className="py-2.5 pl-4 sm:pl-5 pr-3 font-bold">Invoice</th>
                                <th className="py-2.5 px-3 font-bold">Item / Paket</th>
                                <th className="py-2.5 px-3 font-bold text-right">Nominal</th>
                                <th className="py-2.5 px-3 font-bold">Status</th>
                                <th className="py-2.5 pl-3 pr-4 sm:pr-5 font-bold text-right">
                                  Tanggal / Aksi
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border/50 text-xs sm:text-sm">
                              {orders.map((order) => (
                                <tr
                                  key={order.orderId}
                                  className="hover:bg-base-200/35 transition-colors"
                                >
                                  <td className="py-3 pl-4 sm:pl-5 pr-3 font-mono tabular-nums text-xs text-base-content/85 whitespace-nowrap">
                                    {order.orderId}
                                  </td>
                                  <td className="py-3 px-3">
                                    <p className="font-bold text-base-content">{order.itemName}</p>
                                    {order.paymentMethod && (
                                      <p className="text-[11px] text-base-content/55">
                                        {formatPaymentChannel(order.paymentMethod)}
                                      </p>
                                    )}
                                  </td>
                                  <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-base-content whitespace-nowrap">
                                    {formatIdr(order.amount)}
                                  </td>
                                  <td className="py-3 px-3 whitespace-nowrap">
                                    {renderOrderStatusBadge(order.status)}
                                  </td>
                                  <td className="py-3 pl-3 pr-4 sm:pr-5 text-right whitespace-nowrap">
                                    <p className="text-[11px] text-base-content/60 font-mono tabular-nums">
                                      {formatDateTime(order.paidAt || order.createdAt)}
                                    </p>
                                    {order.status === 'pending' && order.paymentUrl && (
                                      <a
                                        href={order.paymentUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 mt-1 text-[11px] font-bold text-primary hover:underline"
                                      >
                                        <span>Lanjut Bayar</span>
                                        <ExternalLink className="w-3 h-3" />
                                      </a>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )
                    ) : coinEntries.length === 0 ? (
                      <div className="py-10 text-center space-y-2.5">
                        <Coins className="w-9 h-9 text-base-content/35 mx-auto" />
                        <p className="text-sm font-bold text-base-content">
                          Belum ada riwayat penggunaan koin
                        </p>
                        <p className="text-xs text-base-content/60 max-w-sm mx-auto">
                          Aktivitas check-in, buka episode, dan pembelian kosmetik akan tercatat di sini.
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-border/60">
                        {coinEntries.map((entry) => {
                          const isPositive = Number(entry.amount) >= 0;
                          return (
                            <div
                              key={entry.txId}
                              className="py-3 flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                    isPositive
                                      ? 'bg-success/15 text-success'
                                      : 'bg-danger/15 text-danger'
                                  }`}
                                >
                                  {isPositive ? (
                                    <ArrowDownLeft className="w-4 h-4" />
                                  ) : (
                                    <ArrowUpRight className="w-4 h-4" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs sm:text-sm font-bold text-base-content truncate">
                                    {getCoinTxLabel(entry.type)}
                                  </p>
                                  <p className="text-[11px] text-base-content/60 truncate">
                                    {entry.note || formatDateTime(entry.createdAt)}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <p
                                  className={`text-xs sm:text-sm font-extrabold font-mono tabular-nums ${
                                    isPositive ? 'text-success' : 'text-danger'
                                  }`}
                                >
                                  {isPositive ? '+' : ''}
                                  {Number(entry.amount).toLocaleString('id-ID')} Koin
                                </p>
                                <p className="text-[11px] text-base-content/55 font-mono tabular-nums">
                                  Saldo {Number(entry.balanceAfter ?? 0).toLocaleString('id-ID')}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </NinnaCard.Body>
                </NinnaCard>
              </div>
            )}

            {/* TAB 4: NOTIFIKASI */}
            {activeTab === 'notifications' && (
              <NinnaCard variant="outline">
                <NinnaCard.Header className="border-b border-border/70 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <NinnaCard.Title className="text-lg">Pengaturan Notifikasi</NinnaCard.Title>
                      <NinnaCard.Description>
                        Atur pengingat rilis episode terbaru dari daftar favorit dan pemberitahuan masa aktif VIP kamu.
                      </NinnaCard.Description>
                    </div>
                    {notifSavedAt && (
                      <NinnaBadge variant="soft" color="success" size="sm">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Tersimpan {notifSavedAt}</span>
                      </NinnaBadge>
                    )}
                  </div>
                </NinnaCard.Header>

                <NinnaCard.Body className="py-2">
                  <ToggleSwitch
                    id="toggle-notif-fav-ep"
                    checked={notifPrefs.favoriteEpisodeAlerts}
                    onChange={(next) => updateNotifPrefs({ favoriteEpisodeAlerts: next })}
                    title="Episode Baru dari Daftar Favorit"
                    description="Tampilkan notifikasi saat anime, donghua, atau film yang kamu tandai Favorit merilis episode terbaru."
                  />
                  <ToggleSwitch
                    id="toggle-notif-vip-expiry"
                    checked={notifPrefs.vipExpiryReminder}
                    onChange={(next) => updateNotifPrefs({ vipExpiryReminder: next })}
                    title="Pengingat Masa Aktif VIP"
                    description="Berikan pengingat sebelum masa aktif langganan VIP kamu berakhir agar tetap bebas iklan tanpa gangguan."
                  />
                </NinnaCard.Body>
              </NinnaCard>
            )}
          </main>
        </div>
      </div>

      <DokuCheckoutModal
        open={showCheckoutModal}
        onClose={() => {
          setShowCheckoutModal(false);
          if (activeTab === 'transactions') {
            void fetchTransactions();
          }
        }}
        defaultPackageId="coins-150"
      />
    </Layout>
  );
}
