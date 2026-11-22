import { useState } from 'react';
import { Bookmark, Clock, Film, Play } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { MediaCard, resolveFallbackPosterUrl } from '../components/MediaCard';
import { useAuth } from '../context/AuthContext';

function LibraryThumb({
  poster,
  title,
  id,
  type,
}: {
  poster?: string;
  title: string;
  id: string;
  type: string;
}) {
  const [stage, setStage] = useState(0);
  const src = resolveFallbackPosterUrl(poster, stage, title, id, type);
  if (!src) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#1C1F2B] to-[#0E1017] flex items-center justify-center">
        <Film className="w-5 h-5 text-[#2E90FA]" />
      </div>
    );
  }
  return (
    <img
      key={`${type}:${id}:${src}`}
      src={src}
      alt={title}
      referrerPolicy="no-referrer"
      onError={() => {
        if (stage < 2) setStage((s) => s + 1);
        else setStage(3);
      }}
      className="w-full h-full object-cover"
    />
  );
}

export function LibraryPage() {
  const [searchParams] = useSearchParams();
  const initialTab =
    searchParams.get('tab') === 'history'
      ? 'history'
      : searchParams.get('tab') === 'bookmarks'
      ? 'bookmarks'
      : 'series';
  const [tab, setTab] = useState<'series' | 'bookmarks' | 'history'>(initialTab);
  const { isPremium, getLocalBookmarks, getLocalHistory, getLocalEpisodeBookmarks } = useAuth();

  const bookmarks = getLocalBookmarks();
  const episodeBookmarks = getLocalEpisodeBookmarks();
  const history = getLocalHistory();

  return (
    <Layout>
      <div className="px-4 sm:px-6 lg:px-8 pt-5">
        <div className="flex items-center justify-between gap-4 mb-5 flex-wrap">
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">Library Saya</h1>

          <div className="flex items-center gap-1 bg-white dark:bg-[#14161D] p-1 rounded-xl border border-slate-200 dark:border-white/5 shadow-sm dark:shadow-none">
            <button
              type="button"
              onClick={() => setTab('series')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                tab === 'series'
                  ? 'bg-[#E84A18] text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Watchlist ({bookmarks.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('bookmarks')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                tab === 'bookmarks'
                  ? 'bg-[#E84A18] text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5 fill-current" />
              <span>Bookmarks ({episodeBookmarks.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                tab === 'history'
                  ? 'bg-[#E84A18] text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-[#9CA3AF] dark:hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>History ({history.length})</span>
            </button>
          </div>
        </div>

        {tab === 'series' ? (
          bookmarks.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/5 p-8 text-center">
              <p className="text-sm text-slate-800 dark:text-gray-300 font-semibold mb-1">
                Watchlist masih kosong
              </p>
              <p className="text-xs text-slate-500 dark:text-[#9CA3AF] mb-4">
                Simpan Anime atau Donghua favoritmu dari halaman Detail agar mudah ditemukan.
              </p>
              <Link
                to="/catalog"
                className="inline-flex px-4 py-2.5 rounded-xl bg-[#E84A18] text-white text-xs font-bold"
              >
                Jelajahi Katalog
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 sm:gap-4">
              {bookmarks.map((b) => (
                <MediaCard
                  key={`${b.type}-${b.id}`}
                  item={{
                    id: b.id,
                    type: b.type,
                    title: b.title,
                    poster: b.poster,
                    rating: b.rating,
                    status: b.status,
                    episodeLabel:
                      b.type === 'donghua'
                        ? 'Donghua'
                        : b.type === 'movie'
                        ? 'Film'
                        : 'Anime',
                  }}
                />
              ))}
            </div>
          )
        ) : tab === 'bookmarks' ? (
          episodeBookmarks.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/5 p-8 text-center">
              <p className="text-sm text-slate-800 dark:text-gray-300 font-semibold mb-1">
                Belum ada Episode Bookmarks (Watch Later)
              </p>
              <p className="text-xs text-slate-500 dark:text-[#9CA3AF] mb-4">
                Klik tombol "Watch Later" saat menonton episode untuk menyimpannya di sini.
              </p>
              <Link
                to="/"
                className="inline-flex px-4 py-2.5 rounded-xl bg-[#E84A18] text-white text-xs font-bold"
              >
                Jelajahi Beranda
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {episodeBookmarks.map((eb) => (
                <Link
                  key={eb.episodeId}
                  to={`/watch/${eb.type}/${encodeURIComponent(eb.episodeId)}`}
                  state={{
                    backTo: '/library?tab=bookmarks',
                    adUnlocked: isPremium,
                    poster: eb.poster,
                    seriesTitle: eb.title,
                  }}
                  className="group flex items-center gap-3 p-2.5 rounded-2xl bg-white hover:bg-slate-50 dark:bg-[#14161D] dark:hover:bg-[#1B1E26] border border-slate-200 dark:border-white/5 transition-colors shadow-sm dark:shadow-none"
                >
                  <div className="relative w-28 aspect-video rounded-xl overflow-hidden bg-slate-200 dark:bg-[#1D202A] shrink-0">
                    <LibraryThumb
                      poster={eb.poster}
                      title={eb.title}
                      id={eb.episodeId}
                      type={eb.type}
                    />
                    <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                      <Play className="w-5 h-5 text-white fill-current" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#E84A18] mb-0.5">
                      Episode {eb.episodeNumber}
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {eb.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-[#9CA3AF] truncate mt-0.5">
                      {eb.episodeTitle}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )
        ) : history.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#14161D] border border-slate-200 dark:border-white/5 p-8 text-center">
            <p className="text-sm text-slate-800 dark:text-gray-300 font-semibold mb-1">
              Belum ada riwayat tontonan
            </p>
            <p className="text-xs text-slate-500 dark:text-[#9CA3AF] mb-4">
              Episode yang kamu tonton akan otomatis tercatat di sini.
            </p>
            <Link
              to="/"
              className="inline-flex px-4 py-2.5 rounded-xl bg-[#E84A18] text-white text-xs font-bold"
            >
              Ke Beranda
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {history.map((h) => (
              <Link
                key={h.episodeId}
                to={`/watch/${h.type}/${encodeURIComponent(h.episodeId)}`}
                state={{
                  backTo: '/library?tab=history',
                  adUnlocked: isPremium,
                  poster: h.poster,
                  seriesTitle: h.title,
                }}
                className="group flex items-center gap-3 p-2.5 rounded-2xl bg-white hover:bg-slate-50 dark:bg-[#14161D] dark:hover:bg-[#1B1E26] border border-slate-200 dark:border-white/5 transition-colors shadow-sm dark:shadow-none"
              >
                <div className="relative w-28 aspect-video rounded-xl overflow-hidden bg-slate-200 dark:bg-[#1D202A] shrink-0">
                  <LibraryThumb
                    poster={h.poster}
                    title={h.title}
                    id={h.id || h.episodeId}
                    type={h.type}
                  />
                  <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                    <Play className="w-5 h-5 text-white fill-current" />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                    <div
                      className="h-full bg-[#E84A18]"
                      style={{ width: `${h.progress || 40}%` }}
                    />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#E84A18] mb-0.5">
                    {h.type === 'movie' ? 'Full Movie HD' : `Episode ${h.episodeNumber}`}
                  </p>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {h.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-[#9CA3AF] truncate mt-0.5">
                    {h.type === 'donghua'
                      ? 'Donghua'
                      : h.type === 'movie'
                      ? 'Film'
                      : 'Anime'}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
