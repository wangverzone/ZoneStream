import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Clock,
  Filter,
  Flame,
  Globe,
  Grid2X2,
  Grid3X3,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { MediaCard } from '../components/MediaCard';
import {
  MediaCardSkeleton,
  MediaGridSkeleton,
  SkeletonBlock,
} from '../components/SkeletonLoaders';
import {
  clearRecentSearches,
  getRecentSearches,
  removeRecentSearch,
  saveRecentSearch,
  seedCatalogIndex,
} from '../utils/catalogSearch';
import type { MediaCardItem } from '../types';

const POPULAR_SEARCH_TAGS = [
  'Renegade Immortal',
  'Tales of Herding Gods',
  'Jade Dynasty',
  'Battle Through the Heavens',
  'Soul Land',
  'One Piece',
  'Solo Leveling',
];

import {
  GENRE_MAP,
  GENRE_OPTIONS,
  REGION_OPTIONS,
  TYPE_TABS,
  parseGenreParam,
  type GenreOption,
  type SortMode,
} from '../data/catalogOptions';
export type { GenreOption };

const SEASON_OPTIONS = [
  { id: 'all', label: 'Semua Musim' },
  { id: 'WINTER', label: 'Winter (Dingin)' },
  { id: 'SPRING', label: 'Spring (Semi)' },
  { id: 'SUMMER', label: 'Summer (Panas)' },
  { id: 'FALL', label: 'Fall (Gugur)' },
] as const;

function matchesSeason(releaseDate: string | undefined, season: string): boolean {
  if (season === 'all') return true;
  const text = String(releaseDate || '').toLowerCase();
  if (!text) return false;
  if (text.includes(season.toLowerCase())) return true;
  const seasonKeywords: Record<string, RegExp> = {
    WINTER: /\b(jan|january|januari|feb|february|februari|mar|march|maret|winter|dingin)\b/i,
    SPRING: /\b(apr|april|may|mei|jun|june|juni|spring|semi)\b/i,
    SUMMER: /\b(jul|july|juli|aug|august|agustus|sep|september|summer|panas)\b/i,
    FALL: /\b(oct|october|oktober|nov|november|dec|december|desember|fall|autumn|gugur)\b/i,
  };
  const rx = seasonKeywords[season];
  return rx ? rx.test(text) : false;
}

