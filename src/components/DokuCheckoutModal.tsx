import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Coins,
  CreditCard,
  Crown,
  Diamond,
  Download,
  ExternalLink,
  Loader2,
  Lock,
  PenLine,
  ShieldCheck,
  SmilePlus,
  Sparkles,
  Tag,
  Ticket,
  Unlock,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function loadJokulCheckoutPopup(paymentUrl: string) {
  if (typeof window === 'undefined' || !paymentUrl) return;
  const isProd =
    paymentUrl.includes('jokul.doku.com') ||
    paymentUrl.includes('api.doku.com') ||
    paymentUrl.includes('checkout.doku.com') ||
    (!paymentUrl.includes('sandbox') && !paymentUrl.includes('staging'));
  const scriptUrl = isProd
    ? 'https://jokul.doku.com/jokul-checkout-js/v1/jokul-checkout-1.0.0.js'
    : 'https://sandbox.doku.com/jokul-checkout-js/v1/jokul-checkout-1.0.0.js';

  const trigger = () => {
    const win = window as unknown as { loadJokulCheckout?: (url: string) => void };
    if (typeof win.loadJokulCheckout === 'function') {
      try {
        win.loadJokulCheckout(paymentUrl);
      } catch (err) {
        console.warn('[Jokul Pop-up fallback to in-app iframe]', err);
      }
    }
  };

  const existing = document.querySelector(`script[src="${scriptUrl}"]`);
  if (existing) {
    trigger();
  } else {
    const script = document.createElement('script');
    script.src = scriptUrl;
    script.async = true;
    script.onload = trigger;
    document.body.appendChild(script);
  }
}
import {
  formatIdr,
  generateDokuOrderId,
  saveLastDokuOrder,
} from '../data/dokuPackages';
import {
  STORE_COIN_PACKAGES,
  STORE_COSMETIC_ITEMS,
  STORE_VIP_PACKAGES,
  resolveStoreRewardMeta,
  type CosmeticItemKind,
} from '../data/storeCatalog';
import { NinnaBadge, NinnaButton, NinnaModal } from './ui/ninna';
import { StoreCatalogView, type DokuPurchaseTarget } from './store/StoreCatalogView';
import {
  StoreRewardCelebration,
  type StoreRewardEvent,
} from './store/StoreRewardCelebration';

interface DokuCheckoutModalProps {
  open: boolean;
  onClose: () => void;
  defaultPackageId?: string;
  /** When true, skips catalog browsing and opens straight to the Order Summary payment confirmation */
  initialConfirmMode?: boolean;
  onPaymentSuccess?: (event: StoreRewardEvent) => void;
}

interface ResolvedOrderMeta extends DokuPurchaseTarget {
  categoryLabel: string;
  detailLabel: string;
  iconKind: 'vip' | 'coins' | CosmeticItemKind;
}

const PAYMENT_CHANNEL_OPTIONS: Array<{
  id: 'all' | 'ewallet' | 'qris' | 'va' | 'retail';
  label: string;
  hint: string;
}> = [
  { id: 'all', label: 'Otomatis (Semua Aktif)', hint: 'Pilih otomatis saluran yang aktif' },
  { id: 'ewallet', label: 'E-Wallet', hint: 'Dompet Digital / OVO / DANA / ShopeePay' },
  { id: 'qris', label: 'QRIS Instan', hint: 'Scan QR semua bank & e-wallet' },
  { id: 'va', label: 'Transfer Bank (VA)', hint: 'BCA, Mandiri, BRI, BNI' },
  { id: 'retail', label: 'Alfamart / Minimarket', hint: 'Bayar tunai di gerai Alfa Group' },
];

const QUICK_PROMO_CODES = [
  { code: 'ZONA10', label: 'ZONA10 (10%)' },
  { code: 'WELCOME5K', label: 'WELCOME5K (-5rb)' },
  { code: 'VIPHEMAT', label: 'VIPHEMAT (15% VIP)' },
  { code: 'DONGHUA20', label: 'DONGHUA20 (20%)' },
];

