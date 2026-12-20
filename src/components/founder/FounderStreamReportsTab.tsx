import { useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, RefreshCw, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface StreamReportItem {
  id: string;
  episodeId: string;
  mediaType: string;
  title: string;
  serverName: string;
  reason: string;
  note: string;
  reportedAt: string;
}

interface FounderStreamReportsTabProps {
  reports: StreamReportItem[];
  loading: boolean;
  onRefresh: () => void;
  onResolve: (id: string) => void;
  formatRelativeTime: (iso: string) => string;
}

export function FounderStreamReportsTab({
  reports,
  loading,
  onRefresh,
  onResolve,
  formatRelativeTime,
}: FounderStreamReportsTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [reasonFilter, setReasonFilter] = useState<string>('all');

  const reasonOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of reports) {
      if (r.reason?.trim()) set.add(r.reason.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [reports]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((rpt) => {
      if (reasonFilter !== 'all' && rpt.reason.trim() !== reasonFilter) return false;
      if (!q) return true;
      return `${rpt.title} ${rpt.episodeId} ${rpt.serverName} ${rpt.reason} ${rpt.note}`
        .toLowerCase()
        .includes(q);
    });
  }, [reports, searchQuery, reasonFilter]);

  return (
    <div className="p-3.5 sm:px-5 sm:py-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600 dark:text-gray-400">
          Antrean laporan video / subtitle rusak dari penonton (tersimpan permanen).
        </p>
        <button
          type="button"
          onClick={onRefresh}
          className="min-h-[34px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#171A23] dark:hover:bg-[#1F2430] text-xs font-bold text-slate-700 dark:text-gray-200 inline-flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {/* Search & Reason Filter */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul, episode, server, atau catatan..."
            className="w-full h-9 pl-8 pr-3 rounded-xl bg-slate-50 dark:bg-[#0C0E14] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#E84A18]"
          />
        </div>
        {reasonOptions.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setReasonFilter('all')}
              className={`h-9 px-2.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 border transition-colors ${
                reasonFilter === 'all'
                  ? 'bg-[#E84A18] text-white border-[#E84A18]'
                  : 'bg-white dark:bg-[#171A23] text-slate-600 dark:text-gray-300 border-slate-200 dark:border-white/10'
              }`}
            >
              Semua ({reports.length})
            </button>
            {reasonOptions.map((reason) => (
              <button
                key={reason}
                type="button"
                onClick={() => setReasonFilter(reason)}
                className={`h-9 px-2.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 border transition-colors ${
                  reasonFilter === reason
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-white dark:bg-[#171A23] text-slate-600 dark:text-gray-300 border-slate-200 dark:border-white/10'
                }`}
              >
                {reason}
              </button>
            ))}
          </div>
        )}
      </div>

      {filteredReports.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-white/[0.07] bg-slate-50 dark:bg-[#0C0E14] p-6 text-center text-xs text-slate-500 dark:text-gray-400">
          {reports.length === 0
            ? 'Tidak ada laporan stream rusak saat ini.'
            : 'Tidak ada laporan yang cocok dengan pencarian/filter.'}
        </div>
      ) : (
        <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
          {filteredReports.map((rpt) => (
            <div
              key={rpt.id}
              className="rounded-xl border border-slate-200 dark:border-white/[0.07] bg-white dark:bg-[#171A23] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {rpt.title}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[10px] font-bold">
                    {rpt.serverName}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {formatRelativeTime(rpt.reportedAt)}
                  </span>
                </div>
                <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                  {rpt.reason}
                </p>
                {rpt.note && (
                  <p className="text-[11px] text-slate-600 dark:text-gray-400">
                    {rpt.note}
                  </p>
                )}
                <p className="text-[10px] font-mono text-slate-400 truncate">
                  {rpt.mediaType} · {rpt.episodeId}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to={`/watch/${rpt.mediaType}/${rpt.episodeId}`}
                  className="min-h-[34px] px-3 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-[11px] font-bold text-slate-800 dark:text-white inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Cek</span>
                </Link>
                <button
                  type="button"
                  onClick={() => onResolve(rpt.id)}
                  className="min-h-[34px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Selesai</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
