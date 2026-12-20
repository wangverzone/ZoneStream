import { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Play,
  Star,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { resolveFallbackPosterUrl } from '../MediaCard';
import { useAuth } from '../../context/AuthContext';
import { isAdPassActive } from '../../utils/adPass';
import type { HeroSlide } from '../../types';

interface MoopaHeroBannerProps {
  slides: HeroSlide[];
  onOpenVip?: () => void;
}

export function MoopaHeroBanner({ slides, onOpenVip }: MoopaHeroBannerProps) {
  const { isPremium, getLocalBookmarks, toggleBookmark } = useAuth();
  const [activeIndex, setActiveIndex] = useState(0);
  const [imgStage, setImgStage] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeSlides = slides.slice(0, 6);
  const currentIndex = safeSlides.length > 0 ? activeIndex % safeSlides.length : 0;
  const current = safeSlides[currentIndex];

  useEffect(() => {
    setImgStage(0);
  }, [current?.id, current?.type]);

  useEffect(() => {
    if (safeSlides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setActiveIndex((prev) => (prev + 1) % safeSlides.length);
      }
    }, 6500);
    return () => window.clearInterval(timer);
  }, [safeSlides.length, paused]);

  if (!current) return null;

  const bookmarks = getLocalBookmarks();
  const isSaved = bookmarks.some((b) => b.id === current.id && b.type === current.type);
  const rawImg = current.backdrop || current.poster;
  const resolvedImg = resolveFallbackPosterUrl(
    rawImg,
    imgStage,
    current.title,
    current.id,
    current.type
  );

  const typeLabel =
    current.type === 'donghua' ? 'Donghua' : current.type === 'movie' ? 'Film' : 'Anime';
  const playTarget = current.episodeId
    ? `/watch/${current.type}/${encodeURIComponent(current.episodeId)}`
    : `/detail/${current.type}/${encodeURIComponent(current.id)}`;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + safeSlides.length) % safeSlides.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % safeSlides.length);
  };

  return (
    <section
      aria-label="Sorotan Utama"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative w-full h-[270px] sm:h-[360px] lg:h-[420px] rounded-2xl sm:rounded-3xl overflow-hidden bg-[#12141C] border border-white/[0.08] shadow-2xl mb-4"
    >
      {/* Backdrop Image */}
      {resolvedImg ? (
        <img
          key={`hero:${current.type}:${current.id}:${resolvedImg}`}
          src={resolvedImg}
          alt={current.title}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => {
            if (imgStage < 2) setImgStage((s) => s + 1);
            else setImgStage(3);
          }}
          className="w-full h-full object-cover object-center transition-opacity duration-500"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-[#1B2234] via-[#131722] to-[#090A0E]" />
      )}

      {/* Measured Contrast Scrims (Moopa-style directional readability) */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#090A0E]/95 via-[#090A0E]/70 to-transparent pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0D0E12] via-[#0D0E12]/30 to-black/20 pointer-events-none" />

      {/* Content Overlay */}
      <div className="absolute inset-0 flex flex-col justify-end p-4 sm:p-8 lg:p-10 max-w-2xl">
        {/* Clean Unboxed Metadata Line (Zero-Pill Discipline) */}
        <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-[11px] sm:text-xs font-semibold text-gray-200 mb-2">
          <span className="text-[#FF7A45] font-extrabold">{typeLabel}</span>
          <span aria-hidden="true" className="text-white/40">·</span>
          <span className="inline-flex items-center gap-1 text-amber-400 font-mono tabular-nums font-bold">
            <Star className="w-3.5 h-3.5 fill-current" />
            {current.rating || '8.5'}
          </span>
          {current.status && (
            <>
              <span aria-hidden="true" className="text-white/40">·</span>
              <span>{current.status}</span>
            </>
          )}
          {current.episodeLabel && (
            <>
              <span aria-hidden="true" className="text-white/40">·</span>
              <span className="text-sky-300">{current.episodeLabel}</span>
            </>
          )}
        </div>

        <h2
          className="text-xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight tracking-tight line-clamp-2"
          style={{ textWrap: 'balance' }}
        >
          {current.title}
        </h2>

        {current.description && (
          <p className="mt-2 text-xs sm:text-sm text-gray-300 leading-relaxed line-clamp-2 sm:line-clamp-3 max-w-xl">
            {current.description}
          </p>
        )}

        {/* Primary & Secondary Action Buttons */}
        <div className="mt-4 flex items-center flex-wrap gap-2.5">
          <Link
            to={playTarget}
            state={{
              backTo: '/',
              adUnlocked: isPremium || isAdPassActive(),
              poster: current.poster,
              seriesTitle: current.title,
            }}
            className="min-h-[42px] sm:min-h-[44px] px-5 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-lg shadow-[#E84A18]/25 transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Tonton</span>
          </Link>

          <button
            type="button"
            onClick={() =>
              void toggleBookmark({
                id: current.id,
                type: current.type,
                title: current.title,
                poster: current.poster,
                rating: current.rating,
                status: current.status,
              })
            }
            className={`min-h-[42px] sm:min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 border transition-colors whitespace-nowrap shrink-0 ${
              isSaved
                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/30'
                : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
            }`}
          >
            {isSaved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            <span>{isSaved ? 'Di Daftar Tonton' : '+ Daftar Tonton'}</span>
          </button>

          <Link
            to={`/detail/${current.type}/${encodeURIComponent(current.id)}`}
            state={{ backTo: '/', poster: current.poster, seriesTitle: current.title }}
            className="hidden sm:inline-flex min-h-[44px] px-4 rounded-xl bg-black/50 hover:bg-black/75 border border-white/15 text-gray-200 hover:text-white text-sm font-semibold items-center transition-colors whitespace-nowrap shrink-0"
          >
            Info Lengkap
          </Link>

          {!isPremium && onOpenVip && (
            <button
              type="button"
              onClick={onOpenVip}
              className="hidden md:inline-flex min-h-[44px] px-3.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-300 text-xs font-extrabold items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Bebas Iklan VIP</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Arrows */}
      {safeSlides.length > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Slide sebelumnya"
            className="hidden sm:flex absolute right-14 bottom-5 z-10 w-9 h-9 rounded-xl bg-black/60 hover:bg-black/85 border border-white/15 text-white items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Slide berikutnya"
            className="hidden sm:flex absolute right-4 bottom-5 z-10 w-9 h-9 rounded-xl bg-black/60 hover:bg-black/85 border border-white/15 text-white items-center justify-center transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Progress Dots */}
          <div className="absolute right-4 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 top-4 sm:top-auto sm:bottom-4 z-10 flex items-center gap-1.5">
            {safeSlides.map((s, idx) => {
              const active = idx === currentIndex;
              return (
                <button
                  key={`${s.type}:${s.id}:${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Tampilkan sorotan ${idx + 1}: ${s.title}`}
                  className={`h-1.5 rounded-full transition-all ${
                    active ? 'w-6 bg-[#E84A18]' : 'w-2 bg-white/40 hover:bg-white/70'
                  }`}
                />
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