function evaluatePromoCode(
  rawCode: string,
  priceIdr: number,
  categoryLabel: string
): { ok: boolean; code: string; discount: number; finalPrice: number; message: string } {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { ok: false, code: '', discount: 0, finalPrice: priceIdr, message: 'Masukkan kode promo terlebih dahulu.' };
  }
  if (code === 'ZONA10') {
    if (priceIdr < 5000) {
      return { ok: false, code, discount: 0, finalPrice: priceIdr, message: 'Minimal transaksi Rp 5.000 untuk kode ZONA10.' };
    }
    const discount = Math.round(priceIdr * 0.1);
    return {
      ok: true,
      code,
      discount,
      finalPrice: Math.max(1000, priceIdr - discount),
      message: `Promo ZONA10 aktif! Hemat ${formatIdr(discount)}.`,
    };
  }
  if (code === 'VIPHEMAT') {
    if (!categoryLabel.toLowerCase().includes('vip')) {
      return { ok: false, code, discount: 0, finalPrice: priceIdr, message: 'Kode VIPHEMAT hanya berlaku untuk paket VIP.' };
    }
    const discount = Math.round(priceIdr * 0.15);
    return {
      ok: true,
      code,
      discount,
      finalPrice: Math.max(1000, priceIdr - discount),
      message: `Promo VIPHEMAT aktif! Hemat ${formatIdr(discount)}.`,
    };
  }
  if (code === 'DONGHUA20') {
    if (priceIdr < 20000) {
      return { ok: false, code, discount: 0, finalPrice: priceIdr, message: 'Minimal transaksi Rp 20.000 untuk kode DONGHUA20.' };
    }
    const discount = Math.round(priceIdr * 0.2);
    return {
      ok: true,
      code,
      discount,
      finalPrice: Math.max(1000, priceIdr - discount),
      message: `Promo DONGHUA20 aktif! Hemat ${formatIdr(discount)}.`,
    };
  }
  if (code === 'WELCOME5K') {
    if (priceIdr < 15000) {
      return { ok: false, code, discount: 0, finalPrice: priceIdr, message: 'Minimal transaksi Rp 15.000 untuk kode WELCOME5K.' };
    }
    const discount = 5000;
    return {
      ok: true,
      code,
      discount,
      finalPrice: Math.max(1000, priceIdr - discount),
      message: `Voucher WELCOME5K aktif! Potongan langsung ${formatIdr(discount)}.`,
    };
  }
  return {
    ok: false,
    code,
    discount: 0,
    finalPrice: priceIdr,
    message: 'Kode promo tidak ditemukan atau sudah berakhir.',
  };
}

const PAYMENT_METHOD_BADGES = [
  'QRIS',
  'GoPay',
  'DANA',
  'OVO',
  'ShopeePay',
  'BCA',
  'Mandiri',
  'BRI',
  'BNI',
  'Alfamart',
];

