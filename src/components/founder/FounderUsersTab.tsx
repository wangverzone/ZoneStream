import React from 'react';
import {
  AlertTriangle,
  Ban,
  Clock,
  Coins,
  ExternalLink,
  Flame,
  Heart,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { FounderMonitorUser } from '../../types';
import { AvatarDecoration } from '../AvatarDecoration';
import { CountryFlagBadge } from '../CountryFlag';
import { VerifiedBadge } from '../VerifiedBadge';

export type MonitorFilter = 'all' | 'recent' | 'online' | 'banned' | 'vip' | 'member';

interface FounderUsersTabProps {
  isModalView: boolean;
  loading: boolean;
  users: FounderMonitorUser[];
  filteredUsers: FounderMonitorUser[];
  query: string;
  setQuery: (v: string) => void;
  banReasonInput: string;
  setBanReasonInput: (v: string) => void;
  filter: MonitorFilter;
  setFilter: (v: MonitorFilter) => void;
  stats: {
    total: number;
    recentLogins: number;
    online: number;
    vip: number;
    members: number;
    banned: number;
  };
  massConfirm: 'ban-all' | 'unban-all' | null;
  setMassConfirm: (v: 'ban-all' | 'unban-all' | null) => void;
  massBusy: boolean;
  busyUid: string | null;
  onMassBan: (banAll: boolean) => void;
  onToggleBanUser: (u: FounderMonitorUser) => void;
  onOpenControlModal: (u: FounderMonitorUser) => void;
  onCloseConsole: () => void;
  formatRelativeTime: (iso: string) => string;
  formatVipRemaining: (expiry?: string | null, isPremium?: boolean) => string;
}

export function FounderUsersTab({
  isModalView,
  loading,
  users,
  filteredUsers,
  query,
  setQuery,
  banReasonInput,
  setBanReasonInput,
  filter,
  setFilter,
  stats,
  massConfirm,
  setMassConfirm,
  massBusy,
  busyUid,
  onMassBan,
  onToggleBanUser,
  onOpenControlModal,
  onCloseConsole,
  formatRelativeTime,
  formatVipRemaining,
}: FounderUsersTabProps) {
  return (
    <>
      <div className="p-3.5 sm:px-5 sm:py-4 border-b border-slate-200 dark:border-white/[0.06] space-y-3 bg-slate-50/70 dark:bg-[#0C0E14]">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, @username, email, UID..."
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-white dark:bg-[#171A23] border border-slate-200 dark:border-white/10 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#E84A18]"
            />
          </div>
          <input
            type="text"
            maxLength={120}
            value={banReasonInput}
            onChange={(e) => setBanReasonInput(e.target.value)}
            placeholder="Alasan ban (opsional, mis: Spam / Scam)"
            className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#171A23] border border-slate-200 dark:border-white/10 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-rose-500"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {(
              [
                { id: 'all', label: `Semua (${stats.total})` },
                { id: 'recent', label: `Baru Login (${stats.recentLogins})` },
                { id: 'online', label: `Online (${stats.online})` },
                { id: 'vip', label: `VIP (${stats.vip})` },
                { id: 'member', label: 'Member' },
                { id: 'banned', label: `Dibanned (${stats.banned})` },
              ] as Array<{ id: MonitorFilter; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
                  filter === tab.id
                    ? 'bg-[#E84A18] text-white shadow-sm'
                    : 'bg-white dark:bg-[#171A23] text-slate-600 dark:text-gray-300 border border-slate-200 dark:border-white/10 hover:border-[#E84A18]/50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMassConfirm(massConfirm === 'ban-all' ? null : 'ban-all')}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Ban Semua</span>
            </button>
            <button
              type="button"
              onClick={() => setMassConfirm(massConfirm === 'unban-all' ? null : 'unban-all')}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Unban Semua</span>
            </button>
          </div>
        </div>

        {massConfirm && (
          <div
            className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2.5 ${
              massConfirm === 'ban-all'
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-200'
                : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-200'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {massConfirm === 'ban-all'
                  ? `Yakin ban SEMUA ${stats.members} user non-founder secara real-time?`
                  : `Yakin buka ban (unban) untuk semua ${stats.banned} user yang dibanned?`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={massBusy}
                onClick={() => onMassBan(massConfirm === 'ban-all')}
                className={`px-3 py-1.5 rounded-xl text-white text-xs font-extrabold ${
                  massConfirm === 'ban-all'
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : 'bg-emerald-600 hover:bg-emerald-500'
                }`}
              >
                {massBusy ? 'Memproses...' : 'Ya, Eksekusi'}
              </button>
              <button
                type="button"
                disabled={massBusy}
                onClick={() => setMassConfirm(null)}
                className="px-3 py-1.5 rounded-xl bg-white/70 dark:bg-white/10 text-slate-700 dark:text-gray-200 text-xs font-bold"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </div>

      <div
        className={`p-3.5 sm:p-5 space-y-2.5 ${
          isModalView ? 'flex-1 overflow-y-auto' : 'max-h-[620px] overflow-y-auto'
        }`}
      >
        {loading && users.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-gray-400">
            Memuat data semua pengguna secara real-time...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-gray-400">
            Tidak ada user yang cocok dengan filter atau pencarian.
          </div>
        ) : (
          filteredUsers.map((u) => {
            const isTargetFounder = u.role === 'founder' || u.uid === '00000';
            const busy = busyUid === u.uid;
            return (
              <div
                key={u.uid}
                className={`p-3.5 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition-colors ${
                  u.isBanned
                    ? 'bg-rose-500/[0.06] border-rose-500/35'
                    : u.isOnline
                    ? 'bg-emerald-500/[0.04] border-emerald-500/25'
                    : 'bg-slate-50 dark:bg-[#171A23] border-slate-200 dark:border-white/[0.07]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <AvatarDecoration
                      src={u.photoUrl}
                      alt={u.name}
                      decorationId={u.activeBorder}
                      level={u.level}
                      isFounder={isTargetFounder}
                      size="sm"
                    />
                    {u.isOnline && !u.isBanned && (
                      <span
                        title="Online sekarang"
                        className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#171A23]"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                        {u.name}
                      </span>
                      <CountryFlagBadge countryCode={u.countryCode} size="xs" />
                      {(u.isPremium || isTargetFounder) && (
                        <VerifiedBadge
                          size="sm"
                          isFounder={isTargetFounder}
                          badgeLabel={u.activeBadge}
                        />
                      )}
                      {isTargetFounder && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-300 text-[9px] font-extrabold uppercase">
                          Founder
                        </span>
                      )}
                      {!isTargetFounder && u.isPremium && (
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-600 dark:text-sky-300 text-[9px] font-extrabold uppercase">
                          VIP · {formatVipRemaining(u.premiumExpiryDate, u.isPremium)}
                        </span>
                      )}
                      {u.isRecentlyLoggedIn && !u.isBanned && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 text-[9px] font-extrabold uppercase">
                          Baru Login
                        </span>
                      )}
                      {u.isBanned && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-extrabold uppercase">
                          Banned
                        </span>
                      )}
                    </div>

                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-gray-400">
                      <span className="font-mono tabular-nums">UID {u.uid}</span>
                      <span>·</span>
                      <span className="truncate">@{u.username}</span>
                      <span>·</span>
                      <span className="truncate">{u.email}</span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-slate-500 dark:text-gray-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-sky-400" />
                        Aktif:{' '}
                        <strong className="text-slate-700 dark:text-gray-200">
                          {u.isOnline ? 'Online sekarang' : formatRelativeTime(u.lastActiveAt)}
                        </strong>
                      </span>
                      {!isTargetFounder && (
                        <span className="font-mono tabular-nums">Lv. {u.level}</span>
                      )}
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-rose-600 dark:text-rose-400 font-bold">
                        <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
                        {(u.charisma ?? 0).toLocaleString('id-ID')} Like
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-600 dark:text-amber-300 font-bold">
                        <Coins className="w-3 h-3" />
                        {(u.coins ?? 0).toLocaleString('id-ID')} Koin
                      </span>
                      {u.watchStreak > 0 && (
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums text-orange-500 font-bold">
                          <Flame className="w-3 h-3" />
                          {u.watchStreak}d Streak
                        </span>
                      )}
                      {u.statusEmoji && (
                        <span className="text-xs" title="Emoji Status">
                          {u.statusEmoji}
                        </span>
                      )}
                      <span className="font-mono tabular-nums">
                        Diperoleh: {(u.totalCoinsEarned ?? 0).toLocaleString('id-ID')} · Terpakai:{' '}
                        {(u.totalCoinsSpent ?? 0).toLocaleString('id-ID')}
                      </span>
                    </div>

                    {u.isBanned && u.banReason && (
                      <p className="mt-1 text-[10px] font-semibold text-rose-500 dark:text-rose-300">
                        Alasan Ban: {u.banReason}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                  <Link
                    to={`/u/${u.uid}`}
                    onClick={onCloseConsole}
                    className="min-h-[36px] px-2.5 rounded-xl bg-slate-200/80 hover:bg-slate-300 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] text-slate-700 dark:text-gray-200 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap"
                    title="Buka profil publik pengguna ini"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Profil</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => onOpenControlModal(u)}
                    className="min-h-[36px] px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-700 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Atur Akun &amp; Like</span>
                  </button>

                  {isTargetFounder ? (
                    <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-300 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Terlindungi</span>
                    </span>
                  ) : u.isBanned ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onToggleBanUser(u)}
                      className="min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{busy ? '...' : 'Unban'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onToggleBanUser(u)}
                      className="min-h-[36px] px-3 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>{busy ? '...' : 'Ban'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
