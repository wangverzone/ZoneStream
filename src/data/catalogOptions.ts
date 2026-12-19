export const TYPE_TABS = [
  { id: 'all', label: 'Semua Konten' },
  { id: 'anime', label: 'Anime' },
  { id: 'donghua', label: 'Donghua' },
  { id: 'movie', label: 'Film' },
  { id: 'completed', label: 'Tamat' },
];

export const REGION_OPTIONS = [
  { id: '', label: 'Semua Film' },
  { id: 'modern', label: 'Terbaru 2024–2026' },
  { id: 'hollywood', label: 'Hollywood' },
  { id: 'asian', label: 'Asia' },
  { id: 'europe', label: 'Eropa' },
  { id: 'popular', label: 'Populer 2021–2023' },
];

export interface GenreOption {
  id: string;
  label: string;
  subLabel: string;
  keywords: string[];
}

export const GENRE_OPTIONS: GenreOption[] = [
  { id: 'action', label: 'Action', subLabel: 'Aksi & Pertarungan', keywords: ['action', 'aksi'] },
  { id: 'adventure', label: 'Adventure', subLabel: 'Petualangan', keywords: ['adventure', 'petualangan'] },
  { id: 'fantasy', label: 'Fantasy', subLabel: 'Dunia Fantasi', keywords: ['fantasy', 'fantasi'] },
  { id: 'isekai', label: 'Isekai', subLabel: 'Dunia Lain', keywords: ['isekai', 'reincarnation'] },
  { id: 'martial-arts', label: 'Martial Arts', subLabel: 'Bela Diri', keywords: ['martial arts', 'martial-arts', 'action'] },
  { id: 'cultivation', label: 'Cultivation', subLabel: 'Kultivasi Abadi', keywords: ['cultivation', 'xianxia', 'fantasy'] },
  { id: 'romance', label: 'Romance', subLabel: 'Romantis', keywords: ['romance', 'romantis'] },
  { id: 'comedy', label: 'Comedy', subLabel: 'Komedi', keywords: ['comedy', 'komedi'] },
  { id: 'sci-fi', label: 'Sci-Fi', subLabel: 'Fiksi Ilmiah', keywords: ['sci-fi', 'scifi'] },
  { id: 'mecha', label: 'Mecha', subLabel: 'Robot & Mecha', keywords: ['mecha', 'sci-fi'] },
  { id: 'slice-of-life', label: 'Slice of Life', subLabel: 'Keseharian', keywords: ['slice of life', 'slice-of-life'] },
  { id: 'school', label: 'School', subLabel: 'Sekolah', keywords: ['school', 'slice of life'] },
  { id: 'supernatural', label: 'Supernatural', subLabel: 'Supranatural', keywords: ['supernatural'] },
  { id: 'mystery', label: 'Mystery', subLabel: 'Misteri', keywords: ['mystery', 'misteri'] },
  { id: 'psychological', label: 'Psychological', subLabel: 'Psikologis', keywords: ['psychological'] },
  { id: 'thriller', label: 'Thriller', subLabel: 'Ketegangan', keywords: ['thriller', 'suspense'] },
  { id: 'magic', label: 'Magic', subLabel: 'Sihir', keywords: ['magic', 'fantasy'] },
  { id: 'historical', label: 'Historical', subLabel: 'Sejarah & Kerajaan', keywords: ['historical', 'drama'] },
  { id: 'drama', label: 'Drama', subLabel: 'Cerita Emosional', keywords: ['drama'] },
  { id: 'horror', label: 'Horror', subLabel: 'Horor & Gelap', keywords: ['horror', 'horor'] },
  { id: 'sports', label: 'Sports', subLabel: 'Olahraga', keywords: ['sports', 'olahraga'] },
  { id: 'music', label: 'Music', subLabel: 'Musik & Idol', keywords: ['music', 'musik'] },
];

export const GENRE_MAP = new Map(GENRE_OPTIONS.map((g) => [g.id, g]));

export type SortMode = 'popular' | 'rating' | 'title';

export function parseGenreParam(raw: string | null): string[] {
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter((s) => GENRE_MAP.has(s))
    )
  );
}
