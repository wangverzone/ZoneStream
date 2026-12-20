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
  PenLine,
  ShieldCheck,
  SmilePlus,
  Sparkles,
  Tag,
  Ticket,
  Unlock,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);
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
    setPromoFeedback(null);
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
    }, 3500);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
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

  const handleApplyPromo = () => {
    const code = promoCode.trim();
    if (!code) {
      setPromoFeedback('Masukkan kode promo terlebih dahulu.');
      return;
    }
    setPromoFeedback('Kode promo tidak ditemukan atau sudah berakhir.');
  };

  const handlePayNow = async () => {
    setErrorMsg(null);
    const cleanName = customerName.trim();
    const cleanEmail = customerEmail.trim();

    if (!cleanName || !cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Mohon lengkapi nama dan alamat email yang valid terlebih dahulu.');
      return;
    }

    const orderId = generateDokuOrderId(selected.packageId);
    const payload = {
      orderId,
      packageId: selected.packageId,
      amount: selected.priceIdr,
      customerName: cleanName,
      customerEmail: cleanEmail,
      itemName: selected.itemName,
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
        amount: selected.priceIdr,
        itemName: selected.itemName,
        customerName: cleanName,
        customerEmail: cleanEmail,
        paymentUrl: resolvedUrl,
        createdAt: new Date().toISOString(),
        status: 'pending',
      });

      setActiveOrderId(orderId);
      setPaymentUrl(resolvedUrl);

      const inIframe = (() => {
        try {
          return window.self !== window.top;
        } catch {
          return true;
        }
      })();
      if (!inIframe) {
        window.location.assign(resolvedUrl);
      }
    } catch {
      setErrorMsg(
        'Gagal terhubung ke layanan pembayaran. Periksa koneksi internet Anda lalu coba lagi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <NinnaModal
      open={open}
      onClose={onClose}
      size={confirmMode || paymentUrl ? 'lg' : '3xl'}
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
          ? 'Tautan Pembayaran Siap'
          : confirmMode
          ? 'Ringkasan Pesanan'
          : 'Toko'
      }
      subtitle={
        paidRewardEvent
          ? 'Pesananmu sudah terverifikasi otomatis dan masuk ke akun.'
          : paymentUrl
          ? 'Pilih metode pembayaran favoritmu dan selesaikan transaksi dengan aman.'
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
        <div className="rounded-2xl border border-success/35 bg-success/10 p-5 space-y-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-success text-success-content mx-auto flex items-center justify-center">
            <Check className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-base-content">{selected.itemName}</p>
            <p className="text-xs text-base-content/65">{selected.detailLabel}</p>
            <p className="text-lg font-black font-mono-tabular text-base-content pt-1">
              {formatIdr(selected.priceIdr)}
            </p>
            <p className="text-xs text-base-content/60 font-mono-tabular">
              Nomor Pesanan: {activeOrderId}
            </p>
          </div>
          <a
            href={paymentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[46px] px-4 rounded-xl bg-primary hover:opacity-90 text-primary-content text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-opacity"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Lanjutkan ke Halaman Pembayaran</span>
          </a>
          <NinnaButton
            variant="outline"
            color="neutral"
            fullWidth
            onClick={() => {
              onClose();
              navigate(
                `/payment/status?status=pending&orderId=${encodeURIComponent(
                  activeOrderId || ''
                )}&amount=${selected.priceIdr}&item=${encodeURIComponent(selected.itemName)}`
              );
            }}
          >
            Lihat Status Pembayaran
          </NinnaButton>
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
              <div className="flex items-center justify-between text-base-content/65">
                <span>Biaya Layanan</span>
                <span className="font-semibold text-success">Gratis</span>
              </div>
              <div className="flex items-center justify-between pt-2 mt-1 border-t border-border/60">
                <span className="font-bold text-base-content">Total Pembayaran</span>
                <span className="text-lg font-black font-mono-tabular text-primary">
                  {formatIdr(selected.priceIdr)}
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
              <NinnaButton
                type="button"
                variant="outline"
                color="neutral"
                size="md"
                onClick={handleApplyPromo}
              >
                Pakai
              </NinnaButton>
            </div>
            {promoFeedback && (
              <p className="text-[11px] text-warning mt-1.5 font-medium">{promoFeedback}</p>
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
                <span>Bayar Sekarang — {formatIdr(selected.priceIdr)}</span>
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
            setPromoFeedback(null);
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
