import { useMemo, useState } from 'react';
import { Loader2, RefreshCw, Search, X } from 'lucide-react';
import {
  ANIME_GIF_CATEGORIES,
  ANIME_GIF_STICKERS,
  GIFUKAI_ACTION_TO_CATEGORY,
  encodeGifStickerValue,
  type AnimeGifCategoryId,
  type AnimeGifStickerItem,
} from '../data/animeGifStickers';

interface AnimeGifStickerPickerProps {
  onSelectGif: (stickerValue: string) => void;
  disabled?: boolean;
  compact?: boolean;
  theme?: 'dark' | 'auto';
}

export function AnimeGifStickerPicker({
  onSelectGif,
  disabled = false,
  compact = false,
  theme = 'dark',
}: AnimeGifStickerPickerProps) {
  const [category, setCategory] = useState<AnimeGifCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [liveGifs, setLiveGifs] = useState<AnimeGifStickerItem[]>([]);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [refreshing, setRefreshing] = useState(false);
  const [visibleCount, setVisibleCount] = useState(24);

  const isDarkSurface = theme === 'dark';

  const handleRefreshLiveGifs = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const res = await fetch(
        `/api/stickers/gifukai/random?category=${encodeURIComponent(category)}&count=9`
      );
      const json = await res.json().catch(() => null);
      const items = Array.isArray(json?.items) ? json.items : [];
      if (items.length > 0) {
        const mapped: AnimeGifStickerItem[] = items
          .filter((it: any) => typeof it?.url === 'string' && it.url.startsWith('https://'))
          .map((it: any, idx: number) => {
            const action = String(it.action || it.category || 'happy').toLowerCase();
            const mappedCat =
              GIFUKAI_ACTION_TO_CATEGORY[action] ||
              (category !== 'all' ? category : 'happy');
            return {
              id: `live-${Date.now()}-${idx}-${action}`,
              anime: String(it.anime || 'Anime Reaction'),
              characters: [],
              sentiments: [action],
              category: mappedCat,
              url: String(it.url),
              source: 'gifukai',
            };
          });
        setLiveGifs((prev) => {
          const seen = new Set(mapped.map((m) => m.url));
          return [...mapped, ...prev.filter((p) => !seen.has(p.url))].slice(0, 36);
        });
      }
    } catch {
      // Keep existing catalog GIFs on transient failure
    } finally {
      setRefreshing(false);
    }
  };

  const filteredGifs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const combined = [...liveGifs, ...ANIME_GIF_STICKERS];
    const deduped: AnimeGifStickerItem[] = [];
    const seenUrls = new Set<string>();

    for (const item of combined) {
      if (!item.url || failedUrls[item.url] || seenUrls.has(item.url)) continue;
      if (category !== 'all' && item.category !== category) continue;
      if (q) {
        const hay = [item.anime, ...item.characters, ...item.sentiments]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) continue;
      }
      seenUrls.add(item.url);
      deduped.push(item);
    }

    return deduped;
  }, [category, failedUrls, liveGifs, searchQuery]);

  const visibleGifs = filteredGifs.slice(0, visibleCount);

  return (
    <div className="space-y-2.5">
      {/* Search + Refresh Row */}
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1 min-w-0">
          <Search
            className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${
              isDarkSurface ? 'text-[#8e95a2]' : 'text-slate-400'
            }`}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setVisibleCount(24);
            }}
            placeholder="Cari anime, karakter, reaksi..."
            className={`w-full h-8 pl-8 pr-7 rounded-lg text-xs focus:outline-none border ${
              isDarkSurface
                ? 'bg-[#1e1f22] border-white/10 text-white placeholder-[#8e95a2] focus:border-[#5865f2]'
                : 'bg-slate-100 dark:bg-[#1e1f22] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:border-[#E84A18]'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian GIF"
              className={`absolute right-2 top-1/2 -translate-y-1/2 ${
                isDarkSurface ? 'text-[#8e95a2] hover:text-white' : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => void handleRefreshLiveGifs()}
          title="Muat GIF anime acak baru"
          className={`h-8 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50 ${
            isDarkSurface
              ? 'bg-[#1e1f22] border-white/10 text-white hover:bg-[#383a42]'
              : 'bg-slate-100 dark:bg-[#1e1f22] border-slate-200 dark:border-white/10 text-slate-800 dark:text-white hover:bg-slate-200 dark:hover:bg-[#2b2d31]'
          }`}
        >
          {refreshing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          <span>Refresh GIF</span>
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 no-scrollbar">
        {ANIME_GIF_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.id);
                setVisibleCount(24);
              }}
              className={`h-7 px-2.5 rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? isDarkSurface
                    ? 'bg-[#5865f2] text-white'
                    : 'bg-[#E84A18] text-white'
                  : isDarkSurface
                  ? 'bg-[#1e1f22] text-[#b6bac3] hover:text-white hover:bg-[#383a42]'
                  : 'bg-slate-100 dark:bg-[#1e1f22] text-slate-600 dark:text-[#b6bac3] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Clean Dense Looping GIF Grid (No long text captions underneath) */}
      {visibleGifs.length === 0 ? (
        <div
          className={`py-6 text-center text-xs rounded-xl border ${
            isDarkSurface
              ? 'bg-[#1e1f22] border-white/5 text-[#8e95a2]'
              : 'bg-slate-50 dark:bg-[#1e1f22] border-slate-200 dark:border-white/5 text-slate-500'
          }`}
        >
          GIF tidak ditemukan. Coba kata kunci lain atau klik Refresh GIF.
        </div>
      ) : (
        <div
          className={`grid grid-cols-3 gap-1.5 overflow-y-auto pr-0.5 ${
            compact ? 'max-h-52' : 'max-h-64'
          }`}
        >
          {visibleGifs.map((gif) => (
            <button
              key={gif.id}
              type="button"
              disabled={disabled}
              title={`${gif.anime} · ${gif.sentiments[0] || gif.category}`}
              onClick={() => onSelectGif(encodeGifStickerValue(gif.url))}
              className={`group relative aspect-square rounded-lg overflow-hidden border transition-transform hover:scale-[1.03] active:scale-[0.98] cursor-pointer disabled:opacity-50 ${
                isDarkSurface
                  ? 'bg-[#1e1f22] border-white/10 hover:border-[#5865f2]'
                  : 'bg-slate-100 dark:bg-[#1e1f22] border-slate-200 dark:border-white/10 hover:border-[#E84A18]'
              }`}
            >
              <img
                src={gif.url}
                alt={`${gif.anime} GIF`}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedUrls((prev) => ({
                    ...prev,
                    [gif.url]: true,
                  }))
                }
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {filteredGifs.length > visibleCount && (
        <button
          type="button"
          onClick={() => setVisibleCount((c) => c + 24)}
          className={`w-full h-7 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
            isDarkSurface
              ? 'bg-[#1e1f22] text-[#b6bac3] hover:text-white hover:bg-[#383a42]'
              : 'bg-slate-100 dark:bg-[#1e1f22] text-slate-600 dark:text-[#b6bac3] hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Muat lebih banyak ({filteredGifs.length - visibleCount} lagi)
        </button>
      )}
    </div>
  );
}
