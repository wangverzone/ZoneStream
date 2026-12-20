import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  Receipt,
  Search,
  XCircle,
} from 'lucide-react';
import type { FounderGlobalTransactionsSummary } from '../../types';

export type GlobalTxFilter = 'all' | 'payments' | 'coins';

export interface CombinedFounderTxItem {
  kind: 'payment' | 'coin';
  id: string;
  uid: string;
  userName: string;
  title: string;
  subtitle: string;
  amountLabel: string;
  isPositive: boolean;
  status?: string;
  createdAt: string;
}

interface FounderTransactionsTabProps {
  isModalView: boolean;
  txLoading: boolean;
  txQuery: string;
  setTxQuery: (v: string) => void;
  txFilter: GlobalTxFilter;
  setTxFilter: (v: GlobalTxFilter) => void;
  paymentsCount: number;
  coinLedgerCount: number;
  txSummary: FounderGlobalTransactionsSummary;
  combinedTransactions: CombinedFounderTxItem[];
  actionBusyId: string | null;
  onPaymentAction: (orderId: string, action: 'approve' | 'reject') => void;
  formatDateTimeId: (iso: string) => string;
}

export function FounderTransactionsTab({
  isModalView,
  txLoading,
  txQuery,
  setTxQuery,
  txFilter,
  setTxFilter,
  paymentsCount,
  coinLedgerCount,
  txSummary,
  combinedTransactions,
  actionBusyId,
  onPaymentAction,
  formatDateTimeId,
}: FounderTransactionsTabProps) {
  return (
    <>
      <div className="p-3.5 sm:px-5 sm:py-4 border-b border-slate-200 dark:border-white/[0.06] space-y-3 bg-slate-50/70 dark:bg-[#0C0E14]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={txQuery}
              onChange={(e) => setTxQuery(e.target.value)}
              placeholder="Cari Order ID, Tx ID, UID, @username, paket, atau catatan..."
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-white dark:bg-[#171A23] border border-slate-200 dark:border-white/10 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#E84A18]"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'payments', label: `Pembayaran (${paymentsCount})` },
                { id: 'coins', label: `Ledger Koin (${coinLedgerCount})` },
              ] as Array<{ id: GlobalTxFilter; label: string }>
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setTxFilter(chip.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
                  txFilter === chip.id
                    ? 'bg-[#E84A18] text-white shadow-sm'
                    : 'bg-white dark:bg-[#171A23] text-slate-600 dark:text-gray-300 border border-slate-200 dark:border-white/10 hover:border-[#E84A18]/50'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
          <div className="rounded-xl bg-white dark:bg-[#171A23] border border-slate-200 dark:border-white/[0.07] px-3 py-2 flex items-center justify-between">
            <span className="text-slate-500 dark:text-gray-400">Menunggu Bayar</span>
            <strong className="font-mono tabular-nums text-amber-600 dark:text-amber-300">
              {txSummary.pendingPayments}
            </strong>
          </div>
          <div className="rounded-xl bg-white dark:bg-[#171A23] border border-slate-200 dark:border-white/[0.07] px-3 py-2 flex items-center justify-between">
            <span className="text-slate-500 dark:text-gray-400">Koin Masuk Global</span>
            <strong className="font-mono tabular-nums text-emerald-600 dark:text-emerald-300">
              +{txSummary.totalCoinsIssued.toLocaleString('id-ID')}
            </strong>
          </div>
          <div className="rounded-xl bg-white dark:bg-[#171A23] border border-slate-200 dark:border-white/[0.07] px-3 py-2 flex items-center justify-between col-span-2 sm:col-span-1">
            <span className="text-slate-500 dark:text-gray-400">Koin Dipakai Global</span>
            <strong className="font-mono tabular-nums text-rose-600 dark:text-rose-300">
              -{txSummary.totalCoinsSpent.toLocaleString('id-ID')}
            </strong>
          </div>
        </div>
      </div>

      <div
        className={`p-3.5 sm:p-5 space-y-2.5 ${
          isModalView ? 'flex-1 overflow-y-auto' : 'max-h-[620px] overflow-y-auto'
        }`}
      >
        {txLoading && combinedTransactions.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-gray-400">
            Memuat riwayat transaksi global...
          </div>
        ) : combinedTransactions.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-gray-400">
            Belum ada riwayat transaksi yang cocok.
          </div>
        ) : (
          combinedTransactions.map((tx) => {
            const busy = actionBusyId === tx.id;
            return (
              <div
                key={`${tx.kind}-${tx.id}`}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#171A23] border border-slate-200 dark:border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      tx.kind === 'payment'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : tx.isPositive
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {tx.kind === 'payment' ? (
                      <CreditCard className="w-4 h-4" />
                    ) : tx.isPositive ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                        {tx.title}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-gray-400">
                        · {tx.userName}{' '}
                        <span className="font-mono tabular-nums">(UID {tx.uid})</span>
                      </span>
                      {tx.kind === 'payment' && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                            tx.status === 'paid'
                              ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                              : tx.status === 'pending'
                              ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                              : 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                          }`}
                        >
                          {tx.status === 'paid'
                            ? 'Lunas'
                            : tx.status === 'pending'
                            ? 'Menunggu'
                            : tx.status === 'expired'
                            ? 'Kedaluwarsa'
                            : 'Gagal'}
                        </span>
                      )}
                    </div>

                    <p className="mt-0.5 text-[11px] text-slate-600 dark:text-gray-300 break-words">
                      {tx.subtitle}
                    </p>

                    <p className="mt-1 text-[10px] text-slate-400 flex items-center gap-1.5">
                      <Receipt className="w-3 h-3" />
                      <span>{formatDateTimeId(tx.createdAt)}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
                  {tx.kind === 'payment' && tx.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onPaymentAction(tx.id, 'approve')}
                        className="min-h-[34px] px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{busy ? '...' : 'Setujui'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onPaymentAction(tx.id, 'reject')}
                        className="min-h-[34px] px-2.5 rounded-xl bg-rose-600/90 hover:bg-rose-500 disabled:opacity-50 text-white text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Tolak</span>
                      </button>
                    </>
                  )}
                  <span
                    className={`text-xs sm:text-sm font-extrabold font-mono tabular-nums whitespace-nowrap ${
                      tx.kind === 'payment'
                        ? tx.status === 'paid'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-700 dark:text-gray-200'
                        : tx.isPositive
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {tx.amountLabel}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
