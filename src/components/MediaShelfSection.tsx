import { ChevronRight, Layers, LayoutGrid } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MediaCard } from './MediaCard';
import type { MediaCardItem } from '../types';

interface MediaShelfSectionProps {
  title: string;
  countLabel: string;
  badgeClassName: string;
  items: MediaCardItem[];
  maxItems?: number;
  viewAllTo: string;
  displayMode: 'slider' | 'grid';
  onChangeDisplayMode: (mode: 'slider' | 'grid') => void;
  keyPrefix: string;
  extraMarginClassName?: string;
}

export function MediaShelfSection({
  title,
  countLabel,
  badgeClassName,
  items,
  maxItems = 12,
  viewAllTo,
  displayMode,
  onChangeDisplayMode,
  keyPrefix,
  extraMarginClassName = 'mt-7',
}: MediaShelfSectionProps) {
  const sliced = items.slice(0, maxItems);
  if (sliced.length === 0) return null;

  return (
    <section className={`cv-auto ${extraMarginClassName}`}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-base sm:text-lg font-extrabold text-white truncate">{title}</h2>
          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold shrink-0 font-mono-tabular ${badgeClassName}`}>
            {countLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center rounded-lg bg-[#181A20] border border-white/[0.08] p-0.5">
            <button
              type="button"
              onClick={() => onChangeDisplayMode('slider')}
              title="Tampilan Rel Geser"
              aria-label={`Tampilan rel geser untuk ${title}`}
              className={`p-1.5 rounded-md transition-colors ${
                displayMode === 'slider'
                  ? 'bg-[#2E90FA] text-white shadow-xs'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeDisplayMode('grid')}
              title="Tampilan Kisi Grid"
              aria-label={`Tampilan grid untuk ${title}`}
              className={`p-1.5 rounded-md transition-colors ${
                displayMode === 'grid'
                  ? 'bg-[#2E90FA] text-white shadow-xs'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>

          <Link
            to={viewAllTo}
            className="px-3 py-1.5 rounded-full bg-[#181A20] hover:bg-[#22252F] border border-white/[0.09] text-xs font-semibold text-gray-300 inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Semua</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {displayMode === 'slider' ? (
        <div className="flex gap-2.5 sm:gap-3.5 overflow-x-auto no-scrollbar pb-2 pt-0.5 snap-x">
          {sliced.map((item, idx) => (
            <div
              key={`${keyPrefix}-slider-${item.id}-${idx}`}
              className="w-[128px] sm:w-[144px] lg:w-[168px] shrink-0 snap-start"
            >
              <MediaCard item={item} />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
          {sliced.map((item, idx) => (
            <MediaCard key={`${keyPrefix}-grid-${item.id}-${idx}`} item={item} />
          ))}
        </div>
      )}
    </section>
  );
}
