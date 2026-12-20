import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CreditCard,
  ExternalLink,
  Loader2,
  ShieldCheck,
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
} from '../data/storeCatalog';
import { NinnaBadge, NinnaButton, NinnaModal } from './ui/ninna';
import { StoreCatalogView, type DokuPurchaseTarget } from './store/StoreCatalogView';

interface DokuCheckoutModalProps {
  open: boolean;
  onClose: () => void;
  defaultPackageId?: string;
  /** When true, skips catalog browsing and opens straight to the DOKU payment confirmation form */
  initialConfirmMode?: boolean;
}

function resolveItemById(id?: string): DokuPurchaseTarget {
  const clean = String(id || '').trim().toLowerCase();
  const vip = STORE_VIP_PACKAGES.find((p) => p.id === clean);
  if (vip) return { packageId: vip.id, itemName: vip.itemName, priceIdr: vip.priceIdr };
  const coin = STORE_COIN_PACKAGES.find((p) => p.id === clean);
  if (coin) return { packageId: coin.id, itemName: coin.itemName, priceIdr: coin.priceIdr };
  const cos = STORE_COSMETIC_ITEMS.find((p) => p.id === clean);
  if (cos) return { packageId: cos.id, itemName: cos.itemName, priceIdr: cos.priceIdr };
  const fallback = STORE_VIP_PACKAGES[2]; // VIP Bulanan (30 Hari)
  return { packageId: fallback.id, itemName: fallback.itemName, priceIdr: fallback.priceIdr };
}

export function DokuCheckoutModal({
  open,
  onClose,
  defaultPackageId = 'vip-30d',
  initialConfirmMode = false,
}: DokuCheckoutModalProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [selected, setSelected] = useState<DokuPurchaseTarget>(() =>
    resolveItemById(defaultPackageId)
  );
  const [confirmMode, setConfirmMode] = useState<boolean>(initialConfirmMode);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);

  const defaultTab = useMemo(() => {
    const id = String(defaultPackageId || '').toLowerCase();
    if (id.startsWith('coins')) return 'coins' as const;
    if (id.startsWith('frame') || id.startsWith('title') || id.startsWith('color') || id.startsWith('ticket')) {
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
    setErrorMsg(null);
    setPaymentUrl(null);
    setActiveOrderId(null);
  }, [open, defaultPackageId, initialConfirmMode, user?.name, user?.username, user?.email]);

  const configuredBackendUrl = String(import.meta.env.VITE_BACKEND_PAYMENT_URL || '').trim();
  const backendUrl = configuredBackendUrl || '/api/doku/create-payment';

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
              `Server pembayaran menolak permintaan (HTTP ${response.status}).`
          )
        );
        return;
      }

      const resolvedUrl = String(
        data?.payment_url || data?.response?.payment?.url || ''
      ).trim();

      if (!resolvedUrl || !/^https?:\/\//i.test(resolvedUrl)) {
        setErrorMsg('Backend tidak mengembalikan tautan pembayaran yang valid.');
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
        'Gagal terhubung ke server pembayaran. Periksa koneksi internet Anda lalu coba lagi.'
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
          <CreditCard className="w-3.5 h-3.5" />
          <span>DOKU Checkout · Toko ZonaStream</span>
        </div>
      }
      title={
        paymentUrl
          ? 'Tautan Pembayaran Siap'
          : confirmMode
          ? 'Konfirmasi Pembayaran'
          : 'Toko VIP & Item'
      }
      subtitle={
        paymentUrl
          ? 'Selesaikan transaksi pada tautan pembayaran resmi di bawah ini.'
          : confirmMode
          ? 'Hadiah masuk otomatis ke akun & Inventaris setelah pembayaran lunas.'
          : 'Pilih paket VIP, Top Up Koin, Bingkai Avatar, Title, atau Tiket 24 Jam.'
      }
    >
      {paymentUrl ? (
        <div className="rounded-2xl border border-success/35 bg-success/10 p-5 space-y-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-success text-success-content mx-auto flex items-center justify-center">
            <Check className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-base-content">{selected.itemName}</p>
            <p className="text-lg font-black font-mono-tabular text-base-content">
              {formatIdr(selected.priceIdr)}
            </p>
            <p className="text-xs text-base-content/65 font-mono-tabular">
              Order ID: {activeOrderId}
            </p>
          </div>
          <a
            href={paymentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[46px] px-4 rounded-xl bg-primary hover:opacity-90 text-primary-content text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-opacity"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Buka Halaman Pembayaran DOKU</span>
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

          <div className="rounded-xl bg-base-50 border border-border p-4 flex items-center justify-between gap-3">
            <div>
              <NinnaBadge variant="soft" color="primary" size="xs" className="mb-1.5">
                DOKU Checkout
              </NinnaBadge>
              <p className="text-sm font-extrabold text-base-content">{selected.itemName}</p>
            </div>
            <p className="text-lg font-black font-mono-tabular text-primary whitespace-nowrap">
              {formatIdr(selected.priceIdr)}
            </p>
          </div>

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
                Email Pembeli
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

          {errorMsg && (
            <div className="p-3 rounded-xl bg-danger/15 border border-danger/35 text-danger text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="rounded-xl bg-base-50 border border-border p-3 flex items-center gap-2 text-xs text-base-content/70">
            <ShieldCheck className="w-4 h-4 text-success shrink-0" />
            <span>
              Pembayaran aman terenkripsi via DOKU Checkout. Item aktif otomatis setelah lunas.
            </span>
          </div>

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
                <span>Memproses pembayaran...</span>
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4" />
                <span>Bayar Sekarang — {formatIdr(selected.priceIdr)}</span>
              </>
            )}
          </NinnaButton>
        </div>
      ) : (
        <StoreCatalogView
          defaultTab={defaultTab}
          compact
          onSelectRupiahItem={(target) => {
            setSelected(target);
            setConfirmMode(true);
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
