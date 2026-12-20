import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Home,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import {
  StoreRewardCelebration,
  type StoreRewardEvent,
} from '../components/store/StoreRewardCelebration';
import { useAuth } from '../context/AuthContext';
import {
  formatIdr,
  readLastDokuOrder,
  updateLastDokuOrderStatus,
  type SavedDokuOrder,
} from '../data/dokuPackages';
import { resolveStoreRewardMeta } from '../data/storeCatalog';

type PaymentVisualStatus = 'success' | 'pending' | 'failed';

function normalizeStatus(raw: string | null | undefined): PaymentVisualStatus | null {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return null;
  if (/(success|paid|settled|berhasil|completed|ok)/.test(s)) return 'success';
  if (/(fail|error|cancel|expired|gagal|denied|reject)/.test(s)) return 'failed';
  if (/(pending|wait|process|menunggu|unpaid)/.test(s)) return 'pending';
  return null;
}

function getAuthToken(): string {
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

export function PaymentStatusPage() {
  const [searchParams] = useSearchParams();
  const { refreshUser } = useAuth();
  const refreshedOnSuccessRef = useRef(false);

  const [lastOrder, setLastOrder] = useState<SavedDokuOrder | null>(() =>
    readLastDokuOrder()
  );
  const [serverStatus, setServerStatus] = useState<PaymentVisualStatus | null>(null);
  const [serverItem, setServerItem] = useState<string>('');
  const [serverAmount, setServerAmount] = useState<number>(0);
  const [serverPayUrl, setServerPayUrl] = useState<string>('');
  const [checking, setChecking] = useState(false);
  const [celebrationEvent, setCelebrationEvent] = useState<StoreRewardEvent | null>(null);
  const celebratedOrderRef = useRef<string>('');

  const paramStatus = normalizeStatus(
    searchParams.get('status') ||
      searchParams.get('result') ||
      searchParams.get('transaction_status')
  );

  const orderId =
    searchParams.get('orderId') ||
    searchParams.get('order_id') ||
    searchParams.get('invoice') ||
    lastOrder?.orderId ||
    '';

  const fetchOrderStatus = useCallback(
    async (silent = false) => {
      if (!orderId) return;
      if (!silent) setChecking(true);
      try {
        const token = getAuthToken();
        const res = await fetch(
          `/api/doku/order-status/${encodeURIComponent(orderId)}`,
          {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }
        );
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) return;

        const mapped = normalizeStatus(data.status);
        if (mapped) {
          setServerStatus(mapped);
          updateLastDokuOrderStatus(mapped);
          if (mapped === 'success' && !refreshedOnSuccessRef.current) {
            refreshedOnSuccessRef.current = true;
            void refreshUser();
          }
        }
        if (data.itemName) setServerItem(String(data.itemName));
        if (Number(data.amount) > 0) setServerAmount(Number(data.amount));
        setServerPayUrl(String(data.paymentUrl || ''));
      } catch {
        // Keep current visual state on transient network errors
      } finally {
        if (!silent) setChecking(false);
      }
    },
    [orderId, refreshUser]
  );

  useEffect(() => {
    if (paramStatus && lastOrder) {
      updateLastDokuOrderStatus(paramStatus);
      setLastOrder({ ...lastOrder, status: paramStatus });
    }
  }, [paramStatus]);

  useEffect(() => {
    if (!orderId) return;
    void fetchOrderStatus(false);
    const intervalId = window.setInterval(() => {
      if (serverStatus === 'success' || serverStatus === 'failed') return;
      void fetchOrderStatus(true);
    }, 3500);
    const stopTimer = window.setTimeout(() => {
      window.clearInterval(intervalId);
    }, 120_000);
    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(stopTimer);
    };
  }, [orderId, serverStatus, fetchOrderStatus]);

  const status: PaymentVisualStatus =
    serverStatus || paramStatus || lastOrder?.status || 'pending';

  const itemName =
    serverItem ||
    searchParams.get('item') ||
    searchParams.get('itemName') ||
    lastOrder?.itemName ||
    'Paket VIP / Koin ZoneStream';

  useEffect(() => {
    if (status !== 'success') return;
    const dedupeKey = orderId || itemName;
    if (celebratedOrderRef.current === dedupeKey) return;
    celebratedOrderRef.current = dedupeKey;
    const meta = resolveStoreRewardMeta(itemName);
    setCelebrationEvent({
      id: Date.now(),
      kind: meta.kind,
      itemName: meta.itemName,
      coinsAdded: meta.coinsAdded,
      bonusExp: meta.bonusExp,
      durationDays: meta.durationDays,
    });
  }, [status, orderId, itemName]);

  const rawAmount = Number(
    serverAmount || searchParams.get('amount') || lastOrder?.amount || 0
  );
  const amount = Number.isFinite(rawAmount) && rawAmount > 0 ? rawAmount : 0;
  const activePayUrl = serverPayUrl || (status === 'pending' ? lastOrder?.paymentUrl || '' : '');

  const statusConfig = {
    success: {
      icon: CheckCircle2,
      badge: 'Pembayaran Berhasil',
      title: 'Terima kasih! Transaksi Anda selesai.',
      desc: 'Status VIP, saldo Koin, atau item telah diperbarui otomatis di akun Anda secara real-time.',
      tone: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
      iconWrap: 'bg-emerald-500 text-white',
    },
    pending: {
      icon: Clock,
      badge: 'Menunggu Pembayaran',
      title: 'Transaksi Anda sedang menunggu konfirmasi.',
      desc: 'Silakan selesaikan pembayaran melalui tautan pembayaran. Halaman ini memeriksa status secara otomatis setiap beberapa detik.',
      tone: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300',
      iconWrap: 'bg-amber-500 text-slate-950',
    },
    failed: {
      icon: XCircle,
      badge: 'Pembayaran Gagal',
      title: 'Transaksi belum berhasil atau dibatalkan.',
      desc: 'Tidak ada saldo yang terpotong jika pembayaran dibatalkan atau kedaluwarsa. Anda dapat membuat transaksi baru dari halaman Toko.',
      tone: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300',
      iconWrap: 'bg-rose-500 text-white',
    },
  }[status];

  const StatusIcon = statusConfig.icon;

  return (
    <Layout>
      <div className="max-w-xl mx-auto px-4 py-8 sm:py-12">
        <div className="rounded-3xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-xl space-y-5">
          <div className="flex flex-col items-center text-center gap-3">
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg ${statusConfig.iconWrap}`}
            >
              <StatusIcon className="w-8 h-8" />
            </div>
            <span
              className={`px-3 py-1 rounded-full border text-[11px] font-extrabold ${statusConfig.tone}`}
            >
              {statusConfig.badge}
            </span>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              {statusConfig.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-gray-300 leading-relaxed max-w-md">
              {statusConfig.desc}
            </p>
          </div>

          {status === 'success' && celebrationEvent && (
            <StoreRewardCelebration event={celebrationEvent} showInventoryLink={false} />
          )}

          <div className="rounded-2xl bg-slate-50 dark:bg-[#0D0F14] border border-slate-200 dark:border-white/10 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-gray-400">Order ID</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white break-all text-right">
                {orderId || '-'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-gray-400">Item</span>
              <span className="font-bold text-slate-900 dark:text-white text-right">
                {itemName}
              </span>
            </div>
            {amount > 0 && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-gray-400">Nominal</span>
                <span className="font-mono font-black text-[#E84A18]">
                  {formatIdr(amount)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <span className="text-slate-500 dark:text-gray-400 inline-flex items-center gap-1">
                <CreditCard className="w-3.5 h-3.5" />
                Metode
              </span>
              <span className="font-bold text-slate-800 dark:text-gray-200">
                Metode Pembayaran Instant
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
            {status === 'pending' && activePayUrl && (
              <a
                href={activePayUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Lanjutkan Bayar</span>
              </a>
            )}
            {orderId && status === 'pending' && (
              <button
                type="button"
                disabled={checking}
                onClick={() => void fetchOrderStatus(false)}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                <span>{checking ? 'Memeriksa...' : 'Cek Status'}</span>
              </button>
            )}
            <Link
              to="/store"
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-primary hover:opacity-90 text-primary-content text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-opacity"
            >
              <span>Kembali ke Toko</span>
            </Link>
            <Link
              to="/profile"
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-900 dark:text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Profil &amp; Inventaris</span>
            </Link>
            <Link
              to="/"
              className="min-h-[44px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-gray-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Beranda</span>
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}