export function CatalogPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const initialType = searchParams.get('type') || 'all';
  const initialRegion = searchParams.get('region') || '';
  const initialGenres = parseGenreParam(searchParams.get('genre'));
  const initialSort = (searchParams.get('sort') as SortMode) || 'popular';

  const [query, setQuery] = useState(initialQ);
  const [type, setType] = useState(initialType);
  const [region, setRegion] = useState(initialRegion);
  const [selectedGenres, setSelectedGenres] = useState<string[]>(initialGenres);
  const [sortBy, setSortBy] = useState<SortMode>(
    initialSort === 'rating' || initialSort === 'title' ? initialSort : 'popular'
  );
  const initialStatus = searchParams.get('status');
  const initialYear = searchParams.get('year') || 'all';
  const initialSeason = (searchParams.get('season') || 'all').toUpperCase();
  const initialStudio = searchParams.get('studio') || '';

  const [showGenreGrid, setShowGenreGrid] = useState(false);
  const [genreSearch, setGenreSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ongoing' | 'completed'>(
    initialStatus === 'ongoing' || initialStatus === 'completed' ? initialStatus : 'all'
  );
  const [yearFilter, setYearFilter] = useState<string>(initialYear);
  const [seasonFilter, setSeasonFilter] = useState<string>(
    ['WINTER', 'SPRING', 'SUMMER', 'FALL'].includes(initialSeason) ? initialSeason : 'all'
  );
  const [studioFilter, setStudioFilter] = useState<string>(initialStudio);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => getRecentSearches());
  const [mobileDensity, setMobileDensity] = useState<'2' | '3'>(() => {
    try {
      const saved = localStorage.getItem('zonastream_catalog_density');
      if (saved === '2' || saved === '3') return saved;
    } catch {
      // ignore
    }
    return '2';
  });

  const toggleMobileDensity = () => {
    setMobileDensity((prev) => {
      const next = prev === '2' ? '3' : '2';
      try {
        localStorage.setItem('zonastream_catalog_density', next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const [items, setItems] = useState<MediaCardItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const genreParamKey = selectedGenres.join(',');

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    const typeParam = searchParams.get('type') || 'all';
    const regionParam = searchParams.get('region') || '';
    const genreList = parseGenreParam(searchParams.get('genre'));
    const sortParam = searchParams.get('sort') as SortMode;
    const statusParam = searchParams.get('status');
    const yearParam = searchParams.get('year') || 'all';
    const seasonParam = (searchParams.get('season') || 'all').toUpperCase();
    const studioParam = searchParams.get('studio') || '';
    setQuery(qParam);
    setType(typeParam);
    setRegion(regionParam);
    setSelectedGenres(genreList);
    setStatusFilter(
      statusParam === 'ongoing' || statusParam === 'completed' ? statusParam : 'all'
    );
    setYearFilter(yearParam);
    setSeasonFilter(
      ['WINTER', 'SPRING', 'SUMMER', 'FALL'].includes(seasonParam) ? seasonParam : 'all'
    );
    setStudioFilter(studioParam);
    if (sortParam === 'rating' || sortParam === 'title' || sortParam === 'popular') {
      setSortBy(sortParam);
    }
  }, [searchParams]);

  const syncUrlParams = (nextState: {
    q?: string;
    type?: string;
    region?: string;
    genres?: string[];
    sort?: SortMode;
    status?: 'all' | 'ongoing' | 'completed';
    year?: string;
    season?: string;
    studio?: string;
  }) => {
    const next = new URLSearchParams(searchParams);
    const nextQ = nextState.q !== undefined ? nextState.q : query;
    const nextType = nextState.type !== undefined ? nextState.type : type;
    const nextRegion = nextState.region !== undefined ? nextState.region : region;
    const nextGenres = nextState.genres !== undefined ? nextState.genres : selectedGenres;
    const nextSort = nextState.sort !== undefined ? nextState.sort : sortBy;
    const nextStatus = nextState.status !== undefined ? nextState.status : statusFilter;
    const nextYear = nextState.year !== undefined ? nextState.year : yearFilter;
    const nextSeason = nextState.season !== undefined ? nextState.season : seasonFilter;
    const nextStudio = nextState.studio !== undefined ? nextState.studio : studioFilter;

    if (nextQ.trim()) next.set('q', nextQ.trim());
    else next.delete('q');

    if (nextType && nextType !== 'all') next.set('type', nextType);
    else next.delete('type');

    if (nextRegion && nextType === 'movie') next.set('region', nextRegion);
    else next.delete('region');

    if (nextGenres.length > 0) next.set('genre', nextGenres.join(','));
    else next.delete('genre');

    if (nextSort && nextSort !== 'popular') next.set('sort', nextSort);
    else next.delete('sort');

    if (nextStatus && nextStatus !== 'all') next.set('status', nextStatus);
    else next.delete('status');

    if (nextYear && nextYear !== 'all') next.set('year', nextYear);
    else next.delete('year');

    if (nextSeason && nextSeason !== 'all') next.set('season', nextSeason);
    else next.delete('season');

    if (nextStudio.trim()) next.set('studio', nextStudio.trim());
    else next.delete('studio');

    setSearchParams(next, { replace: true });
  };

  // Live debounced search so typing any Anime/Donghua title updates results automatically
  useEffect(() => {
    const currentUrlQ = searchParams.get('q') || '';
    if (query.trim() === currentUrlQ.trim()) return;
    const timer = setTimeout(() => {
      syncUrlParams({ q: query });
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setPage(1);
    const params = new URLSearchParams();
    const activeQ = searchParams.get('q') || '';
    if (activeQ.trim()) params.set('q', activeQ.trim());
    if (type !== 'all') params.set('type', type);
    if (region && type === 'movie') params.set('region', region);
    if (genreParamKey) params.set('genre', genreParamKey);
    params.set('page', '1');

    fetch(`/api/stream/catalog?${params.toString()}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const loaded = json.items || [];
        setItems(loaded);
        setHasMore(Boolean(json.hasMore));
        if (loaded.length > 0) seedCatalogIndex(loaded);
      })
      .catch(() => {
        if (active) {
          setItems([]);
          setHasMore(false);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [type, region, genreParamKey, searchParams]);

  const handleLoadMore = async () => {
    if (loadingMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams();
      const activeQ = searchParams.get('q') || '';
      if (activeQ.trim()) params.set('q', activeQ.trim());
      if (type !== 'all') params.set('type', type);
      if (region && type === 'movie') params.set('region', region);
      if (genreParamKey) params.set('genre', genreParamKey);
      params.set('page', String(nextPage));

      const res = await fetch(`/api/stream/catalog?${params.toString()}`);
      const json = await res.json();
      const nextItems: MediaCardItem[] = json.items || [];
      if (nextItems.length > 0) seedCatalogIndex(nextItems);
      setItems((prev) => {
        const seen = new Set(prev.map((x) => `${x.type}:${x.id}`));
        const merged = [...prev];
        for (const item of nextItems) {
          const k = `${item.type}:${item.id}`;
          if (!seen.has(k)) {
            seen.add(k);
            merged.push(item);
          }
        }
        return merged;
      });
      setPage(nextPage);
      setHasMore(Boolean(json.hasMore) && nextItems.length > 0);
    } catch {
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setRecentSearches(saveRecentSearch(query.trim()));
    }
    syncUrlParams({ q: query });
  };

  const handleQuickTagSearch = (term: string) => {
    setQuery(term);
    setRecentSearches(saveRecentSearch(term));
    syncUrlParams({ q: term });
  };

  const handleToggleGenre = (genreId: string) => {
    const exists = selectedGenres.includes(genreId);
    const nextGenres = exists
      ? selectedGenres.filter((g) => g !== genreId)
      : [...selectedGenres, genreId];
    setSelectedGenres(nextGenres);
    syncUrlParams({ genres: nextGenres });
  };

  const handleSelectSingleGenre = (genreId: string) => {
    const nextGenres =
      selectedGenres.length === 1 && selectedGenres[0] === genreId ? [] : [genreId];
    setSelectedGenres(nextGenres);
    syncUrlParams({ genres: nextGenres });
  };

  const handleClearFilters = () => {
    setQuery('');
    setType('all');
    setRegion('');
    setSelectedGenres([]);
    setSortBy('popular');
    setStatusFilter('all');
    setYearFilter('all');
    setSeasonFilter('all');
    setStudioFilter('');
    setSearchParams({}, { replace: true });
  };

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const item of items) {
      const m = String(item.releaseDate || '').match(/\b(19|20)\d{2}\b/);
      if (m) years.add(m[0]);
    }
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [items]);

  const filteredGenreOptions = useMemo(() => {
    const clean = genreSearch.trim().toLowerCase();
    if (!clean) return GENRE_OPTIONS;
    return GENRE_OPTIONS.filter(
      (g) =>
        g.label.toLowerCase().includes(clean) ||
        g.subLabel.toLowerCase().includes(clean) ||
        g.keywords.some((k) => k.includes(clean))
    );
  }, [genreSearch]);

  const displayedItems = useMemo(() => {
    const studioQuery = studioFilter.trim().toLowerCase();
    const copy = items.filter((item) => {
      if (statusFilter !== 'all') {
        const st = String(item.status || '').toLowerCase();
        if (statusFilter === 'ongoing' && !/(ongoing|airing|berjalan|eps|ep\b)/i.test(st)) {
          return false;
        }
        if (statusFilter === 'completed' && !/(complete|tamat|selesai|full|movie|film)/i.test(st)) {
          return false;
        }
      }
      if (yearFilter !== 'all') {
        if (!String(item.releaseDate || '').includes(yearFilter)) return false;
      }
      if (seasonFilter !== 'all') {
        if (!matchesSeason(item.releaseDate, seasonFilter)) return false;
      }
      if (studioQuery) {
        const hay = `${item.title} ${item.releaseDate || ''} ${item.status || ''} ${(item.genres || []).join(' ')}`.toLowerCase();
        if (!hay.includes(studioQuery)) return false;
      }
      return true;
    });
    if (sortBy === 'rating') {
      copy.sort((a, b) => (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0));
    } else if (sortBy === 'title') {
      copy.sort((a, b) => a.title.localeCompare(b.title));
    }
    return copy;
  }, [items, sortBy, statusFilter, yearFilter, seasonFilter, studioFilter]);

  const hasActiveFilters = Boolean(
    query.trim() ||
      type !== 'all' ||
      region ||
      selectedGenres.length > 0 ||
      sortBy !== 'popular' ||
      statusFilter !== 'all' ||
      yearFilter !== 'all' ||
      seasonFilter !== 'all' ||
      studioFilter.trim()
  );

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8 pt-5 pb-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-3">
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
              Katalog Anime, Donghua &amp; Film
            </h1>
            {loading ? (
              <SkeletonBlock className="h-5 w-20 rounded-full" />
            ) : displayedItems.length > 0 ? (
              <span className="px-2.5 py-0.5 rounded-full bg-[#E84A18]/15 text-[#E84A18] text-xs font-extrabold font-mono-tabular">
                {displayedItems.length} Judul
              </span>
            ) : null}
          </div>
          <Link
            to="/community"
            className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#15171F] hover:border-[#E84A18] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-gray-200 inline-flex items-center gap-1.5 transition-colors"
          >
            <Users className="w-3.5 h-3.5 text-[#E84A18]" />
            <span>Cari User &amp; Teman</span>
          </Link>
        </div>

        {/* Search Input */}
        <form onSubmit={handleSearch} className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 dark:text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari anime, donghua, atau film..."
              className="w-full h-11 pl-10 pr-9 rounded-xl bg-white dark:bg-[#15171F] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:outline-none focus:border-[#E84A18]"
            />
            {query.trim() && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  syncUrlParams({ q: '' });
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-rose-500 rounded-lg"
                aria-label="Bersihkan pencarian"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-4 sm:px-5 h-11 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white text-xs font-bold transition-colors shrink-0"
          >
            Cari
          </button>
          <button
            type="button"
            disabled={displayedItems.length === 0}
            onClick={() => {
              if (displayedItems.length === 0) return;
              const pick = displayedItems[Math.floor(Math.random() * displayedItems.length)];
              if (pick) {
                navigate(`/detail/${pick.type}/${encodeURIComponent(pick.id)}`, {
                  state: { backTo: '/catalog', poster: pick.poster, seriesTitle: pick.title },
                });
              }
            }}
            title="Pilih judul acak dari daftar ini"
            className="px-3.5 h-11 rounded-xl bg-white dark:bg-[#15171F] hover:border-[#E84A18] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-gray-200 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-45 shrink-0 transition-colors"
          >
            <Shuffle className="w-4 h-4 text-[#E84A18]" />
            <span className="hidden sm:inline">Pilih Acak</span>
          </button>
        </form>

        {/* Recent Searches & Popular Tags */}
        <div className="space-y-2 mb-4">
          {recentSearches.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 dark:text-gray-400 shrink-0 mr-1">
                <Clock className="w-3 h-3" />
                <span>Terakhir:</span>
              </span>
              {recentSearches.slice(0, 6).map((term) => (
                <span
                  key={term}
                  className="inline-flex items-center rounded-lg bg-white dark:bg-[#15171F] border border-slate-200 dark:border-white/10 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => handleQuickTagSearch(term)}
                    className="pl-2.5 pr-1.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-gray-200 hover:text-[#E84A18] whitespace-nowrap"
                  >
                    {term}
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus riwayat ${term}`}
                    onClick={() => setRecentSearches(removeRecentSearch(term))}
                    className="pr-2 pl-0.5 py-1 text-slate-400 hover:text-rose-500"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={() => setRecentSearches(clearRecentSearches())}
                className="px-2 py-1 text-[10px] font-bold text-rose-500 hover:text-rose-400 whitespace-nowrap shrink-0"
              >
                Hapus semua
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 dark:text-gray-400 shrink-0 mr-1">
              <Flame className="w-3 h-3 text-[#E84A18]" />
              <span>Populer:</span>
            </span>
            {POPULAR_SEARCH_TAGS.map((tag) => {
              const active = query.trim().toLowerCase() === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleQuickTagSearch(tag)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                    active
                      ? 'bg-[#E84A18]/15 text-[#E84A18] border-[#E84A18]/50'
                      : 'bg-white dark:bg-[#13151B] text-slate-600 dark:text-gray-300 border-slate-200 dark:border-white/5 hover:border-[#E84A18]/40 hover:text-[#E84A18]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Type Filter Row + Sort, Genre Grid & Mobile Density Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 touch-pan-x">
            {TYPE_TABS.map((t) => {
              const active = type === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setType(t.id);
                    syncUrlParams({ type: t.id });
                  }}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#E84A18] text-white shadow-sm shadow-[#E84A18]/25'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 dark:bg-[#15171F] dark:text-gray-300 dark:hover:bg-[#1E212B] dark:border-white/5'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Sort Selector */}
            <div className="relative inline-flex items-center flex-1 sm:flex-initial">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#E84A18] absolute left-3 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => {
                  const nextSort = e.target.value as SortMode;
                  setSortBy(nextSort);
                  syncUrlParams({ sort: nextSort });
                }}
                aria-label="Urutkan Katalog"
                className="w-full sm:w-auto h-10 pl-8 pr-3 rounded-xl bg-white dark:bg-[#15171F] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-gray-200 focus:outline-none focus:border-[#E84A18]"
              >
                <option value="popular">Terpopuler</option>
                <option value="rating">Rating Tertinggi</option>
                <option value="title">Judul A–Z</option>
              </select>
            </div>

            {/* Expand All Genres Button */}
            <button
              type="button"
              onClick={() => setShowGenreGrid((prev) => !prev)}
              className={`h-10 px-3.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 border transition-colors flex-1 sm:flex-initial shrink-0 ${
                showGenreGrid || selectedGenres.length > 0
                  ? 'bg-[#E84A18]/15 text-[#E84A18] border-[#E84A18]/50'
                  : 'bg-white dark:bg-[#15171F] text-slate-700 dark:text-gray-200 border-slate-200 dark:border-white/10 hover:border-[#E84A18]/40'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span className="truncate">Genre</span>
              {selectedGenres.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#E84A18] text-white text-[10px] font-extrabold">
                  {selectedGenres.length}
                </span>
              )}
              {showGenreGrid ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {/* Mobile / Tablet Density Toggle (2 Kolom / 3 Kolom) */}
            <button
              type="button"
              onClick={toggleMobileDensity}
              aria-label={`Ganti tampilan ke mode ${mobileDensity === '2' ? '3 Kolom' : '2 Kolom'}`}
              title={`Tampilan Mobile: ${mobileDensity === '2' ? '2 Kolom (Spacious)' : '3 Kolom (Dense)'}`}
              className="h-10 px-3 rounded-xl bg-white dark:bg-[#15171F] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-gray-200 inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 hover:border-[#E84A18]/40"
            >
              {mobileDensity === '2' ? (
                <>
                  <Grid2X2 className="w-4 h-4 text-[#E84A18]" />
                  <span className="text-[11px] font-bold">2 Kolom</span>
                </>
              ) : (
                <>
                  <Grid3X3 className="w-4 h-4 text-[#E84A18]" />
                  <span className="text-[11px] font-bold">3 Kolom</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Movie Region Filter Bar (Shown when Film tab is active) */}
        {type === 'movie' && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2.5 mb-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-gray-400 shrink-0 mr-1">
              <Globe className="w-3.5 h-3.5 text-[#E84A18]" />
              <span>Kategori:</span>
            </span>
            {REGION_OPTIONS.map((r) => {
              const active = region === r.id;
              return (
                <button
                  key={r.id || 'all-regions'}
                  type="button"
                  onClick={() => {
                    setRegion(r.id);
                    syncUrlParams({ region: r.id });
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#2E90FA] text-white shadow-sm'
                      : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 dark:bg-[#13151B] dark:text-[#9CA3AF] dark:hover:text-white dark:border-white/5'
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Quick Horizontal Genre Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2.5 mb-3">
          <button
            type="button"
            onClick={() => {
              setSelectedGenres([]);
              syncUrlParams({ genres: [] });
            }}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
              selectedGenres.length === 0
                ? 'bg-[#E84A18] text-white shadow-sm'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 dark:bg-[#13151B] dark:text-[#9CA3AF] dark:hover:text-white dark:border-white/5'
            }`}
          >
            Semua Genre
          </button>

          {GENRE_OPTIONS.map((g) => {
            const active = selectedGenres.includes(g.id);
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => handleToggleGenre(g.id)}
                title={`${g.label} (${g.subLabel})`}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#E84A18]/15 text-[#E84A18] border border-[#E84A18]/60 font-bold shadow-sm'
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 dark:bg-[#13151B] dark:text-[#9CA3AF] dark:hover:text-white dark:border-white/5'
                }`}
              >
                <span>{g.label}</span>
                <span className="text-[10px] opacity-70 hidden sm:inline">· {g.subLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Secondary Status, Year, Musim & Studio Quick Filter Row */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 mb-3">
          <div className="flex items-center justify-between bg-white dark:bg-[#14161D] p-1 rounded-xl border border-slate-200 dark:border-white/10 shrink-0">
            {(
              [
                { id: 'all', label: 'Semua Status' },
                { id: 'ongoing', label: 'Ongoing' },
                { id: 'completed', label: 'Tamat' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setStatusFilter(opt.id);
                  syncUrlParams({ status: opt.id });
                }}
                className={`flex-1 sm:flex-initial min-h-[34px] px-3 rounded-lg text-[11px] font-bold transition-colors text-center ${
                  statusFilter === opt.id
                    ? 'bg-[#E84A18] text-white shadow-xs'
                    : 'text-slate-600 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-1 flex-wrap">
            <select
              value={yearFilter}
              onChange={(e) => {
                const nextYear = e.target.value;
                setYearFilter(nextYear);
                syncUrlParams({ year: nextYear });
              }}
              aria-label="Filter Tahun Rilis"
              className="flex-1 min-w-[110px] h-10 px-3 rounded-xl bg-white dark:bg-[#15171F] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-gray-200 focus:outline-none focus:border-[#E84A18]"
            >
              <option value="all">Semua Tahun</option>
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  Tahun {y}
                </option>
              ))}
            </select>

            <select
              value={seasonFilter}
              onChange={(e) => {
                const nextSeason = e.target.value;
                setSeasonFilter(nextSeason);
                syncUrlParams({ season: nextSeason });
              }}
              aria-label="Filter Musim Rilis"
              className="flex-1 min-w-[110px] h-10 px-3 rounded-xl bg-white dark:bg-[#15171F] border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-700 dark:text-gray-200 focus:outline-none focus:border-[#E84A18]"
            >
              {SEASON_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-52 shrink-0">
              <input
                type="text"
                value={studioFilter}
                onChange={(e) => {
                  const nextStudio = e.target.value;
                  setStudioFilter(nextStudio);
                  syncUrlParams({ studio: nextStudio });
                }}
                placeholder="Filter studio / kata kunci..."
                className="w-full h-10 px-3 pr-8 rounded-xl bg-white dark:bg-[#15171F] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#E84A18]"
              />
              {studioFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setStudioFilter('');
                    syncUrlParams({ studio: '' });
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500"
                  aria-label="Hapus filter studio"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="h-10 px-3.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors w-full sm:w-auto shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filter</span>
              </button>
            )}
          </div>
        </div>

        {/* Expandable Full Genre Filter Drawer / Grid */}
        {showGenreGrid && (
          <div className="mb-5 rounded-2xl bg-white dark:bg-[#141720] border border-slate-200 dark:border-white/10 p-4 shadow-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 pb-3 border-b border-slate-100 dark:border-white/5">
              <div>
                <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#E84A18]" />
                  <span>Pilih Genre Anime &amp; Donghua ({GENRE_OPTIONS.length} Genre)</span>
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-gray-400 mt-0.5">
                  Klik satu atau beberapa genre sekaligus untuk menyaring konten yang kamu sukai.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-52">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={genreSearch}
                    onChange={(e) => setGenreSearch(e.target.value)}
                    placeholder="Cari nama genre..."
                    className="w-full h-9 pl-8 pr-3 rounded-xl bg-slate-50 dark:bg-[#1B1F2B] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#E84A18]"
                  />
                </div>
                {selectedGenres.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGenres([]);
                      syncUrlParams({ genres: [] });
                    }}
                    className="h-9 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
              {filteredGenreOptions.map((g) => {
                const active = selectedGenres.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleToggleGenre(g.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-[#E84A18]/15 border-[#E84A18] text-slate-900 dark:text-white shadow-sm'
                        : 'bg-slate-50/80 hover:bg-slate-100 dark:bg-[#1A1D27] dark:hover:bg-[#222634] border-slate-200/80 dark:border-white/5 text-slate-700 dark:text-gray-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-extrabold truncate ${
                          active ? 'text-[#E84A18]' : ''
                        }`}
                      >
                        {g.label}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-gray-400 truncate">
                        {g.subLabel}
                      </p>
                    </div>
                    <span
                      className={`w-4 h-4 rounded-md flex items-center justify-center text-[10px] font-extrabold shrink-0 ${
                        active
                          ? 'bg-[#E84A18] text-white'
                          : 'bg-slate-200 dark:bg-white/10 text-transparent'
                      }`}
                    >
                      ✓
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Filter Summary Bar */}
        {hasActiveFilters && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-slate-100/90 dark:bg-[#141720] border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center flex-wrap gap-1.5 text-xs">
              <span className="font-bold text-slate-600 dark:text-gray-400 mr-1">
                Filter Aktif:
              </span>
              {type !== 'all' && (
                <span className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-white font-bold inline-flex items-center gap-1">
                  <span>Tipe: {TYPE_TABS.find((t) => t.id === type)?.label || type}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setType('all');
                      syncUrlParams({ type: 'all' });
                    }}
                    className="hover:text-[#E84A18]"
                    aria-label="Hapus filter tipe"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {selectedGenres.map((gid) => {
                const info = GENRE_MAP.get(gid);
                return (
                  <span
                    key={gid}
                    className="px-2.5 py-1 rounded-lg bg-[#E84A18]/15 border border-[#E84A18]/40 text-[#E84A18] font-bold inline-flex items-center gap-1"
                  >
                    <span>
                      {info ? `${info.label} (${info.subLabel})` : gid}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleGenre(gid)}
                      className="hover:text-rose-500"
                      aria-label={`Hapus genre ${gid}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                );
              })}
              {query.trim() && (
                <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-600 dark:text-sky-400 font-bold inline-flex items-center gap-1">
                  <span>Kata Kunci: &ldquo;{query.trim()}&rdquo;</span>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      syncUrlParams({ q: '' });
                    }}
                    className="hover:text-rose-500"
                    aria-label="Hapus pencarian"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleClearFilters}
              className="text-xs font-extrabold text-rose-500 hover:underline inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Semua</span>
            </button>
          </div>
        )}

        {/* Catalog Grid */}
        {loading ? (
          <MediaGridSkeleton
            count={18}
            label="Memuat katalog anime & donghua..."
            gridClassName={
              mobileDensity === '2'
                ? 'grid-cols-2 min-[500px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 sm:gap-4'
                : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-3.5'
            }
          />
        ) : displayedItems.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/5 p-8 text-center">
            <p className="text-sm font-bold text-slate-700 dark:text-gray-200 mb-1">
              Konten dengan filter tersebut belum ditemukan.
            </p>
            <p className="text-xs text-slate-500 dark:text-gray-400 mb-4">
              Coba pilih kombinasi genre lain atau reset filter pencarian.
            </p>
            <div className="flex items-center justify-center flex-wrap gap-2">
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 rounded-xl bg-[#E84A18] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filter Katalog</span>
              </button>
              {GENRE_OPTIONS.slice(0, 4).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleSelectSingleGenre(g.id)}
                  className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#1C1F2B] text-slate-700 dark:text-gray-200 text-xs font-bold hover:border-[#E84A18] border border-transparent"
                >
                  Coba Genre {g.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div
              className={`grid ${
                mobileDensity === '2'
                  ? 'grid-cols-2 min-[500px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 sm:gap-4'
                  : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-3.5'
              }`}
            >
              {displayedItems.map((item, idx) => (
                <MediaCard key={`${item.type}-${item.id}-${idx}`} item={item} />
              ))}
              {loadingMore &&
                Array.from({ length: 6 }).map((_, idx) => (
                  <MediaCardSkeleton key={`more-skel-${idx}`} index={idx} />
                ))}
            </div>

            {hasMore && (
              <div className="mt-7 flex justify-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={handleLoadMore}
                  className="min-h-[44px] px-6 rounded-xl bg-white hover:bg-slate-100 dark:bg-[#15171F] dark:hover:bg-[#1E212C] border border-slate-200 dark:border-white/10 text-xs sm:text-sm font-bold text-slate-800 dark:text-white inline-flex items-center gap-2 transition-colors shadow-sm dark:shadow-none disabled:opacity-60"
                >
                  <ChevronDown className="w-4 h-4 text-[#E84A18]" />
                  <span>{loadingMore ? 'Memuat Judul Lainnya...' : 'Muat Lebih Banyak'}</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
