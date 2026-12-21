import { useEffect, useMemo, useState } from 'react';
import { Bell, BellRing, CalendarDays, Search } from 'lucide-react';
import { Layout } from '../components/Layout';
import { MediaCard } from '../components/MediaCard';
import { useAuth } from '../context/AuthContext';
import {
  getReleaseReminders,
  RELEASE_REMINDERS_CHANGED_EVENT,
  toggleReleaseReminder,
} from '../utils/releaseReminders';
import type { MediaCardItem } from '../types';

interface DaySchedule {
  day: string;
  items: MediaCardItem[];
}

const INDONESIAN_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function SchedulePage() {
  const { getLocalBookmarks, toggleBookmark } = useAuth();
  const todayLabel = INDONESIAN_DAYS[new Date().getDay()] || 'Senin';

  const [schedule, setSchedule] = useState<DaySchedule[]>([]);
  const [selectedDay, setSelectedDay] = useState<string>(todayLabel);
  const [typeFilter, setTypeFilter] = useState<'all' | 'donghua' | 'anime'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [reminderKeys, setReminderKeys] = useState<Set<string>>(
    () => new Set(getReleaseReminders().map((r) => `${r.type}:${r.id}`))
  );

  useEffect(() => {
    const syncReminders = () => {
      setReminderKeys(new Set(getReleaseReminders().map((r) => `${r.type}:${r.id}`)));
    };
    window.addEventListener(RELEASE_REMINDERS_CHANGED_EVENT, syncReminders);
    return () => window.removeEventListener(RELEASE_REMINDERS_CHANGED_EVENT, syncReminders);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/stream/schedule')
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        if (json.ok && Array.isArray(json.schedule)) {
          setSchedule(json.schedule);
          const hasToday = json.schedule.some((d: DaySchedule) => d.day === selectedDay);
          if (!hasToday && json.schedule.length > 0) {
            setSelectedDay(json.schedule[0].day);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentDay = schedule.find((d) => d.day === selectedDay);
  const items = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (currentDay?.items || []).filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (q && !item.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [currentDay, typeFilter, searchQuery]);

  const handleToggleItemReminder = (item: MediaCardItem) => {
    const enabled = toggleReleaseReminder({
      id: item.id,
      type: item.type,
      title: item.title,
      poster: item.poster,
      day: selectedDay,
    });
    if (enabled) {
      const bookmarks = getLocalBookmarks();
      if (!bookmarks.some((b) => b.id === item.id && b.type === item.type)) {
        toggleBookmark({
          id: item.id,
          type: item.type,
          title: item.title,
          poster: item.poster,
          rating: item.rating,
          status: item.status || 'Ongoing',
        });
      }
    }
  };

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8 pt-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#E84A18]/15 text-[#E84A18] flex items-center justify-center shrink-0">
              <CalendarDays className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Jadwal Rilis Mingguan
              </h1>
              <p className="text-xs text-slate-500 dark:text-[#9CA3AF]">
                Aktifkan lonceng untuk pengingat notifikasi saat episode baru rilis
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-none">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari di jadwal..."
                className="h-9 w-full sm:w-44 pl-8 pr-3 rounded-xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#E84A18]"
              />
            </div>

            <div className="flex items-center gap-1 bg-white dark:bg-[#14161D] p-1 rounded-xl border border-slate-200 dark:border-white/5 shadow-sm dark:shadow-none">
              {(['all', 'donghua', 'anime'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                    typeFilter === t
                      ? 'bg-[#E84A18] text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:text-white'
                  }`}
                >
                  {t === 'all' ? 'Semua' : t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Day Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-5">
          {schedule.map((entry) => {
            const active = entry.day === selectedDay;
            const isToday = entry.day === todayLabel;
            const filteredCount = entry.items.filter((x) =>
              typeFilter === 'all' ? true : x.type === typeFilter
            ).length;
            return (
              <button
                key={entry.day}
                type="button"
                onClick={() => setSelectedDay(entry.day)}
                className={`min-h-[42px] px-4 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#E84A18] text-white shadow-md shadow-[#E84A18]/25'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 dark:bg-[#15171F] dark:text-gray-300 dark:hover:bg-[#1E212B] dark:border-white/5'
                }`}
              >
                <span>{entry.day}</span>
                {isToday && (
                  <span
                    className={`text-[9px] uppercase tracking-wide font-extrabold ${
                      active ? 'text-white/90' : 'text-[#E84A18]'
                    }`}
                  >
                    Hari ini
                  </span>
                )}
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono-tabular ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-gray-400'
                  }`}
                >
                  {filteredCount}
                </span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 sm:gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[3/4] rounded-xl bg-slate-200 dark:bg-[#16181F] animate-pulse"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/5 p-8 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-gray-400">
              Tidak ada jadwal rilis untuk filter ini di hari {selectedDay}.
            </p>
            {(typeFilter !== 'all' || searchQuery.trim()) && (
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('all');
                  setSearchQuery('');
                }}
                className="px-4 py-2 rounded-xl bg-[#E84A18] text-white text-xs font-bold"
              >
                Reset Filter ({selectedDay})
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 sm:gap-4">
            {items.map((item, idx) => {
              const hasReminder = reminderKeys.has(`${item.type}:${item.id}`);
              return (
                <div key={`${item.type}-${item.id}-${idx}`} className="relative group">
                  <MediaCard
                    item={{
                      ...item,
                      episodeLabel:
                        item.episodeLabel || (item.type === 'donghua' ? 'Donghua' : 'Anime'),
                      status: 'Ongoing',
                    }}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleToggleItemReminder(item);
                    }}
                    aria-label={
                      hasReminder
                        ? `Matikan pengingat ${item.title}`
                        : `Ingatkan rilis ${item.title}`
                    }
                    title={hasReminder ? 'Pengingat aktif' : 'Ingatkan saat rilis'}
                    className={`absolute top-1.5 right-1.5 z-20 w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
                      hasReminder
                        ? 'bg-[#E84A18] border-[#E84A18] text-white shadow-md'
                        : 'bg-black/80 hover:bg-black/95 border-white/15 text-gray-100'
                    }`}
                  >
                    {hasReminder ? (
                      <BellRing className="w-4 h-4" />
                    ) : (
                      <Bell className="w-4 h-4" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