function resolveItemById(id?: string): ResolvedOrderMeta {
  const clean = String(id || '').trim().toLowerCase();
  const vip = STORE_VIP_PACKAGES.find((p) => p.id === clean);
  if (vip) {
    return {
      packageId: vip.id,
      itemName: vip.itemName,
      priceIdr: vip.priceIdr,
      categoryLabel: 'Langganan VIP',
      detailLabel: `Masa aktif ${vip.durationDays} hari · Bonus +${vip.bonusExp.toLocaleString('id-ID')} EXP`,
      iconKind: 'vip',
    };
  }
  const coin = STORE_COIN_PACKAGES.find((p) => p.id === clean);
  if (coin) {
    return {
      packageId: coin.id,
      itemName: coin.itemName,
      priceIdr: coin.priceIdr,
      categoryLabel: 'Top Up Koin',
      detailLabel:
        coin.bonusCoins > 0
          ? `${coin.baseCoins.toLocaleString('id-ID')} + ${coin.bonusCoins.toLocaleString('id-ID')} bonus = ${coin.totalCoins.toLocaleString('id-ID')} Koin`
          : `Total ${coin.totalCoins.toLocaleString('id-ID')} Koin langsung masuk`,
      iconKind: 'coins',
    };
  }
  const cos = STORE_COSMETIC_ITEMS.find((p) => p.id === clean);
  if (cos) {
    return {
      packageId: cos.id,
      itemName: cos.itemName,
      priceIdr: cos.priceIdr,
      categoryLabel:
        cos.subCategory === 'frame'
          ? 'Bingkai Avatar'
          : cos.subCategory === 'deco'
          ? 'Dekorasi Spesial'
          : cos.subCategory === 'profile-effect'
          ? 'Efek Profil'
          : cos.subCategory === 'nameplate'
          ? 'Nameplate'
          : cos.subCategory === 'title'
          ? 'Title & Warna Nama'
          : 'Tiket & Efek',
      detailLabel: cos.consumable
        ? cos.durationHours
          ? `Aktif ${cos.durationHours} jam · Masuk ke Inventaris`
          : 'Item sekali pakai · Masuk ke Inventaris'
        : 'Permanen · Otomatis masuk ke Inventaris',
      iconKind: cos.kind,
    };
  }
  const fallback = STORE_VIP_PACKAGES[2]; // VIP Bulanan (30 Hari)
  return {
    packageId: fallback.id,
    itemName: fallback.itemName,
    priceIdr: fallback.priceIdr,
    categoryLabel: 'Langganan VIP',
    detailLabel: `Masa aktif ${fallback.durationDays} hari · Bonus +${fallback.bonusExp.toLocaleString('id-ID')} EXP`,
    iconKind: 'vip',
  };
}

function renderOrderIcon(iconKind: ResolvedOrderMeta['iconKind']) {
  switch (iconKind) {
    case 'vip':
      return <Crown className="w-6 h-6 text-warning" />;
    case 'coins':
      return <Coins className="w-6 h-6 text-warning" />;
    case 'frame':
    case 'profile-effect':
    case 'nameplate':
      return <Sparkles className="w-6 h-6 text-primary" />;
    case 'title':
      return <Diamond className="w-6 h-6 text-cyan-300" />;
    case 'name-color':
      return <Sparkles className="w-6 h-6 text-info" />;
    case 'ticket-offline':
      return <Download className="w-6 h-6 text-secondary" />;
    case 'ticket-vip-ep':
      return <Unlock className="w-6 h-6 text-warning" />;
    case 'ticket-rename':
      return <PenLine className="w-6 h-6 text-info" />;
    case 'sticker-pack':
      return <SmilePlus className="w-6 h-6 text-primary" />;
    default:
      return <Ticket className="w-6 h-6 text-success" />;
  }
}

export function DokuCheckoutModal({
  open,
  onClose,
  defaultPackageId = 'vip-30d',
  initialConfirmMode = false,
  onPaymentSuccess,
}: DokuCheckoutModalProps) {
  const { user, applyUserSnapshot, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [selected, setSelected] = useState<ResolvedOrderMeta>(() =>
    resolveItemById(defaultPackageId)
  );
  const [confirmMode, setConfirmMode] = useState<boolean>(initialConfirmMode);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discount: number;
    finalPrice: number;
  } | null>(null);
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [preferredChannel, setPreferredChannel] = useState<
    'all' | 'ewallet' | 'qris' | 'va' | 'retail'
  >('all');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [paidRewardEvent, setPaidRewardEvent] = useState<StoreRewardEvent | null>(null);

  const defaultTab = useMemo(() => {
    const id = String(defaultPackageId || '').toLowerCase();
    if (id.startsWith('coins')) return 'coins' as const;
    if (
      id.startsWith('frame') ||
      id.startsWith('deco') ||
      id.startsWith('effect') ||
      id.startsWith('title') ||
      id.startsWith('color') ||
      id.startsWith('ticket') ||
      id.startsWith('card-sticker')
    ) {
      return 'cosmetic' as const;
    }
    return 'vip' as const;
  }, [defaultPackageId]);

  useEffect(() => {
    if (!open) return;
    setSelected(resolveItemById(defaultPackageId));
    setConfirmMode(initialConfirmMode);
    setCustomerName((prev) => prev || user?.name || user?.username || '');
    setCustomerEmail((prev) => prev || user?.email || '');
    setPromoCode('');
    setAppliedPromo(null);
    setPromoFeedback(null);
    setPreferredChannel('all');
    setErrorMsg(null);
    setPaymentUrl(null);
    setActiveOrderId(null);
    setPaidRewardEvent(null);
  }, [open, defaultPackageId, initialConfirmMode, user?.name, user?.username, user?.email]);

  useEffect(() => {
    if (!open || !paymentUrl || !activeOrderId || paidRewardEvent) return;

    let cancelled = false;
    const pollStatus = async () => {
      try {
        const token =
          localStorage.getItem('zonestream_session_token_v1') ||
          localStorage.getItem('donghive_session_token_v1') ||
          '';
        const res = await fetch(
          `/api/doku/order-status/${encodeURIComponent(activeOrderId)}`,
          {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }
        );
        const data = await res.json().catch(() => null);
        if (cancelled || !res.ok || !data?.ok) return;

        const statusStr = String(data.status || '').toLowerCase();
        if (statusStr === 'paid' || statusStr === 'success') {
          if (data.user) {
            applyUserSnapshot(data.user);
          } else {
            await refreshUser();
          }
          const meta = resolveStoreRewardMeta(selected.packageId || data.itemName || selected.itemName);
          const evt: StoreRewardEvent = {
            id: Date.now(),
            kind: meta.kind,
            itemName: meta.itemName,
            coinsAdded: meta.coinsAdded,
            bonusExp: meta.bonusExp,
            durationDays: meta.durationDays,
          };
          setPaidRewardEvent(evt);
          onPaymentSuccess?.(evt);
        }
      } catch {
        // Ignore transient poll errors
      }
    };

    const intervalId = window.setInterval(() => {
      void pollStatus();
    }, 2500);

    const onMessage = (e: MessageEvent) => {
      if (
        (typeof e.data === 'string' && (e.data.includes('success') || e.data.includes('paid'))) ||
        (typeof e.data === 'object' && e.data && (e.data.status === 'success' || e.data.status === 'paid'))
      ) {
        void pollStatus();
      }
    };
    window.addEventListener('message', onMessage);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('message', onMessage);
    };
  }, [
    open,
    paymentUrl,
    activeOrderId,
    paidRewardEvent,
    selected.packageId,
    selected.itemName,
    applyUserSnapshot,
    refreshUser,
    onPaymentSuccess,
  ]);

  const configuredBackendUrl = String(import.meta.env.VITE_BACKEND_PAYMENT_URL || '').trim();
  const backendUrl = configuredBackendUrl || '/api/doku/create-payment';

  const payableAmount = appliedPromo ? appliedPromo.finalPrice : selected.priceIdr;

  const handleApplyPromo = (overrideCode?: string) => {
    const targetCode = typeof overrideCode === 'string' ? overrideCode : promoCode;
    if (typeof overrideCode === 'string') {
      setPromoCode(overrideCode);
    }
    const evaluated = evaluatePromoCode(targetCode, selected.priceIdr, selected.categoryLabel);
    if (!evaluated.ok) {
      setAppliedPromo(null);
      setPromoFeedback({ ok: false, text: evaluated.message });
      return;
    }
    setAppliedPromo({
      code: evaluated.code,
      discount: evaluated.discount,
      finalPrice: evaluated.finalPrice,
    });
    setPromoFeedback({ ok: true, text: evaluated.message });
  };

  const handlePayNow = async () => {
    setErrorMsg(null);

    if (!user || !user.uid) {
      setErrorMsg('Silakan Login atau Daftar akun terlebih dahulu agar paket VIP / Koin otomatis masuk ke akun Anda.');
      return;
    }

    const cleanName = (user.name || user.username || customerName).trim();
    const cleanEmail = (user.email || customerEmail).trim();

    if (!cleanName || !cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Mohon lengkapi nama dan alamat email yang valid terlebih dahulu.');
      return;
    }

    const orderId = generateDokuOrderId(selected.packageId);
    const payload = {
      orderId,
      packageId: selected.packageId,
      amount: payableAmount,
      customerName: cleanName,
      customerEmail: cleanEmail,
      userId: user.uid,
      itemName: selected.itemName,
      ...(appliedPromo?.code ? { promoCode: appliedPromo.code } : {}),
      preferredChannel,
    };

    const token =
      localStorage.getItem('zonestream_session_token_v1') ||
      localStorage.getItem('donghive_session_token_v1') ||
      '';

    setSubmitting(true);
    try {
      const response = await fetch(backendUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setErrorMsg(
          String(
            data?.error ||
              data?.message ||
              `Layanan pembayaran menolak permintaan (HTTP ${response.status}).`
          )
        );
        return;
      }

      const resolvedUrl = String(
        data?.payment_url || data?.response?.payment?.url || ''
      ).trim();

      if (!resolvedUrl || !/^https?:\/\//i.test(resolvedUrl)) {
        setErrorMsg('Server tidak mengembalikan tautan pembayaran yang valid.');
        return;
      }

      saveLastDokuOrder({
        orderId,
        amount: payableAmount,
        itemName: selected.itemName,
        customerName: cleanName,
        customerEmail: cleanEmail,
        paymentUrl: resolvedUrl,
        createdAt: new Date().toISOString(),
        status: 'pending',
      });

      setActiveOrderId(orderId);
      setPaymentUrl(resolvedUrl);

      // Buka Pop-up resmi DOKU jika didukung browser tanpa redirect
      loadJokulCheckoutPopup(resolvedUrl);
    } catch {
      setErrorMsg(
        'Gagal terhubung ke layanan pembayaran. Periksa koneksi internet Anda lalu coba lagi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // 1. Popup Peringatan jika Pengunjung Belum Login
  if (open && !user) {
    return (
      <NinnaModal
        open={open}
        onClose={onClose}
        size="md"
        eyebrow={
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-500">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Verifikasi Akun</span>
          </div>
        }
        title="Login Diperlukan"
        subtitle="Masuk ke akun ZonaStream kamu untuk melanjutkan pembelian."
      >
        <div className="space-y-5 py-2 text-center">
          <div className="w-16 h-16 rounded-3xl bg-amber-500/15 border border-amber-500/30 text-amber-400 mx-auto flex items-center justify-center shadow-lg shadow-amber-500/10">
            <Crown className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Belum Masuk ke Akun
            </h3>
            <p className="text-sm text-slate-600 dark:text-gray-300 leading-relaxed px-2">
              Silakan Login atau Daftar akun terlebih dahulu agar paket VIP / Koin otomatis masuk ke akun Anda
            </p>
          </div>
          <div className="pt-2 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/login');
              }}
              className="w-full min-h-[46px] px-5 rounded-xl bg-gradient-to-r from-[#E84A18] to-[#FF6B3D] hover:opacity-95 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md shadow-[#E84A18]/25 transition-all active:scale-[0.98]"
            >
              <span>Masuk / Daftar Akun</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[42px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-gray-300 text-xs font-bold transition-colors"
            >
              Nanti Saja
            </button>
          </div>
        </div>
      </NinnaModal>
    );
  }

  return (
    <NinnaModal
      open={open}
      onClose={onClose}
      size={paymentUrl ? '2xl' : confirmMode ? 'lg' : '3xl'}
      eyebrow={
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
          <ShieldCheck className="w-3.5 h-3.5 text-success" />
          <span>Pembayaran Aman · Toko ZonaStream</span>
        </div>
      }
      title={
        paidRewardEvent
          ? 'Pembayaran Berhasil'
          : paymentUrl
          ? 'Selesaikan Pembayaran'
          : confirmMode
          ? 'Ringkasan Pesanan'
          : 'Toko'
      }
      subtitle={
        paidRewardEvent
          ? 'Pesananmu sudah terverifikasi otomatis dan masuk ke akun.'
          : paymentUrl
          ? 'Pilih metode pembayaran (QRIS / E-Wallet / Virtual Account) langsung di bawah ini.'
          : confirmMode
          ? 'Periksa detail pesananmu. Item otomatis aktif setelah pembayaran terverifikasi.'
          : 'Pilih paket VIP, Top Up Koin, Bingkai Avatar, Title, atau Tiket fungsional.'
      }
    >
      {paidRewardEvent ? (
        <div className="space-y-4">
          <StoreRewardCelebration event={paidRewardEvent} showInventoryLink />
          <NinnaButton variant="solid" color="primary" fullWidth onClick={onClose}>
            Selesai
          </NinnaButton>
        </div>
      ) : paymentUrl ? (
        <div className="space-y-3">
          {/* Header Bar inside Payment View */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-100 dark:bg-[#161822] border border-slate-200 dark:border-white/10">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                  {selected.itemName}
                </p>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-gray-400 font-mono-tabular mt-0.5">
                Total: <span className="font-bold text-[#E84A18]">{formatIdr(payableAmount)}</span> · Order: #{activeOrderId?.slice(-8)}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => loadJokulCheckoutPopup(paymentUrl)}
                title="Buka Pop-up Pembayaran Resmi"
                className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-[#1F2230] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-gray-200 hover:text-[#E84A18] transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#E84A18]" />
                <span>Mode Pop-up</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-white/10 dark:hover:bg-white/15 text-slate-600 dark:text-gray-300 transition-colors"
                title="Tutup (Batalkan)"
                aria-label="Tutup pembayaran"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Clean In-App Embedded Iframe */}
          <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E1016] shadow-xl">
            <iframe
              src={paymentUrl}
              title="ZonaStream Secure Checkout"
              className="w-full h-[520px] sm:h-[600px] border-0"
              allow="payment; camera; microphone; geolocation"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-top-navigation-by-user-activation"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>

          {/* Real-time Status Indicator */}
          <div className="flex items-center justify-between text-xs px-1 text-slate-500 dark:text-gray-400">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[11px]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E84A18]" />
              <span>Menunggu konfirmasi pembayaran otomatis...</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-[11px] font-bold text-slate-600 dark:text-gray-400 hover:text-rose-500 underline"
            >
              Batalkan
            </button>
          </div>
        </div>
      ) : confirmMode ? (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => {
              setConfirmMode(false);
              setErrorMsg(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-base-content/65 hover:text-base-content transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ganti paket atau item</span>
          </button>

          {/* Order Summary Card */}
          <div className="rounded-2xl bg-base-50 border border-border overflow-hidden">
            <div className="p-4 flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-base-100 border border-border flex items-center justify-center shrink-0">
                {renderOrderIcon(selected.iconKind)}
              </div>
              <div className="min-w-0 flex-1">
                <NinnaBadge variant="soft" color="primary" size="xs" className="mb-1">
                  {selected.categoryLabel}
                </NinnaBadge>
                <p className="text-sm font-extrabold text-base-content truncate">
                  {selected.itemName}
                </p>
                <p className="text-[11px] text-base-content/60 truncate">
                  {selected.detailLabel}
                </p>
              </div>
            </div>

            <div className="border-t border-border/70 px-4 py-3 space-y-1.5 text-xs bg-base-100/40">
              <div className="flex items-center justify-between text-base-content/65">
                <span>Harga Item</span>
                <span className="font-mono-tabular">{formatIdr(selected.priceIdr)}</span>
              </div>
              {appliedPromo && (
                <div className="flex items-center justify-between text-success">
                  <span>Diskon Voucher ({appliedPromo.code})</span>
                  <span className="font-mono-tabular font-bold">
                    -{formatIdr(appliedPromo.discount)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-base-content/65">
                <span>Biaya Layanan</span>
                <span className="font-semibold text-success">Gratis</span>
              </div>
              <div className="flex items-center justify-between pt-2 mt-1 border-t border-border/60">
                <span className="font-bold text-base-content">Total Pembayaran</span>
                <span className="text-lg font-black font-mono-tabular text-primary">
                  {formatIdr(payableAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Buyer Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-base-content/80 mb-1.5">
                Nama Lengkap
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nama pembeli"
                className="w-full h-10 px-3 rounded-xl bg-base-50 border border-border text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-base-content/80 mb-1.5">
                Email Bukti Pembayaran
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="email@contoh.com"
                className="w-full h-10 px-3 rounded-xl bg-base-50 border border-border text-sm text-base-content focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Payment Method Selector */}
          <div>
            <label className="block text-xs font-semibold text-base-content/80 mb-1.5">
              Pilih Metode Pembayaran
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PAYMENT_CHANNEL_OPTIONS.map((ch) => {
                const active = preferredChannel === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setPreferredChannel(ch.id)}
                    title={ch.hint}
                    className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-primary bg-primary/12 text-base-content shadow-sm'
                        : 'border-border bg-base-50 text-base-content/75 hover:border-border-hover hover:text-base-content'
                    }`}
                  >
                    <p className="text-[11px] font-bold leading-tight">{ch.label}</p>
                    <p className="text-[10px] text-base-content/50 truncate mt-0.5">{ch.hint}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Promo Code */}
          <div>
            <label className="block text-xs font-semibold text-base-content/80 mb-1.5">
              Kode Promo <span className="text-base-content/45 font-normal">(Opsional)</span>
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-base-content/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => {
                    setPromoCode(e.target.value.toUpperCase());
                    if (promoFeedback) setPromoFeedback(null);
                  }}
                  placeholder="Masukkan kode voucher jika ada"
                  className="w-full h-10 pl-8 pr-3 rounded-xl bg-base-50 border border-border text-xs font-semibold uppercase tracking-wide text-base-content focus:outline-none focus:border-primary"
                />
              </div>
              {appliedPromo ? (
                <NinnaButton
                  type="button"
                  variant="outline"
                  color="neutral"
                  size="md"
                  onClick={() => {
                    setPromoCode('');
                    setAppliedPromo(null);
                    setPromoFeedback(null);
                  }}
                >
                  Hapus
                </NinnaButton>
              ) : (
                <NinnaButton
                  type="button"
                  variant="outline"
                  color="neutral"
                  size="md"
                  onClick={() => handleApplyPromo()}
                >
                  Pakai
                </NinnaButton>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="text-[10px] text-base-content/50 mr-0.5">Voucher tersedia:</span>
              {QUICK_PROMO_CODES.map((v) => (
                <button
                  key={v.code}
                  type="button"
                  onClick={() => handleApplyPromo(v.code)}
                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold transition-colors cursor-pointer ${
                    appliedPromo?.code === v.code
                      ? 'border-success/60 bg-success/15 text-success'
                      : 'border-border bg-base-50 text-base-content/70 hover:text-base-content hover:border-primary/50'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            {promoFeedback && (
              <p
                className={`text-[11px] mt-1.5 font-semibold ${
                  promoFeedback.ok ? 'text-success' : 'text-warning'
                }`}
              >
                {promoFeedback.text}
              </p>
            )}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-danger/15 border border-danger/35 text-danger text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Primary Pay Button */}
          <NinnaButton
            variant="solid"
            color="primary"
            size="lg"
            fullWidth
            loading={submitting}
            onClick={() => void handlePayNow()}
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyiapkan halaman pembayaran aman...</span>
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4" />
                <span>Bayar Sekarang — {formatIdr(payableAmount)}</span>
              </>
            )}
          </NinnaButton>

          {/* Trust Footer + Supported Payment Channel Badges */}
          <div className="pt-1 space-y-2.5">
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-base-content/65">
              <ShieldCheck className="w-3.5 h-3.5 text-success shrink-0" />
              <span>Pembayaran instan &amp; aman terverifikasi otomatis</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {PAYMENT_METHOD_BADGES.map((method) => (
                <span
                  key={method}
                  className="px-2 py-0.5 rounded-md bg-base-50 border border-border text-[10px] font-bold tracking-wide text-base-content/75"
                >
                  {method}
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <StoreCatalogView
          defaultTab={defaultTab}
          compact
          onSelectRupiahItem={(target) => {
            setSelected(resolveItemById(target.packageId));
            setConfirmMode(true);
            setPromoCode('');
            setAppliedPromo(null);
            setPromoFeedback(null);
            setPreferredChannel('all');
            setErrorMsg(null);
          }}
          onRequireLogin={() => {
            onClose();
            navigate('/profile');
          }}
        />
      )}
    </NinnaModal>
  );
}
