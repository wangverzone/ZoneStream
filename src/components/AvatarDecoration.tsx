import React, { useEffect, useId, useState } from 'react';
import defaultAvatarImg from '../assets/images/default_avatar_ink_1794755346613.jpg';
import { getCollectibleDecorationById } from '../data/discordCollectibles';

export interface DiscordDecorationPreset {
  id: string;
  name: string;
  subtitle: string;
  vip: boolean;
  accentColor: string;
}

export interface StreakFrameReward {
  id: 'streak-ember' | 'streak-aurora' | 'streak-celestial' | 'streak-eternal';
  name: string;
  subtitle: string;
  minStreak: number;
  accentColor: string;
  tierLabel: string;
}

export type LevelRankBorderId = 'rank-bronze' | 'rank-silver' | 'rank-gold' | 'rank-platinum';

export interface LevelRankBorderTier {
  id: LevelRankBorderId;
  tierName: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
  name: string;
  subtitle: string;
  minLevel: number;
  levelRangeLabel: string;
  accentColor: string;
  textClass: string;
}

export const AUTO_LEVEL_BORDER_PRESET = {
  id: 'level-auto',
  name: 'Auto Skala Level',
  subtitle: 'Otomatis naik dari Bronze → Silver → Gold → Platinum sesuai levelmu',
  accentColor: '#E84A18',
};

export const LEVEL_RANK_BORDERS: LevelRankBorderTier[] = [
  {
    id: 'rank-bronze',
    tierName: 'Bronze',
    name: 'Bronze Vanguard',
    subtitle: 'Cincin perunggu tempa dengan orbit percikan hangat',
    minLevel: 1,
    levelRangeLabel: 'Lv. 1–4',
    accentColor: '#D97706',
    textClass: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'rank-silver',
    tierName: 'Silver',
    name: 'Silver Sentinel',
    subtitle: 'Cincin perak murni ganda berotasi berlawanan & kristal',
    minLevel: 5,
    levelRangeLabel: 'Lv. 5–14',
    accentColor: '#94A3B8',
    textClass: 'text-slate-600 dark:text-slate-300',
  },
  {
    id: 'rank-gold',
    tierName: 'Gold',
    name: 'Gold Sovereign',
    subtitle: 'Astrolab emas 24K bersinar & mahkota kaisar berkilau',
    minLevel: 15,
    levelRangeLabel: 'Lv. 15–29',
    accentColor: '#FACC15',
    textClass: 'text-yellow-600 dark:text-yellow-400',
  },
  {
    id: 'rank-platinum',
    tierName: 'Platinum',
    name: 'Platinum Paragon',
    subtitle: 'Orbit kristal prismatik kembar, sayap platina & permata puncak',
    minLevel: 30,
    levelRangeLabel: 'Lv. 30+',
    accentColor: '#38BDF8',
    textClass: 'text-cyan-600 dark:text-cyan-300',
  },
];

export function getLevelRankTier(level?: number, isFounder?: boolean): LevelRankBorderTier {
  if (isFounder) return LEVEL_RANK_BORDERS[3];
  const lv = Math.max(1, Number(level || 1));
  if (lv >= 30) return LEVEL_RANK_BORDERS[3];
  if (lv >= 15) return LEVEL_RANK_BORDERS[2];
  if (lv >= 5) return LEVEL_RANK_BORDERS[1];
  return LEVEL_RANK_BORDERS[0];
}

export const STREAK_FRAME_REWARDS: StreakFrameReward[] = [
  {
    id: 'streak-ember',
    name: 'Ember Pulse 3D',
    subtitle: 'Cincin bara berputar & aura api dinamis',
    minStreak: 3,
    accentColor: '#F97316',
    tierLabel: '3 Hari',
  },
  {
    id: 'streak-aurora',
    name: 'Aurora Prism 3D',
    subtitle: 'Prisma aurora spektrum berotasi & kilau bintang',
    minStreak: 7,
    accentColor: '#22D3EE',
    tierLabel: '7 Hari',
  },
  {
    id: 'streak-celestial',
    name: 'Celestial Orbit 3D',
    subtitle: 'Astrolab emas ganda & komet mengorbit',
    minStreak: 14,
    accentColor: '#FACC15',
    tierLabel: '14 Hari',
  },
  {
    id: 'streak-eternal',
    name: 'Eternal Phoenix 3D',
    subtitle: 'Sayap api abadi & korona surya berdenyut',
    minStreak: 30,
    accentColor: '#F43F5E',
    tierLabel: '30 Hari',
  },
];

export const DISCORD_AVATAR_DECORATIONS: DiscordDecorationPreset[] = [
  {
    id: 'dragon-crown',
    name: 'Sovereign Dragon Crown 3D',
    subtitle: 'Tanduk Naga Emas 3D & Permata Kaisar',
    vip: true,
    accentColor: '#F59E0B',
  },
  {
    id: 'cat-ears',
    name: 'Cyber Neko Headset 3D',
    subtitle: 'Headset Kucing Mecha 3D & Neon Gloss',
    vip: true,
    accentColor: '#EC4899',
  },
  {
    id: 'kitsune-ears',
    name: 'Nine-Tail Kitsune Spirit 3D',
    subtitle: 'Telinga Rubah Roh 3D & Api Biru Kitsune',
    vip: true,
    accentColor: '#FB7185',
  },
  {
    id: 'angel-wings',
    name: 'Seraphim Celestial Wings 3D',
    subtitle: 'Sayap Malaikat Berlapis 3D & Halo Emas',
    vip: true,
    accentColor: '#38BDF8',
  },
  {
    id: 'lightning-aura',
    name: 'Thunder God Aureole 3D',
    subtitle: 'Mahkota Petir 3D & Cincin Energi Ungu',
    vip: true,
    accentColor: '#A855F7',
  },
  {
    id: 'sakura-wreath',
    name: 'Sakura Blossom Wreath 3D',
    subtitle: 'Mahkota Bunga Sakura 3D & Kelopak Berkilau',
    vip: true,
    accentColor: '#F472B6',
  },
  {
    id: 'sword-lotus',
    name: 'Immortal Flying Swords 3D',
    subtitle: 'Formasi Pedang Giok 3D & Teratai Abadi',
    vip: true,
    accentColor: '#10B981',
  },
  {
    id: 'shadow-horns',
    name: 'Abyssal Monarch Horns 3D',
    subtitle: 'Tanduk Raja Bayangan 3D & Kristal Void',
    vip: true,
    accentColor: '#8B5CF6',
  },
  {
    id: 'cyber-visor',
    name: 'Mecha Tactical HUD 3D',
    subtitle: 'Armor Visor Siber 3D & Hologram Inti',
    vip: true,
    accentColor: '#06B6D4',
  },
  {
    id: 'frost-crown',
    name: 'Glacial Ice Diadem 3D',
    subtitle: 'Mahkota Berlian Es 3D & Prisma Salju',
    vip: true,
    accentColor: '#67E8F9',
  },
  {
    id: 'astral-orbit',
    name: 'Cosmic Starlight Orbit 3D',
    subtitle: 'Cincin Galaksi 3D & Bintang Kosmik',
    vip: true,
    accentColor: '#818CF8',
  },
  {
    id: 'none',
    name: 'Tanpa Dekorasi',
    subtitle: 'Bingkai HD Bersih',
    vip: false,
    accentColor: '#64748B',
  },
];

export function upgradeAvatarUrlToHd(rawUrl?: string): string {
  const url = String(rawUrl || '').trim();
  if (!url) return defaultAvatarImg;
  if (url.startsWith('data:image/')) return url;
  if (url.includes('googleusercontent.com')) {
    return url.replace(/=s\d+(-c)?/g, '=s512-c');
  }
  return url;
}

export function normalizeDecorationId(
  rawId?: string,
  level?: number,
  isFounder?: boolean
): string {
  const id = String(rawId || '').trim().toLowerCase();
  if (id === 'none') return 'none';
  if (!id || id === 'classic' || id === 'level-auto') {
    if (level !== undefined || isFounder) {
      return getLevelRankTier(level, isFounder).id;
    }
    return 'level-auto';
  }

  const legacyMap: Record<string, string> = {
    gold: 'dragon-crown',
    'rainbow-prism': 'dragon-crown',
    crimson: 'kitsune-ears',
    'phoenix-fire': 'kitsune-ears',
    'cyber-neon': 'cat-ears',
    sakura: 'sakura-wreath',
    'emerald-jade': 'sword-lotus',
    'void-abyss': 'shadow-horns',
    'celestial-ice': 'frost-crown',
    'thunder-god': 'lightning-aura',
    'blood-monarch': 'shadow-horns',
    'starlight-idol': 'angel-wings',
    'royal-amethyst': 'astral-orbit',
    'emerald-venom': 'sword-lotus',
    azure: 'frost-crown',
    'celestial-aurora': 'angel-wings',
    'frost-crystal': 'frost-crown',
    'solar-flare': 'dragon-crown',
    'amethyst-royal': 'astral-orbit',
    'blood-moon': 'shadow-horns',
  };

  if (legacyMap[id]) return legacyMap[id];
  if (
    id === 'frame-naga-emas' ||
    id === 'frame-cyberpunk' ||
    id === 'frame-kultivator' ||
    id === 'frame-iblis-surgawi' ||
    id === 'frame-pedang-dewa' ||
    id === 'frame-mecha-overdrive' ||
    id === 'frame-sakura-mistik' ||
    id === 'frame-petir-ungu' ||
    id === 'frame-raja-iblis' ||
    id === 'deco-sakura-hanami' ||
    id === 'deco-sakura-moonlight' ||
    id === 'deco-inferno-phoenix' ||
    id === 'deco-inferno-abyss' ||
    id === 'deco-cyberpunk-glitch' ||
    id === 'deco-cyberpunk-synth' ||
    id === 'deco-galaxy-nebula' ||
    id === 'deco-fantasy-arcane'
  ) {
    return id;
  }
  if (id.startsWith('dc-frame-') || getCollectibleDecorationById(id)) {
    return id;
  }
  if (LEVEL_RANK_BORDERS.some((r) => r.id === id)) return id;
  if (STREAK_FRAME_REWARDS.some((s) => s.id === id)) return id;
  if (DISCORD_AVATAR_DECORATIONS.some((d) => d.id === id)) return id;
  return 'dragon-crown';
}

interface AvatarDecorationProps {
  src?: string;
  alt?: string;
  decorationId?: string;
  level?: number;
  isFounder?: boolean;
  bgColor?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  children?: React.ReactNode;
}

const HEX_COLOR_RE = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;

const SIZE_MAP: Record<
  NonNullable<AvatarDecorationProps['size']>,
  { box: string; img: string; svgInset: string }
> = {
  xs: { box: 'w-7 h-7', img: 'w-7 h-7', svgInset: '-inset-1.5' },
  sm: { box: 'w-9 h-9', img: 'w-9 h-9', svgInset: '-inset-2' },
  md: { box: 'w-11 h-11', img: 'w-11 h-11', svgInset: '-inset-2.5' },
  lg: { box: 'w-16 h-16', img: 'w-16 h-16', svgInset: '-inset-3.5' },
  xl: {
    box: 'w-24 h-24 sm:w-28 sm:h-28',
    img: 'w-24 h-24 sm:w-28 sm:h-28',
    svgInset: '-inset-4 sm:-inset-5',
  },
};

export function AvatarDecoration({
  src,
  alt = 'Avatar',
  decorationId,
  level,
  isFounder,
  bgColor,
  size = 'md',
  className = '',
  children,
}: AvatarDecorationProps) {
  const hdSrc = upgradeAvatarUrlToHd(src);
  const [imgSrc, setImgSrc] = useState<string>(hdSrc);
  const [collectibleFailed, setCollectibleFailed] = useState(false);
  const resolvedId = normalizeDecorationId(decorationId, level ?? 1, isFounder);
  const collectibleSpec = getCollectibleDecorationById(resolvedId);
  const dims = SIZE_MAP[size] || SIZE_MAP.md;
  const svgUid = useId().replace(/:/g, '');
  const cleanBg =
    typeof bgColor === 'string' && HEX_COLOR_RE.test(bgColor.trim())
      ? bgColor.trim()
      : '';

  useEffect(() => {
    setImgSrc(upgradeAvatarUrlToHd(src));
  }, [src]);

  useEffect(() => {
    setCollectibleFailed(false);
  }, [resolvedId]);

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${dims.box} ${className}`}
    >
      {cleanBg && (
        <div
          aria-hidden="true"
          className="absolute -inset-1.5 rounded-full blur-md opacity-55 pointer-events-none z-0"
          style={{ backgroundColor: cleanBg }}
        />
      )}
      <div
        className={`${dims.img} rounded-full overflow-hidden bg-[#12151E] ring-2 ring-white/25 dark:ring-white/20 shadow-[0_8px_24px_rgba(0,0,0,0.55)] relative z-10`}
        style={
          cleanBg
            ? {
                backgroundColor: cleanBg,
                boxShadow: `0 0 0 2px ${cleanBg}88, 0 10px 26px ${cleanBg}55`,
              }
            : undefined
        }
      >
        <img
          src={imgSrc || defaultAvatarImg}
          alt={alt}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => {
            if (imgSrc !== defaultAvatarImg) setImgSrc(defaultAvatarImg);
          }}
          className="w-full h-full object-cover contrast-[1.04] saturate-[1.06]"
        />
        {/* Subtle 3D Glass Inner Rim for HD Clarity */}
        <div className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/25 pointer-events-none" />
      </div>

      {resolvedId !== 'none' && (
        <div
          className={`absolute ${dims.svgInset} pointer-events-none z-20 flex items-center justify-center [contain:layout_style]`}
        >
          {collectibleSpec && !collectibleFailed ? (
            <img
              src={collectibleSpec.cdnAssetUrl}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setCollectibleFailed(true)}
              className="w-full h-full object-contain scale-[1.08] pointer-events-none select-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)]"
            />
          ) : (
            render3DDecorationSvg(resolvedId, svgUid)
          )}
        </div>
      )}

      {children}
    </div>
  );
}

function render3DDecorationSvg(id: string, uid = 'g') {
  switch (id) {
    case 'rank-bronze':
      return (
        <div className="relative w-full h-full">
          {/* Forged Bronze Base Ring & Chevrons */}
          <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full overflow-visible">
            <defs>
              <linearGradient id={`rb-ring-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FED7AA" />
                <stop offset="35%" stopColor="#EA580C" />
                <stop offset="72%" stopColor="#B45309" />
                <stop offset="100%" stopColor="#451A03" />
              </linearGradient>
              <linearGradient id={`rb-shine-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#9A3412" />
                <stop offset="55%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#FFFBEB" />
              </linearGradient>
            </defs>
            <circle cx="60" cy="60" r="42.5" fill="none" stroke="#9A3412" strokeWidth="6" opacity="0.2" />
            <circle cx="60" cy="60" r="42" fill="none" stroke={`url(#rb-ring-${uid})`} strokeWidth="3.2" />
            {/* Top Forged Bronze Shield Chevron */}
            <path
              d="M49 19 L60 11 L71 19 L66 23 L60 18.5 L54 23 Z"
              fill={`url(#rb-shine-${uid})`}
              stroke="#FED7AA"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            {/* Bottom Forged Bronze Accent */}
            <polygon
              points="60,97 65,103 60,109 55,103"
              fill={`url(#rb-shine-${uid})`}
              stroke="#FED7AA"
              strokeWidth="1"
            />
          </svg>

          {/* GPU-Composited Slow Rotating Bronze Orbit */}
          <div className="absolute inset-0 animate-streak-spin-slow">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <circle
                cx="60"
                cy="60"
                r="45.5"
                fill="none"
                stroke="#FDBA74"
                strokeWidth="1.4"
                strokeDasharray="14 14 4 14"
                strokeLinecap="round"
                opacity="0.85"
              />
              <circle cx="60" cy="14.5" r="2.6" fill="#FDBA74" stroke="#78350F" strokeWidth="0.9" />
              <circle cx="60" cy="105.5" r="2.6" fill="#EA580C" stroke="#FED7AA" strokeWidth="0.9" />
            </svg>
          </div>
        </div>
      );

    case 'rank-silver':
      return (
        <div className="relative w-full h-full">
          {/* Sterling Silver Base Ring */}
          <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full overflow-visible">
            <defs>
              <linearGradient id={`rs-ring-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="32%" stopColor="#E2E8F0" />
                <stop offset="68%" stopColor="#94A3B8" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>
              <linearGradient id={`rs-gem-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="50%" stopColor="#BAE6FD" />
                <stop offset="100%" stopColor="#64748B" />
              </linearGradient>
            </defs>
            <circle cx="60" cy="60" r="42.5" fill="none" stroke="#94A3B8" strokeWidth="7" opacity="0.22" />
            <circle cx="60" cy="60" r="42" fill="none" stroke={`url(#rs-ring-${uid})`} strokeWidth="3.4" />
            {/* Side Winged Silver Studs */}
            <polygon points="14,60 19,56 22,60 19,64" fill={`url(#rs-gem-${uid})`} stroke="#FFFFFF" strokeWidth="0.9" />
            <polygon points="106,60 101,56 98,60 101,64" fill={`url(#rs-gem-${uid})`} stroke="#FFFFFF" strokeWidth="0.9" />
          </svg>

          {/* GPU-Composited Forward Segmented Silver Arc */}
          <div className="absolute inset-0 animate-streak-spin">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id={`rs-arc-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#F8FAFC" />
                  <stop offset="50%" stopColor="#94A3B8" />
                  <stop offset="100%" stopColor="#E0F2FE" />
                </linearGradient>
              </defs>
              <circle
                cx="60"
                cy="60"
                r="46"
                fill="none"
                stroke={`url(#rs-arc-${uid})`}
                strokeWidth="2"
                strokeDasharray="24 10 8 10"
                strokeLinecap="round"
              />
              <circle cx="60" cy="14" r="3" fill="#FFFFFF" stroke="#64748B" strokeWidth="1" />
            </svg>
          </div>

          {/* GPU-Composited Counter-Rotating Filigree Track */}
          <div className="absolute inset-0 animate-streak-spin-rev">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <circle
                cx="60"
                cy="60"
                r="39.5"
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="1.2"
                strokeDasharray="6 10"
                opacity="0.8"
              />
              <circle cx="20.5" cy="60" r="2.6" fill="#CBD5E1" stroke="#FFFFFF" strokeWidth="0.9" />
              <circle cx="99.5" cy="60" r="2.6" fill="#CBD5E1" stroke="#FFFFFF" strokeWidth="0.9" />
            </svg>
          </div>

          {/* GPU-Composited Pulsing Top Crest & Bottom Crystal */}
          <div className="absolute inset-0 animate-streak-pulse">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <path
                d="M47 20 L54 10 L60 15 L66 10 L73 20 Q60 16 47 20 Z"
                fill="#E2E8F0"
                stroke="#FFFFFF"
                strokeWidth="1.1"
              />
              <polygon
                points="60,96 65,103.5 60,111 55,103.5"
                fill="#E0F2FE"
                stroke="#FFFFFF"
                strokeWidth="1.1"
              />
            </svg>
          </div>
        </div>
      );

    case 'rank-gold':
      return (
        <div className="relative w-full h-full">
          {/* 24K Sovereign Gold Ring */}
          <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full overflow-visible">
            <defs>
              <linearGradient id={`rg-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFBEB" />
                <stop offset="30%" stopColor="#FDE047" />
                <stop offset="68%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
              <radialGradient id={`rg-ruby-${uid}`} cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#FFFBEB" />
                <stop offset="45%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#B45309" />
              </radialGradient>
            </defs>
            <circle cx="60" cy="60" r="42.5" fill="none" stroke="#FACC15" strokeWidth="7.5" opacity="0.22" />
            <circle cx="60" cy="60" r="42" fill="none" stroke={`url(#rg-gold-${uid})`} strokeWidth="3.6" />
            {/* Side Imperial Laurel Studs */}
            <path d="M18 48 C12 54, 12 66, 18 72 L21 67 C17 62, 17 58, 21 53 Z" fill={`url(#rg-gold-${uid})`} />
            <path d="M102 48 C108 54, 108 66, 102 72 L99 67 C103 62, 103 58, 99 53 Z" fill={`url(#rg-gold-${uid})`} />
          </svg>

          {/* GPU-Composited Radiant Gold Astrolabe Orbit */}
          <div className="absolute inset-0 animate-streak-spin">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id={`rg-arc-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFFBEB" />
                  <stop offset="50%" stopColor="#FACC15" />
                  <stop offset="100%" stopColor="#D97706" />
                </linearGradient>
              </defs>
              <circle
                cx="60"
                cy="60"
                r="46.5"
                fill="none"
                stroke={`url(#rg-arc-${uid})`}
                strokeWidth="2.4"
                strokeDasharray="22 8 6 8"
                strokeLinecap="round"
              />
              <circle cx="60" cy="13.5" r="3.8" fill={`url(#rg-ruby-${uid})`} stroke="#FFFBEB" strokeWidth="1.1" />
              <circle cx="60" cy="106.5" r="3.4" fill="#FDE047" stroke="#FFFFFF" strokeWidth="1" />
            </svg>
          </div>

          {/* GPU-Composited Inner Counter-Rotating Rune Ring */}
          <div className="absolute inset-0 animate-streak-spin-rev">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <circle
                cx="60"
                cy="60"
                r="39.5"
                fill="none"
                stroke="#FEF08A"
                strokeWidth="1.3"
                strokeDasharray="8 10"
                opacity="0.85"
              />
              <circle cx="20.5" cy="60" r="2.8" fill="#FBBF24" stroke="#FFFBEB" strokeWidth="1" />
              <circle cx="99.5" cy="60" r="2.8" fill="#FBBF24" stroke="#FFFBEB" strokeWidth="1" />
            </svg>
          </div>

          {/* GPU-Composited Shimmering Sovereign Diadem & Gem */}
          <div className="absolute inset-0 animate-streak-shimmer">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id={`rg-crown-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#D97706" />
                  <stop offset="55%" stopColor="#FACC15" />
                  <stop offset="100%" stopColor="#FFFBEB" />
                </linearGradient>
              </defs>
              <path
                d="M42 22 L49 7 L60 15 L71 7 L78 22 Q60 17 42 22 Z"
                fill={`url(#rg-crown-${uid})`}
                stroke="#FFFBEB"
                strokeWidth="1.2"
              />
              <polygon points="60,4 64,12 60,19 56,12" fill="#FFFBEB" stroke="#FACC15" strokeWidth="1" />
              <polygon
                points="60,94 66,103 60,112 54,103"
                fill={`url(#rg-crown-${uid})`}
                stroke="#FFFBEB"
                strokeWidth="1.2"
              />
            </svg>
          </div>
        </div>
      );

    case 'rank-platinum':
      return (
        <div className="relative w-full h-full">
          {/* Luminous Prismatic Platinum Ring */}
          <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full overflow-visible">
            <defs>
              <linearGradient id={`rp-alloy-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="30%" stopColor="#A5F3FC" />
                <stop offset="65%" stopColor="#818CF8" />
                <stop offset="100%" stopColor="#E2E8F0" />
              </linearGradient>
              <radialGradient id={`rp-prism-${uid}`} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="45%" stopColor="#67E8F9" />
                <stop offset="100%" stopColor="#4F46E5" />
              </radialGradient>
            </defs>
            <circle cx="60" cy="60" r="42" fill="none" stroke="#38BDF8" strokeWidth="8.5" opacity="0.22" />
            <circle cx="60" cy="60" r="42" fill="none" stroke={`url(#rp-alloy-${uid})`} strokeWidth="3.8" />
            <circle
              cx="60"
              cy="60"
              r="39.5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1"
              strokeDasharray="16 6"
              opacity="0.85"
            />
          </svg>

          {/* GPU-Composited Slow Tilted Crystal Orbit A */}
          <div className="absolute inset-0 animate-streak-spin-slow">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id={`rp-orb1-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="50%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#818CF8" />
                </linearGradient>
              </defs>
              <ellipse
                cx="60"
                cy="60"
                rx="51.5"
                ry="18"
                transform="rotate(-24 60 60)"
                fill="none"
                stroke={`url(#rp-orb1-${uid})`}
                strokeWidth="2.3"
              />
              <circle cx="13" cy="40" r="4" fill="#A5F3FC" stroke="#FFFFFF" strokeWidth="1.1" />
              <circle cx="107" cy="80" r="3.6" fill="#C7D2FE" stroke="#FFFFFF" strokeWidth="1" />
            </svg>
          </div>

          {/* GPU-Composited Counter-Rotating Crystal Orbit B */}
          <div className="absolute inset-0 animate-streak-spin-rev">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <ellipse
                cx="60"
                cy="60"
                rx="51.5"
                ry="18"
                transform="rotate(24 60 60)"
                fill="none"
                stroke="#E0F2FE"
                strokeWidth="1.7"
                strokeDasharray="14 8"
                opacity="0.9"
              />
              <polygon points="106,37 110,41 106,45 102,41" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="0.9" />
            </svg>
          </div>

          {/* GPU-Composited Shimmering Platinum Paragon Wings & Tiara */}
          <div className="absolute inset-0 animate-streak-shimmer">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id={`rp-wing-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="50%" stopColor="#BAE6FD" />
                  <stop offset="100%" stopColor="#6366F1" />
                </linearGradient>
              </defs>
              {/* Left & Right Platinum Crystal Crest Wings */}
              <path
                d="M21 56 C4 46, 3 27, 14 19 C15 28, 21 34, 27 37 C11 39, 7 51, 14 61 C19 59, 23 58, 26 60 Z"
                fill={`url(#rp-wing-${uid})`}
                stroke="#FFFFFF"
                strokeWidth="1.1"
              />
              <path
                d="M99 56 C116 46, 117 27, 106 19 C105 28, 99 34, 93 37 C109 39, 113 51, 106 61 C101 59, 97 58, 94 60 Z"
                fill={`url(#rp-wing-${uid})`}
                stroke="#FFFFFF"
                strokeWidth="1.1"
              />
              {/* Top Sovereign Platinum Tiara */}
              <path
                d="M41 22 L49 7 L60 15 L71 7 L79 22 Q60 16.5 41 22 Z"
                fill={`url(#rp-wing-${uid})`}
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
            </svg>
          </div>

          {/* GPU-Composited Faceted Diamond Core Pulse */}
          <div className="absolute inset-0 animate-streak-pulse">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <polygon
                points="60,2 65.5,11.5 60,21 54.5,11.5"
                fill={`url(#rp-prism-${uid})`}
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
              <polygon
                points="60,94 66,104 60,113.5 54,104"
                fill={`url(#rp-prism-${uid})`}
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
            </svg>
          </div>
        </div>
      );

    case 'streak-ember':
      return (
        <div className="relative w-full h-full">
          {/* Static Base Glow + Side Flame Accents */}
          <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full overflow-visible">
            <defs>
              <linearGradient id={`se-fire-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#9A3412" />
                <stop offset="45%" stopColor="#F97316" />
                <stop offset="80%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#FFFBEB" />
              </linearGradient>
            </defs>
            <circle cx="60" cy="60" r="43" fill="none" stroke="#F97316" strokeWidth="7.5" opacity="0.2" />
            <circle cx="60" cy="60" r="43" fill="none" stroke={`url(#se-fire-${uid})`} strokeWidth="3.2" />
            <path
              d="M17 55 C9 49, 7 39, 13 33 C14 40, 18 45, 22 49 Z"
              fill={`url(#se-fire-${uid})`}
              opacity="0.9"
            />
            <path
              d="M103 55 C111 49, 113 39, 107 33 C106 40, 102 45, 98 49 Z"
              fill={`url(#se-fire-${uid})`}
              opacity="0.9"
            />
          </svg>

          {/* GPU-Composited Rotating Molten Orbit Ring */}
          <div className="absolute inset-0 animate-streak-spin">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <defs>
                <radialGradient id={`se-orb-${uid}`} cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#FFFBEB" />
                  <stop offset="45%" stopColor="#FB923C" />
                  <stop offset="100%" stopColor="#C2410C" />
                </radialGradient>
              </defs>
              <circle
                cx="60"
                cy="60"
                r="46.5"
                fill="none"
                stroke="#FDBA74"
                strokeWidth="2"
                strokeDasharray="18 10 6 10"
                strokeLinecap="round"
              />
              <circle cx="60" cy="13.5" r="4" fill={`url(#se-orb-${uid})`} stroke="#FFFBEB" strokeWidth="1" />
              <circle cx="60" cy="106.5" r="3.5" fill={`url(#se-orb-${uid})`} stroke="#FFFBEB" strokeWidth="0.9" />
            </svg>
          </div>

          {/* GPU-Composited Pulse & Shimmer Flame Crest */}
          <div className="absolute inset-0 animate-streak-shimmer">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id={`se-crest-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#F97316" />
                  <stop offset="65%" stopColor="#FACC15" />
                  <stop offset="100%" stopColor="#FFFBEB" />
                </linearGradient>
              </defs>
              <path
                d="M52 17 C54 8, 59 3, 60 1 C61 3, 66 8, 68 17 C63 14, 57 14, 52 17 Z"
                fill={`url(#se-crest-${uid})`}
                stroke="#FFFBEB"
                strokeWidth="1"
              />
            </svg>
          </div>
        </div>
      );

    case 'streak-aurora':
      return (
        <div className="relative w-full h-full">
          {/* Static Prism Base Glow Ring */}
          <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full overflow-visible">
            <defs>
              <linearGradient id={`sa-prism-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#22D3EE" />
                <stop offset="35%" stopColor="#34D399" />
                <stop offset="70%" stopColor="#A855F7" />
                <stop offset="100%" stopColor="#F472B6" />
              </linearGradient>
            </defs>
            <circle cx="60" cy="60" r="42" fill="none" stroke="#22D3EE" strokeWidth="7.5" opacity="0.18" />
            <circle cx="60" cy="60" r="42" fill="none" stroke={`url(#sa-prism-${uid})`} strokeWidth="3.5" />
          </svg>

          {/* GPU-Composited Forward Rotating Star Arc */}
          <div className="absolute inset-0 animate-streak-spin">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id={`sa-arc-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#22D3EE" />
                  <stop offset="50%" stopColor="#A855F7" />
                  <stop offset="100%" stopColor="#F472B6" />
                </linearGradient>
              </defs>
              <circle
                cx="60"
                cy="60"
                r="46"
                fill="none"
                stroke={`url(#sa-arc-${uid})`}
                strokeWidth="2.2"
                strokeDasharray="24 12"
                strokeLinecap="round"
              />
              <polygon points="60,8 63,14 69,17 63,20 60,26 57,20 51,17 57,14" fill="#ECFEFF" />
            </svg>
          </div>

          {/* GPU-Composited Reverse Orbiting Nodes */}
          <div className="absolute inset-0 animate-streak-spin-rev">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <circle
                cx="60"
                cy="60"
                r="40"
                fill="none"
                stroke="#A5F3FC"
                strokeWidth="1.2"
                strokeDasharray="8 14"
                opacity="0.85"
              />
              <circle cx="19" cy="60" r="3.4" fill="#34D399" stroke="#FFFFFF" strokeWidth="1" />
              <circle cx="101" cy="60" r="3.4" fill="#F472B6" stroke="#FFFFFF" strokeWidth="1" />
            </svg>
          </div>

          {/* GPU-Composited Bottom Prism Gem Pulse */}
          <div className="absolute inset-0 animate-streak-pulse">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <polygon
                points="60,96 65,103 60,110 55,103"
                fill="#22D3EE"
                stroke="#FFFFFF"
                strokeWidth="1.1"
              />
            </svg>
          </div>
        </div>
      );

    case 'streak-celestial':
      return (
        <div className="relative w-full h-full">
          {/* Static Celestial Gold Halo & Gem */}
          <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full overflow-visible">
            <defs>
              <linearGradient id={`sc-gold-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFBEB" />
                <stop offset="40%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
              <radialGradient id={`sc-gem-${uid}`} cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="50%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#1D4ED8" />
              </radialGradient>
            </defs>
            <circle cx="60" cy="60" r="42" fill="none" stroke="#FACC15" strokeWidth="7.5" opacity="0.2" />
            <circle cx="60" cy="60" r="42" fill="none" stroke={`url(#sc-gold-${uid})`} strokeWidth="3.5" />
            <polygon
              points="60,94 65,103 60,112 55,103"
              fill={`url(#sc-gem-${uid})`}
              stroke="#FEF08A"
              strokeWidth="1.2"
            />
          </svg>

          {/* GPU-Composited Slow Gold Astrolabe Orbit */}
          <div className="absolute inset-0 animate-streak-spin-slow">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id={`sc-ring1-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFFBEB" />
                  <stop offset="50%" stopColor="#FACC15" />
                  <stop offset="100%" stopColor="#B45309" />
                </linearGradient>
                <radialGradient id={`sc-star-${uid}`} cx="35%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="50%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#1D4ED8" />
                </radialGradient>
              </defs>
              <ellipse
                cx="60"
                cy="60"
                rx="51"
                ry="19"
                transform="rotate(-22 60 60)"
                fill="none"
                stroke={`url(#sc-ring1-${uid})`}
                strokeWidth="2.4"
              />
              <circle cx="15" cy="41" r="4.5" fill={`url(#sc-star-${uid})`} stroke="#FEF08A" strokeWidth="1.2" />
            </svg>
          </div>

          {/* GPU-Composited Counter-Rotating Cyan Comet Ring */}
          <div className="absolute inset-0 animate-streak-spin-rev">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <ellipse
                cx="60"
                cy="60"
                rx="51"
                ry="19"
                transform="rotate(22 60 60)"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="1.8"
                strokeDasharray="16 8"
              />
              <circle cx="105" cy="41" r="4" fill="#FACC15" stroke="#FFFFFF" strokeWidth="1.1" />
            </svg>
          </div>

          {/* GPU-Composited Floating Crown Crest */}
          <div className="absolute inset-0 animate-streak-shimmer">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <path
                d="M47 18 L53 6 L60 13 L67 6 L73 18 Z"
                fill="#FACC15"
                stroke="#FFFBEB"
                strokeWidth="1.1"
              />
            </svg>
          </div>
        </div>
      );

    case 'streak-eternal':
      return (
        <div className="relative w-full h-full">
          {/* Static Phoenix Base Ring & Crown */}
          <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full overflow-visible">
            <defs>
              <linearGradient id={`set-base-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#9F1239" />
                <stop offset="45%" stopColor="#F43F5E" />
                <stop offset="80%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#FFFBEB" />
              </linearGradient>
              <radialGradient id={`set-core-${uid}`} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FFFBEB" />
                <stop offset="40%" stopColor="#FDE047" />
                <stop offset="100%" stopColor="#E11D48" />
              </radialGradient>
            </defs>
            <circle cx="60" cy="60" r="41.8" fill="none" stroke="#F43F5E" strokeWidth="8" opacity="0.22" />
            <circle cx="60" cy="60" r="41.8" fill="none" stroke={`url(#set-base-${uid})`} strokeWidth="3.6" />
            <path
              d="M44 21 L51 6 L60 15 L69 6 L76 21 Q60 16 44 21 Z"
              fill={`url(#set-base-${uid})`}
              stroke="#FFFBEB"
              strokeWidth="1.1"
            />
            <polygon
              points="60,3 65,12 60,21 55,12"
              fill={`url(#set-core-${uid})`}
              stroke="#FFFBEB"
              strokeWidth="1.2"
            />
          </svg>

          {/* GPU-Composited Rotating Solar Corona Ring */}
          <div className="absolute inset-0 animate-streak-spin">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id={`set-corona-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#F43F5E" />
                  <stop offset="60%" stopColor="#FACC15" />
                  <stop offset="100%" stopColor="#FFFBEB" />
                </linearGradient>
              </defs>
              <circle
                cx="60"
                cy="60"
                r="45.5"
                fill="none"
                stroke={`url(#set-corona-${uid})`}
                strokeWidth="2.8"
                strokeDasharray="14 6 4 6"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* GPU-Composited Shimmering Phoenix Flame Wings */}
          <div className="absolute inset-0 animate-streak-shimmer">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id={`set-wing-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#9F1239" />
                  <stop offset="45%" stopColor="#F43F5E" />
                  <stop offset="80%" stopColor="#FACC15" />
                  <stop offset="100%" stopColor="#FFFBEB" />
                </linearGradient>
              </defs>
              <path
                d="M20 58 C1 46, 0 22, 14 14 C15 24, 21 31, 27 35 C9 37, 5 50, 12 61 C18 58, 22 57, 25 59 C11 66, 10 80, 22 86 C25 78, 27 72, 29 66 Z"
                fill={`url(#set-wing-${uid})`}
                stroke="#FEF08A"
                strokeWidth="1.2"
              />
              <path
                d="M100 58 C119 46, 120 22, 106 14 C105 24, 99 31, 93 35 C111 37, 115 50, 108 61 C102 58, 98 57, 95 59 C109 66, 110 80, 98 86 C95 78, 93 72, 91 66 Z"
                fill={`url(#set-wing-${uid})`}
                stroke="#FEF08A"
                strokeWidth="1.2"
              />
            </svg>
          </div>

          {/* GPU-Composited Bottom Solar Gem Pulse */}
          <div className="absolute inset-0 animate-streak-pulse">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <polygon
                points="60,94 67,104 60,113 53,104"
                fill="#FDE047"
                stroke="#FEF08A"
                strokeWidth="1.3"
              />
            </svg>
          </div>
        </div>
      );

    case 'frame-naga-emas':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin-slow">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_14px_rgba(245,158,11,0.85)]">
              <defs>
                <linearGradient id="store-naga-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FEF08A" />
                  <stop offset="45%" stopColor="#F59E0B" />
                  <stop offset="100%" stopColor="#B45309" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="44" fill="none" stroke="url(#store-naga-gold)" strokeWidth="4" strokeDasharray="36 8 14 8" />
              <circle cx="60" cy="60" r="40" fill="none" stroke="#FEF08A" strokeWidth="1.5" opacity="0.85" />
            </svg>
          </div>
          <div className="absolute inset-0 animate-streak-pulse">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <path d="M25 32 C12 16, 18 4, 34 10 C28 18, 34 23, 44 25 Z" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.4" />
              <path d="M95 32 C108 16, 102 4, 86 10 C92 18, 86 23, 76 25 Z" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.4" />
              <polygon points="60,2 67,15 60,24 53,15" fill="#FDE047" stroke="#FFFBEB" strokeWidth="1.3" />
              <polygon points="60,96 66,106 60,114 54,106" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.2" />
            </svg>
          </div>
        </div>
      );

    case 'frame-cyberpunk':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_14px_rgba(34,211,238,0.85)]">
              <defs>
                <linearGradient id="store-cyber-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#22D3EE" />
                  <stop offset="50%" stopColor="#A855F7" />
                  <stop offset="100%" stopColor="#EC4899" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="44" fill="none" stroke="url(#store-cyber-grad)" strokeWidth="3.8" strokeDasharray="24 6 10 6" />
              <circle cx="60" cy="60" r="48" fill="none" stroke="#22D3EE" strokeWidth="1.2" strokeDasharray="6 14" opacity="0.8" />
            </svg>
          </div>
          <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full overflow-visible">
            <path d="M36 16 L84 16 L76 23 L44 23 Z" fill="#22D3EE" opacity="0.95" />
            <polygon points="10,48 4,34 15,40 15,80 4,86 10,72" fill="#EC4899" />
            <polygon points="110,48 116,34 105,40 105,80 116,86 110,72" fill="#22D3EE" />
            <rect x="44" y="99" width="32" height="5" rx="2.5" fill="#A855F7" stroke="#ECFEFF" strokeWidth="1" />
          </svg>
        </div>
      );

    case 'frame-kultivator':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin-rev">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_14px_rgba(16,185,129,0.8)]">
              <defs>
                <linearGradient id="store-jade-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#A7F3D0" />
                  <stop offset="50%" stopColor="#10B981" />
                  <stop offset="100%" stopColor="#FBBF24" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="44" fill="none" stroke="url(#store-jade-grad)" strokeWidth="3.5" strokeDasharray="30 10" />
              <circle cx="60" cy="60" r="40" fill="none" stroke="#A7F3D0" strokeWidth="1.2" opacity="0.85" />
            </svg>
          </div>
          <div className="absolute inset-0 animate-streak-shimmer">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              {/* Twin Immortal Jade Swords */}
              <polygon points="60,0 64,18 60,23 56,18" fill="#6EE7B7" stroke="#FFFFFF" strokeWidth="1" />
              <polygon points="10,60 22,56 26,60 22,64" fill="#34D399" stroke="#ECFDF5" strokeWidth="1" />
              <polygon points="110,60 98,56 94,60 98,64" fill="#34D399" stroke="#ECFDF5" strokeWidth="1" />
              {/* Bottom Lotus Blossom */}
              <path d="M46 101 Q60 90 74 101 Q60 114 46 101 Z" fill="#10B981" stroke="#FDE68A" strokeWidth="1.3" />
              <circle cx="60" cy="100" r="3" fill="#FEF08A" />
            </svg>
          </div>
        </div>
      );

    case 'frame-iblis-surgawi':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin-slow">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_16px_rgba(147,51,234,0.9)]">
              <defs>
                <linearGradient id="store-iblis-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#DC2626" />
                  <stop offset="50%" stopColor="#9333EA" />
                  <stop offset="100%" stopColor="#4C1D95" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="44" fill="none" stroke="url(#store-iblis-grad)" strokeWidth="4.2" strokeDasharray="28 6 12 6" />
              <circle cx="60" cy="60" r="49" fill="none" stroke="#F43F5E" strokeWidth="1.4" strokeDasharray="8 16" opacity="0.85" />
            </svg>
          </div>
          <div className="absolute inset-0 animate-streak-pulse">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <path d="M24 30 C10 10, 14 2, 30 6 C25 14, 34 22, 42 26 Z" fill="#7E22CE" stroke="#FB7185" strokeWidth="1.3" />
              <path d="M96 30 C110 10, 106 2, 90 6 C95 14, 86 22, 78 26 Z" fill="#7E22CE" stroke="#FB7185" strokeWidth="1.3" />
              <path d="M52 100 Q60 116 68 100 Q60 108 52 100 Z" fill="#DC2626" opacity="0.9" />
              <circle cx="60" cy="14" r="3.5" fill="#FB7185" />
            </svg>
          </div>
        </div>
      );

    case 'frame-pedang-dewa':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_15px_rgba(56,189,248,0.88)]">
              <defs>
                <linearGradient id="store-pedang-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#E0F2FE" />
                  <stop offset="50%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#1D4ED8" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="44" fill="none" stroke="url(#store-pedang-grad)" strokeWidth="3.2" strokeDasharray="32 10" />
              <polygon points="60,1 63,16 60,21 57,16" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1" />
              <polygon points="119,60 104,63 99,60 104,57" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1" />
              <polygon points="60,119 57,104 60,99 63,104" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1" />
              <polygon points="1,60 16,57 21,60 16,63" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1" />
            </svg>
          </div>
          <div className="absolute inset-0 animate-streak-spin-rev opacity-80">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <circle cx="60" cy="60" r="49" fill="none" stroke="#BAE6FD" strokeWidth="1.2" strokeDasharray="4 14" />
            </svg>
          </div>
        </div>
      );

    case 'frame-mecha-overdrive':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin-slow">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_12px_rgba(239,68,68,0.75)]">
              <circle cx="60" cy="60" r="45" fill="none" stroke="#F59E0B" strokeWidth="3.6" strokeDasharray="18 8 6 8" />
              <circle cx="60" cy="60" r="49" fill="none" stroke="#EF4444" strokeWidth="1.6" strokeDasharray="12 18" />
            </svg>
          </div>
          <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full overflow-visible">
            <polygon points="34,12 86,12 80,19 40,19" fill="#EF4444" stroke="#FEF08A" strokeWidth="1" />
            <rect x="6" y="52" width="10" height="16" rx="2" fill="#F59E0B" stroke="#7F1D1D" strokeWidth="1" />
            <rect x="104" y="52" width="10" height="16" rx="2" fill="#F59E0B" stroke="#7F1D1D" strokeWidth="1" />
            <path d="M40 101 L80 101 L74 108 L46 108 Z" fill="#FBBF24" stroke="#EF4444" strokeWidth="1" />
            <circle cx="11" cy="60" r="2" fill="#FEE2E2" />
            <circle cx="109" cy="60" r="2" fill="#FEE2E2" />
          </svg>
        </div>
      );

    case 'frame-sakura-mistik':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin-slow">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_12px_rgba(244,114,182,0.85)]">
              <defs>
                <linearGradient id="store-sakura-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FBCFE8" />
                  <stop offset="50%" stopColor="#F472B6" />
                  <stop offset="100%" stopColor="#EC4899" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="44" fill="none" stroke="url(#store-sakura-grad)" strokeWidth="3.2" strokeDasharray="24 6" />
              <ellipse cx="60" cy="14" rx="5.5" ry="3.2" fill="#FBCFE8" transform="rotate(-15 60 14)" />
              <ellipse cx="104" cy="46" rx="5" ry="3" fill="#F9A8D4" transform="rotate(35 104 46)" />
              <ellipse cx="17" cy="76" rx="5.5" ry="3" fill="#F472B6" transform="rotate(-40 17 76)" />
              <ellipse cx="78" cy="103" rx="5" ry="2.8" fill="#FBCFE8" transform="rotate(20 78 103)" />
            </svg>
          </div>
          <div className="absolute inset-0 animate-streak-pulse">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <circle cx="28" cy="24" r="3" fill="#FCE7F3" />
              <circle cx="94" cy="94" r="2.6" fill="#FBCFE8" />
              <circle cx="24" cy="96" r="2.2" fill="#F472B6" />
            </svg>
          </div>
        </div>
      );

    case 'frame-petir-ungu':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_16px_rgba(168,85,247,0.95)]">
              <circle cx="60" cy="60" r="44" fill="none" stroke="#C084FC" strokeWidth="3.6" strokeDasharray="16 6 8 6" />
              <circle cx="60" cy="60" r="48" fill="none" stroke="#E9D5FF" strokeWidth="1.2" strokeDasharray="6 14" opacity="0.9" />
            </svg>
          </div>
          <div className="absolute inset-0 animate-streak-pulse">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <polyline points="20,26 12,42 22,42 14,58" fill="none" stroke="#E9D5FF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="100,26 108,42 98,42 106,58" fill="none" stroke="#C084FC" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="54,6 62,15 56,17 65,26" fill="none" stroke="#F3E8FF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      );

    case 'frame-raja-iblis':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin-rev">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_18px_rgba(220,38,38,0.95)]">
              <defs>
                <linearGradient id="store-raja-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#18181B" />
                  <stop offset="45%" stopColor="#DC2626" />
                  <stop offset="100%" stopColor="#7F1D1D" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="44" fill="none" stroke="url(#store-raja-grad)" strokeWidth="4.6" strokeDasharray="34 6" />
              <circle cx="60" cy="60" r="49" fill="none" stroke="#FCA5A5" strokeWidth="1.2" strokeDasharray="5 12" opacity="0.8" />
            </svg>
          </div>
          <div className="absolute inset-0 animate-streak-pulse">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <path d="M36 22 L42 6 L53 16 L60 2 L67 16 L78 6 L84 22 Z" fill="#18181B" stroke="#EF4444" strokeWidth="1.5" />
              <circle cx="60" cy="14" r="2.8" fill="#EF4444" />
              <polygon points="60,96 68,108 60,117 52,108" fill="#991B1B" stroke="#FCA5A5" strokeWidth="1.2" />
            </svg>
          </div>
        </div>
      );

    case 'deco-sakura-hanami':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin-slow">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_14px_rgba(244,114,182,0.8)]">
              <defs>
                <linearGradient id={`sh-branch-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FBCFE8" />
                  <stop offset="50%" stopColor="#F472B6" />
                  <stop offset="100%" stopColor="#BE185D" />
                </linearGradient>
                <radialGradient id={`sh-petal-${uid}`} cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#FFF1F2" />
                  <stop offset="55%" stopColor="#F9A8D4" />
                  <stop offset="100%" stopColor="#EC4899" />
                </radialGradient>
              </defs>
              <circle cx="60" cy="60" r="43.5" fill="none" stroke={`url(#sh-branch-${uid})`} strokeWidth="3.2" />
              <circle cx="60" cy="60" r="47.5" fill="none" stroke="#FBCFE8" strokeWidth="1.1" strokeDasharray="8 12" opacity="0.7" />
              <circle cx="22" cy="30" r="2.2" fill="#FDF2F8" />
              <circle cx="99" cy="40" r="2.4" fill="#F9A8D4" />
              <circle cx="92" cy="96" r="2" fill="#FDF2F8" />
              <circle cx="28" cy="92" r="2.2" fill="#F472B6" />
            </svg>
          </div>
          <div className="absolute inset-0 animate-streak-shimmer">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              {/* Top-left sakura blossom cluster */}
              <g transform="translate(26 24)">
                <circle cx="0" cy="-6" r="4.8" fill={`url(#sh-petal-${uid})`} />
                <circle cx="6" cy="-2" r="4.8" fill={`url(#sh-petal-${uid})`} />
                <circle cx="4" cy="5" r="4.8" fill={`url(#sh-petal-${uid})`} />
                <circle cx="-4" cy="5" r="4.8" fill={`url(#sh-petal-${uid})`} />
                <circle cx="-6" cy="-2" r="4.8" fill={`url(#sh-petal-${uid})`} />
                <circle cx="0" cy="0" r="2.4" fill="#FDE047" />
              </g>
              {/* Bottom-right sakura blossom cluster */}
              <g transform="translate(94 94) scale(0.95)">
                <circle cx="0" cy="-6" r="4.6" fill={`url(#sh-petal-${uid})`} />
                <circle cx="6" cy="-2" r="4.6" fill={`url(#sh-petal-${uid})`} />
                <circle cx="4" cy="5" r="4.6" fill={`url(#sh-petal-${uid})`} />
                <circle cx="-4" cy="5" r="4.6" fill={`url(#sh-petal-${uid})`} />
                <circle cx="-6" cy="-2" r="4.6" fill={`url(#sh-petal-${uid})`} />
                <circle cx="0" cy="0" r="2.3" fill="#FDE047" />
              </g>
              {/* Floating petals */}
              <path d="M88 18 C95 16, 98 22, 92 26 C87 24, 86 20, 88 18 Z" fill="#FBCFE8" opacity="0.95" />
              <path d="M20 82 C14 84, 15 92, 22 90 C25 87, 23 83, 20 82 Z" fill="#F472B6" opacity="0.9" />
            </svg>
          </div>
        </div>
      );

    case 'deco-sakura-moonlight':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin-rev">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_15px_rgba(232,121,249,0.75)]">
              <defs>
                <linearGradient id={`sm-ring-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FDF4FF" />
                  <stop offset="45%" stopColor="#E879F9" />
                  <stop offset="100%" stopColor="#7C3AED" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="43.5" fill="none" stroke={`url(#sm-ring-${uid})`} strokeWidth="3.2" strokeDasharray="34 7 12 7" />
              <circle cx="60" cy="60" r="47.5" fill="none" stroke="#F5D0FE" strokeWidth="1" strokeDasharray="4 10" opacity="0.7" />
            </svg>
          </div>
          <div className="absolute inset-0 animate-streak-pulse">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              {/* Crescent Moon Crest */}
              <path d="M51 5 C45 10, 47 20, 56 22 C63 23, 69 20, 72 15 C64 17, 57 12, 57 5 Z" fill="#FEF08A" stroke="#FFFBEB" strokeWidth="1" />
              {/* Kitsune Blossom Ears */}
              <polygon points="24,33 14,12 36,21" fill="#4C1D95" stroke="#F0ABFC" strokeWidth="1.4" />
              <polygon points="96,33 106,12 84,21" fill="#4C1D95" stroke="#F0ABFC" strokeWidth="1.4" />
              <circle cx="60" cy="104" r="4" fill="#F0ABFC" stroke="#FFFFFF" strokeWidth="1.1" />
            </svg>
          </div>
        </div>
      );

    case 'deco-inferno-phoenix':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_18px_rgba(249,115,22,0.9)]">
              <defs>
                <linearGradient id={`ip-fire-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#991B1B" />
                  <stop offset="45%" stopColor="#F97316" />
                  <stop offset="85%" stopColor="#FACC15" />
                  <stop offset="100%" stopColor="#FEF9C3" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="44" fill="none" stroke={`url(#ip-fire-${uid})`} strokeWidth="4.2" strokeDasharray="28 6 10 6" />
              <circle cx="60" cy="60" r="48.5" fill="none" stroke="#FDBA74" strokeWidth="1.2" strokeDasharray="6 14" opacity="0.75" />
            </svg>
          </div>
          <div className="absolute inset-0 animate-streak-pulse">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              {/* Phoenix Crown Plume */}
              <path d="M51 20 C54 6, 58 2, 60 1 C62 2, 66 6, 69 20 L60 14 Z" fill={`url(#ip-fire-${uid})`} stroke="#FEF08A" strokeWidth="1.2" />
              {/* Flame Wing Left & Right */}
              <path d="M18 46 C4 34, 7 18, 22 25 C17 31, 20 37, 26 42 Z" fill="#FB923C" stroke="#FEF08A" strokeWidth="1.1" />
              <path d="M102 46 C116 34, 113 18, 98 25 C103 31, 100 37, 94 42 Z" fill="#FB923C" stroke="#FEF08A" strokeWidth="1.1" />
              <path d="M16 74 C6 82, 11 94, 23 89 C19 84, 20 79, 25 75 Z" fill="#EA580C" />
              <path d="M104 74 C114 82, 109 94, 97 89 C101 84, 100 79, 95 75 Z" fill="#EA580C" />
            </svg>
          </div>
        </div>
      );

    case 'deco-inferno-abyss':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin-rev">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_16px_rgba(239,68,68,0.9)]">
              <defs>
                <linearGradient id={`ia-lava-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1C1917" />
                  <stop offset="45%" stopColor="#DC2626" />
                  <stop offset="80%" stopColor="#F97316" />
                  <stop offset="100%" stopColor="#FDE047" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="43.5" fill="none" stroke={`url(#ia-lava-${uid})`} strokeWidth="4.5" strokeDasharray="18 5 6 5" />
              <circle cx="60" cy="60" r="40" fill="none" stroke="#F87171" strokeWidth="1.2" opacity="0.85" />
            </svg>
          </div>
          <div className="absolute inset-0 animate-streak-pulse">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              {/* Obsidian Magma Spikes */}
              <polygon points="60,2 67,18 60,24 53,18" fill="#EF4444" stroke="#FDE047" strokeWidth="1.2" />
              <polygon points="20,24 31,32 25,37 16,32" fill="#DC2626" stroke="#FCA5A5" strokeWidth="1" />
              <polygon points="100,24 89,32 95,37 104,32" fill="#DC2626" stroke="#FCA5A5" strokeWidth="1" />
              <polygon points="60,96 67,108 60,117 53,108" fill="#B91C1C" stroke="#FDBA74" strokeWidth="1.2" />
            </svg>
          </div>
        </div>
      );

    case 'deco-cyberpunk-glitch':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_15px_rgba(34,211,238,0.85)]">
              <defs>
                <linearGradient id={`cg-neon-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#22D3EE" />
                  <stop offset="50%" stopColor="#F43F5E" />
                  <stop offset="100%" stopColor="#FACC15" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="44" fill="none" stroke={`url(#cg-neon-${uid})`} strokeWidth="3.6" strokeDasharray="20 4 6 4 12 4" />
              <circle cx="60" cy="60" r="48.5" fill="none" stroke="#22D3EE" strokeWidth="1.2" strokeDasharray="10 18" opacity="0.85" />
            </svg>
          </div>
          <svg viewBox="0 0 120 120" className="absolute inset-0 w-full h-full overflow-visible">
            {/* Glitch scanline bars & corner brackets */}
            <rect x="6" y="42" width="14" height="3.2" rx="1" fill="#F43F5E" />
            <rect x="10" y="49" width="10" height="2.4" rx="1" fill="#22D3EE" />
            <rect x="100" y="68" width="14" height="3.2" rx="1" fill="#22D3EE" />
            <rect x="102" y="75" width="9" height="2.4" rx="1" fill="#FACC15" />
            <path d="M38 14 L82 14 L76 20 L44 20 Z" fill="#FACC15" stroke="#0F172A" strokeWidth="1" />
            <rect x="46" y="100" width="28" height="4.5" rx="2" fill="#22D3EE" />
          </svg>
        </div>
      );

    case 'deco-cyberpunk-synth':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin-rev">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_16px_rgba(236,72,153,0.85)]">
              <defs>
                <linearGradient id={`cs-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#EC4899" />
                  <stop offset="50%" stopColor="#8B5CF6" />
                  <stop offset="100%" stopColor="#06B6D4" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="43.5" fill="none" stroke={`url(#cs-grad-${uid})`} strokeWidth="4" />
              <circle cx="60" cy="60" r="48" fill="none" stroke="#F472B6" strokeWidth="1.3" strokeDasharray="12 8" opacity="0.8" />
            </svg>
          </div>
          <div className="absolute inset-0 animate-streak-shimmer">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              {/* Synthwave Cat/Cyber Headset Fin */}
              <polygon points="22,42 12,18 36,27" fill="#0F172A" stroke="#22D3EE" strokeWidth="1.6" />
              <polygon points="98,42 108,18 84,27" fill="#0F172A" stroke="#EC4899" strokeWidth="1.6" />
              <path d="M40 16 L80 16" stroke="#F472B6" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="60" cy="104" r="3.5" fill="#22D3EE" stroke="#FFFFFF" strokeWidth="1" />
            </svg>
          </div>
        </div>
      );

    case 'deco-galaxy-nebula':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin-slow">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_18px_rgba(168,85,247,0.85)]">
              <defs>
                <linearGradient id={`gn-cosmic-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="45%" stopColor="#A855F7" />
                  <stop offset="80%" stopColor="#EC4899" />
                  <stop offset="100%" stopColor="#FDE047" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="43.5" fill="none" stroke={`url(#gn-cosmic-${uid})`} strokeWidth="3.8" />
              <ellipse
                cx="60"
                cy="60"
                rx="53"
                ry="16"
                transform="rotate(-22 60 60)"
                fill="none"
                stroke={`url(#gn-cosmic-${uid})`}
                strokeWidth="2.4"
                opacity="0.9"
              />
              <circle cx="14" cy="48" r="3.8" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1" />
              <circle cx="106" cy="72" r="4.2" fill="#FDE047" stroke="#FFFFFF" strokeWidth="1" />
            </svg>
          </div>
          <div className="absolute inset-0 animate-streak-pulse">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              <path d="M60 2 L63 11 L72 14 L63 17 L60 26 L57 17 L48 14 L57 11 Z" fill="#FEF08A" stroke="#FFFFFF" strokeWidth="1" />
              <path d="M26 92 L28 97 L33 99 L28 101 L26 106 L24 101 L19 99 L24 97 Z" fill="#C084FC" />
              <path d="M95 19 L97 23 L101 25 L97 27 L95 31 L93 27 L89 25 L93 23 Z" fill="#38BDF8" />
            </svg>
          </div>
        </div>
      );

    case 'deco-fantasy-arcane':
      return (
        <div className="relative w-full h-full">
          <div className="absolute inset-0 animate-streak-spin-rev">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible drop-shadow-[0_0_16px_rgba(99,102,241,0.85)]">
              <defs>
                <linearGradient id={`fa-rune-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FEF08A" />
                  <stop offset="50%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#818CF8" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="44" fill="none" stroke={`url(#fa-rune-${uid})`} strokeWidth="3.4" strokeDasharray="16 6 4 6" />
              <circle cx="60" cy="60" r="49" fill="none" stroke="#BAE6FD" strokeWidth="1.2" strokeDasharray="3 9" opacity="0.85" />
            </svg>
          </div>
          <div className="absolute inset-0 animate-streak-shimmer">
            <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
              {/* Angelic Arcane Wings & Top Crest */}
              <path d="M24 62 C8 54, 4 36, 16 28 C16 40, 22 48, 29 52 Z" fill="#E0E7FF" stroke="#818CF8" strokeWidth="1.2" />
              <path d="M96 62 C112 54, 116 36, 104 28 C104 40, 98 48, 91 52 Z" fill="#E0E7FF" stroke="#818CF8" strokeWidth="1.2" />
              <polygon points="60,2 66,14 60,24 54,14" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.2" />
              <polygon points="60,96 66,105 60,114 54,105" fill="#FDE047" stroke="#FFFFFF" strokeWidth="1.1" />
            </svg>
          </div>
        </div>
      );

    case 'dragon-crown':
      return (
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full overflow-visible drop-shadow-[0_4px_10px_rgba(245,158,11,0.65)]"
        >
          <defs>
            <linearGradient id="dc3d-metal" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="28%" stopColor="#FDE047" />
              <stop offset="65%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#78350F" />
            </linearGradient>
            <linearGradient id="dc3d-rim" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#92400E" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#FEF08A" />
            </linearGradient>
            <radialGradient id="dc3d-ruby" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#FFE4E6" />
              <stop offset="35%" stopColor="#FB7185" />
              <stop offset="75%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#881337" />
            </radialGradient>
          </defs>
          {/* 3D Beveled Outer & Inner Gold Torus Ring */}
          <circle cx="60" cy="60" r="42.5" fill="none" stroke="#451A03" strokeWidth="4.5" opacity="0.65" />
          <circle cx="60" cy="60" r="42" fill="none" stroke="url(#dc3d-metal)" strokeWidth="3.5" />
          <circle
            cx="60"
            cy="60"
            r="40.5"
            fill="none"
            stroke="#FEF9C3"
            strokeWidth="1"
            strokeDasharray="18 6"
            opacity="0.85"
          />
          {/* Left 3D Sculpted Dragon Horn with Shadow & Highlight */}
          <path
            d="M27 36 C11 26, 8 9, 20 2 C19 13, 25 19, 35 23 C29 15, 31 7, 39 4 C36 14, 38 21, 43 26 Z"
            fill="#451A03"
            transform="translate(0, 2)"
            opacity="0.55"
          />
          <path
            d="M27 36 C11 26, 8 9, 20 2 C19 13, 25 19, 35 23 C29 15, 31 7, 39 4 C36 14, 38 21, 43 26 Z"
            fill="url(#dc3d-metal)"
            stroke="#FEF08A"
            strokeWidth="1"
          />
          {/* Right 3D Sculpted Dragon Horn */}
          <path
            d="M93 36 C109 26, 112 9, 100 2 C101 13, 95 19, 85 23 C91 15, 89 7, 81 4 C84 14, 82 21, 77 26 Z"
            fill="#451A03"
            transform="translate(0, 2)"
            opacity="0.55"
          />
          <path
            d="M93 36 C109 26, 112 9, 100 2 C101 13, 95 19, 85 23 C91 15, 89 7, 81 4 C84 14, 82 21, 77 26 Z"
            fill="url(#dc3d-metal)"
            stroke="#FEF08A"
            strokeWidth="1"
          />
          {/* Center 3D Sovereign Diadem */}
          <path
            d="M41 24 L49 9 L60 17 L71 9 L79 24 Q60 19 41 24 Z"
            fill="url(#dc3d-rim)"
            stroke="#FEF9C3"
            strokeWidth="1.2"
          />
          {/* 3D Faceted Center Ruby Gem + Specular Shine */}
          <polygon
            points="60,6 66,15 60,24 54,15"
            fill="url(#dc3d-ruby)"
            stroke="#FEF08A"
            strokeWidth="1.3"
          />
          <polygon points="60,8 63,13 60,15 58,12" fill="#FFFFFF" opacity="0.75" />
          {/* Side & Bottom 3D Dragon Claws / Pearls */}
          <circle cx="17" cy="60" r="4.5" fill="url(#dc3d-ruby)" stroke="#FDE047" strokeWidth="1.2" />
          <circle cx="15.8" cy="58.8" r="1.3" fill="#FFFFFF" opacity="0.8" />
          <circle cx="103" cy="60" r="4.5" fill="url(#dc3d-ruby)" stroke="#FDE047" strokeWidth="1.2" />
          <circle cx="101.8" cy="58.8" r="1.3" fill="#FFFFFF" opacity="0.8" />
          <polygon
            points="60,95 66,103 60,111 54,103"
            fill="url(#dc3d-metal)"
            stroke="#FEF9C3"
            strokeWidth="1.1"
          />
        </svg>
      );

    case 'cat-ears':
      return (
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full overflow-visible drop-shadow-[0_4px_10px_rgba(236,72,153,0.65)]"
        >
          <defs>
            <linearGradient id="neko3d-shell" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FCE7F3" />
              <stop offset="35%" stopColor="#F472B6" />
              <stop offset="70%" stopColor="#DB2777" />
              <stop offset="100%" stopColor="#4C1D95" />
            </linearGradient>
            <linearGradient id="neko3d-ear" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#311042" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
            <radialGradient id="neko3d-glow" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="40%" stopColor="#F9A8D4" />
              <stop offset="100%" stopColor="#F43F5E" />
            </radialGradient>
            <radialGradient id="neko3d-bell" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#FEF9C3" />
              <stop offset="45%" stopColor="#FACC15" />
              <stop offset="100%" stopColor="#B45309" />
            </radialGradient>
          </defs>
          {/* 3D Glossy Ring */}
          <circle cx="60" cy="60" r="41.5" fill="none" stroke="url(#neko3d-shell)" strokeWidth="3.2" />
          {/* 3D Headband Arch */}
          <path
            d="M18 56 A43 43 0 0 1 102 56"
            fill="none"
            stroke="url(#neko3d-shell)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          {/* Left 3D Mecha Cat Ear Chassis */}
          <path
            d="M20 40 L11 7 L43 22 Z"
            fill="url(#neko3d-ear)"
            stroke="url(#neko3d-shell)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M23 34 L17 14 L36 23 Z" fill="url(#neko3d-glow)" />
          <path d="M19 16 L24 19 L21 26 Z" fill="#FFFFFF" opacity="0.65" />
          {/* Right 3D Mecha Cat Ear Chassis */}
          <path
            d="M100 40 L109 7 L77 22 Z"
            fill="url(#neko3d-ear)"
            stroke="url(#neko3d-shell)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M97 34 L103 14 L84 23 Z" fill="url(#neko3d-glow)" />
          <path d="M101 16 L96 19 L99 26 Z" fill="#FFFFFF" opacity="0.65" />
          {/* 3D Cushioned Ear Cups with Neon LED Ring */}
          <rect
            x="10"
            y="46"
            width="10"
            height="22"
            rx="5"
            fill="url(#neko3d-shell)"
            stroke="#FDF2F8"
            strokeWidth="1.2"
          />
          <rect x="13" y="50" width="3" height="14" rx="1.5" fill="#22D3EE" />
          <rect
            x="100"
            y="46"
            width="10"
            height="22"
            rx="5"
            fill="url(#neko3d-shell)"
            stroke="#FDF2F8"
            strokeWidth="1.2"
          />
          <rect x="104" y="50" width="3" height="14" rx="1.5" fill="#22D3EE" />
          {/* 3D Golden Neko Bell & Ribbon */}
          <path d="M48 99 L60 95 L72 99 L68 105 L60 101 L52 105 Z" fill="#F43F5E" />
          <circle cx="60" cy="102" r="6.5" fill="url(#neko3d-bell)" stroke="#FEF08A" strokeWidth="1.2" />
          <circle cx="58" cy="99.8" r="1.8" fill="#FFFFFF" opacity="0.85" />
          <circle cx="60" cy="104.5" r="1.4" fill="#451A03" />
        </svg>
      );

    case 'kitsune-ears':
      return (
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full overflow-visible drop-shadow-[0_4px_10px_rgba(244,63,94,0.65)]"
        >
          <defs>
            <linearGradient id="kit3d-fur" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="35%" stopColor="#FFE4E6" />
              <stop offset="75%" stopColor="#FB7185" />
              <stop offset="100%" stopColor="#9F1239" />
            </linearGradient>
            <radialGradient id="kit3d-orb" cx="40%" cy="35%" r="60%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="40%" stopColor="#7DD3FC" />
              <stop offset="80%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </radialGradient>
          </defs>
          {/* 3D Shrine Rope Ring */}
          <circle cx="60" cy="60" r="41.5" fill="none" stroke="#E11D48" strokeWidth="3.2" />
          <circle
            cx="60"
            cy="60"
            r="41.5"
            fill="none"
            stroke="#FDE047"
            strokeWidth="2"
            strokeDasharray="6 8"
          />
          {/* Left 3D Sculpted Fox Ear */}
          <path
            d="M23 39 C12 21, 8 4, 16 1 C27 5, 37 16, 43 26 Z"
            fill="url(#kit3d-fur)"
            stroke="#881337"
            strokeWidth="1.8"
          />
          <path d="M26 33 C19 21, 16 10, 19 8 C26 11, 32 18, 36 25 Z" fill="#F43F5E" opacity="0.85" />
          <path d="M16 4 C19 7, 22 12, 20 16" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          {/* Right 3D Sculpted Fox Ear */}
          <path
            d="M97 39 C108 21, 112 4, 104 1 C93 5, 83 16, 77 26 Z"
            fill="url(#kit3d-fur)"
            stroke="#881337"
            strokeWidth="1.8"
          />
          <path d="M94 33 C101 21, 104 10, 101 8 C94 11, 88 18, 84 25 Z" fill="#F43F5E" opacity="0.85" />
          {/* 3D Floating Kitsune Spirit Orbs */}
          <path
            d="M13 78 C6 69, 12 56, 16 49 C21 58, 25 69, 18 78 Z"
            fill="url(#kit3d-orb)"
            stroke="#E0F2FE"
            strokeWidth="1"
          />
          <circle cx="15" cy="69" r="3" fill="#FFFFFF" opacity="0.8" />
          <path
            d="M107 78 C114 69, 108 56, 104 49 C99 58, 95 69, 102 78 Z"
            fill="url(#kit3d-orb)"
            stroke="#E0F2FE"
            strokeWidth="1"
          />
          <circle cx="105" cy="69" r="3" fill="#FFFFFF" opacity="0.8" />
          {/* Top Kitsune Jewel */}
          <circle cx="60" cy="17" r="5.5" fill="url(#kit3d-orb)" stroke="#FDE047" strokeWidth="1.5" />
          <circle cx="58.3" cy="15.3" r="1.6" fill="#FFFFFF" />
        </svg>
      );

    case 'angel-wings':
      return (
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full overflow-visible drop-shadow-[0_4px_12px_rgba(56,189,248,0.65)]"
        >
          <defs>
            <linearGradient id="ang3d-feather" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="50%" stopColor="#E0F2FE" />
              <stop offset="85%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
            <linearGradient id="ang3d-gold" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="50%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          {/* 3D Celestial Ring */}
          <circle cx="60" cy="60" r="41.5" fill="none" stroke="url(#ang3d-feather)" strokeWidth="3" />
          {/* 3D Double-Layered Halo */}
          <ellipse cx="60" cy="11" rx="24" ry="5.5" fill="none" stroke="#78350F" strokeWidth="4" opacity="0.45" />
          <ellipse cx="60" cy="10" rx="24" ry="5.5" fill="none" stroke="url(#ang3d-gold)" strokeWidth="3.2" />
          {/* Left 3D Layered Wing */}
          <path
            d="M21 54 C2 43, 0 24, 12 17 C14 26, 20 32, 26 35 C8 35, 2 48, 9 59 C15 56, 20 55, 24 56 C9 62, 7 75, 18 81 C22 74, 25 69, 27 64 Z"
            fill="url(#ang3d-feather)"
            stroke="#BAE6FD"
            strokeWidth="1.4"
          />
          {/* Right 3D Layered Wing */}
          <path
            d="M99 54 C118 43, 120 24, 108 17 C106 26, 100 32, 94 35 C112 35, 118 48, 111 59 C105 56, 100 55, 96 56 C111 62, 113 75, 102 81 C98 74, 95 69, 93 64 Z"
            fill="url(#ang3d-feather)"
            stroke="#BAE6FD"
            strokeWidth="1.4"
          />
          {/* Bottom 3D Starburst Gem */}
          <path
            d="M60 93 L63 100 L70 103 L63 106 L60 113 L57 106 L50 103 L57 100 Z"
            fill="url(#ang3d-gold)"
            stroke="#FFFFFF"
            strokeWidth="1"
          />
        </svg>
      );

    case 'lightning-aura':
      return (
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full overflow-visible drop-shadow-[0_0_12px_rgba(168,85,247,0.85)]"
        >
          <defs>
            <linearGradient id="th3d-ring" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F3E8FF" />
              <stop offset="35%" stopColor="#C084FC" />
              <stop offset="70%" stopColor="#9333EA" />
              <stop offset="100%" stopColor="#3B0764" />
            </linearGradient>
            <linearGradient id="th3d-gold" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="40%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          {/* 3D Plasma Ring */}
          <circle cx="60" cy="60" r="42" fill="none" stroke="#3B0764" strokeWidth="5" opacity="0.7" />
          <circle cx="60" cy="60" r="42" fill="none" stroke="url(#th3d-ring)" strokeWidth="3.2" />
          <circle
            cx="60"
            cy="60"
            r="39.5"
            fill="none"
            stroke="#FEF08A"
            strokeWidth="1.2"
            strokeDasharray="10 8"
          />
          {/* Top 3D Thunder God Crown Crest */}
          <polygon
            points="60,2 50,19 58,19 53,31 70,14 62,14"
            fill="url(#th3d-gold)"
            stroke="#9333EA"
            strokeWidth="1.4"
          />
          {/* Left 3D High-Voltage Bolts */}
          <polyline
            points="24,25 11,39 20,43 9,58 19,63 12,79"
            fill="none"
            stroke="#581C87"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="24,25 11,39 20,43 9,58 19,63 12,79"
            fill="none"
            stroke="url(#th3d-gold)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Right 3D High-Voltage Bolts */}
          <polyline
            points="96,25 109,39 100,43 111,58 101,63 108,79"
            fill="none"
            stroke="#581C87"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="96,25 109,39 100,43 111,58 101,63 108,79"
            fill="none"
            stroke="url(#th3d-gold)"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Bottom 3D Electro Core Crystal */}
          <polygon
            points="48,99 60,93 72,99 60,109"
            fill="url(#th3d-ring)"
            stroke="#FEF08A"
            strokeWidth="1.4"
          />
          <polygon points="55,98 60,95 65,98 60,102" fill="#FFFFFF" opacity="0.8" />
        </svg>
      );

    case 'sakura-wreath':
      return (
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full overflow-visible drop-shadow-[0_4px_10px_rgba(244,114,182,0.65)]"
        >
          <defs>
            <radialGradient id="sak3d-petal" cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="50%" stopColor="#FBCFE8" />
              <stop offset="100%" stopColor="#EC4899" />
            </radialGradient>
            <radialGradient id="sak3d-core" cx="40%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#FEF9C3" />
              <stop offset="100%" stopColor="#D97706" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="41.5" fill="none" stroke="#9D174D" strokeWidth="3.5" />
          <circle cx="60" cy="60" r="41.5" fill="none" stroke="#F9A8D4" strokeWidth="2" strokeDasharray="12 5" />
          {/* Top-Left 3D Blossom */}
          <g transform="translate(25, 25)">
            <circle cx="0" cy="-6" r="5" fill="url(#sak3d-petal)" stroke="#BE185D" strokeWidth="0.8" />
            <circle cx="5.5" cy="-1.5" r="5" fill="url(#sak3d-petal)" stroke="#BE185D" strokeWidth="0.8" />
            <circle cx="3.5" cy="5.5" r="5" fill="url(#sak3d-petal)" stroke="#BE185D" strokeWidth="0.8" />
            <circle cx="-3.5" cy="5.5" r="5" fill="url(#sak3d-petal)" stroke="#BE185D" strokeWidth="0.8" />
            <circle cx="-5.5" cy="-1.5" r="5" fill="url(#sak3d-petal)" stroke="#BE185D" strokeWidth="0.8" />
            <circle cx="0" cy="0" r="3" fill="url(#sak3d-core)" />
          </g>
          {/* Top-Right 3D Blossom */}
          <g transform="translate(95, 25)">
            <circle cx="0" cy="-6" r="5" fill="url(#sak3d-petal)" stroke="#BE185D" strokeWidth="0.8" />
            <circle cx="5.5" cy="-1.5" r="5" fill="url(#sak3d-petal)" stroke="#BE185D" strokeWidth="0.8" />
            <circle cx="3.5" cy="5.5" r="5" fill="url(#sak3d-petal)" stroke="#BE185D" strokeWidth="0.8" />
            <circle cx="-3.5" cy="5.5" r="5" fill="url(#sak3d-petal)" stroke="#BE185D" strokeWidth="0.8" />
            <circle cx="-5.5" cy="-1.5" r="5" fill="url(#sak3d-petal)" stroke="#BE185D" strokeWidth="0.8" />
            <circle cx="0" cy="0" r="3" fill="url(#sak3d-core)" />
          </g>
          {/* Bottom Center 3D Blossom */}
          <g transform="translate(60, 102) scale(0.85)">
            <circle cx="0" cy="-6" r="5" fill="url(#sak3d-petal)" stroke="#BE185D" strokeWidth="0.8" />
            <circle cx="5.5" cy="-1.5" r="5" fill="url(#sak3d-petal)" stroke="#BE185D" strokeWidth="0.8" />
            <circle cx="3.5" cy="5.5" r="5" fill="url(#sak3d-petal)" stroke="#BE185D" strokeWidth="0.8" />
            <circle cx="-3.5" cy="5.5" r="5" fill="url(#sak3d-petal)" stroke="#BE185D" strokeWidth="0.8" />
            <circle cx="-5.5" cy="-1.5" r="5" fill="url(#sak3d-petal)" stroke="#BE185D" strokeWidth="0.8" />
            <circle cx="0" cy="0" r="3" fill="url(#sak3d-core)" />
          </g>
        </svg>
      );

    case 'sword-lotus':
      return (
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full overflow-visible drop-shadow-[0_4px_10px_rgba(16,185,129,0.65)]"
        >
          <defs>
            <linearGradient id="sw3d-jade" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ECFDF5" />
              <stop offset="40%" stopColor="#6EE7B7" />
              <stop offset="80%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#064E3B" />
            </linearGradient>
            <linearGradient id="sw3d-hilt" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#B45309" />
              <stop offset="50%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="41.5" fill="none" stroke="url(#sw3d-jade)" strokeWidth="3.2" />
          {/* Left 3D Jade Immortal Sword */}
          <g transform="rotate(-24 20 55)">
            <polygon
              points="15,12 19,2 23,12 21.5,68 16.5,68"
              fill="url(#sw3d-jade)"
              stroke="#ECFDF5"
              strokeWidth="1"
            />
            <line x1="19" y1="5" x2="19" y2="66" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.8" />
            <rect x="12" y="68" width="14" height="3.5" rx="1.5" fill="url(#sw3d-hilt)" />
            <rect x="17.2" y="71.5" width="3.6" height="9" rx="1" fill="#065F46" />
          </g>
          {/* Right 3D Jade Immortal Sword */}
          <g transform="rotate(24 100 55)">
            <polygon
              points="97,12 101,2 105,12 103.5,68 98.5,68"
              fill="url(#sw3d-jade)"
              stroke="#ECFDF5"
              strokeWidth="1"
            />
            <line x1="101" y1="5" x2="101" y2="66" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.8" />
            <rect x="94" y="68" width="14" height="3.5" rx="1.5" fill="url(#sw3d-hilt)" />
            <rect x="99.2" y="71.5" width="3.6" height="9" rx="1" fill="#065F46" />
          </g>
          {/* Bottom 3D Sculpted Jade Lotus */}
          <path d="M44 98 L54 101 L60 108 L48 106 Z" fill="#059669" stroke="#A7F3D0" strokeWidth="0.9" />
          <path d="M76 98 L66 101 L60 108 L72 106 Z" fill="#059669" stroke="#A7F3D0" strokeWidth="0.9" />
          <path
            d="M60 90 L67 101 L60 109 L53 101 Z"
            fill="url(#sw3d-jade)"
            stroke="#FFFFFF"
            strokeWidth="1.2"
          />
        </svg>
      );

    case 'shadow-horns':
      return (
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full overflow-visible drop-shadow-[0_4px_12px_rgba(139,92,246,0.8)]"
        >
          <defs>
            <linearGradient id="sh3d-horn" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#DDD6FE" />
              <stop offset="40%" stopColor="#7C3AED" />
              <stop offset="80%" stopColor="#1E1B4B" />
              <stop offset="100%" stopColor="#090A0F" />
            </linearGradient>
            <radialGradient id="sh3d-gem" cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="45%" stopColor="#C084FC" />
              <stop offset="100%" stopColor="#581C87" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="41.5" fill="none" stroke="url(#sh3d-horn)" strokeWidth="3.5" />
          {/* Left 3D Curved Demon Horn */}
          <path
            d="M29 31 C14 23, 6 6, 19 1 C17 12, 26 20, 39 24 Z"
            fill="url(#sh3d-horn)"
            stroke="#C4B5FD"
            strokeWidth="1.5"
          />
          {/* Right 3D Curved Demon Horn */}
          <path
            d="M91 31 C106 23, 114 6, 101 1 C103 12, 94 20, 81 24 Z"
            fill="url(#sh3d-horn)"
            stroke="#C4B5FD"
            strokeWidth="1.5"
          />
          {/* Top 3D Abyssal Eye Crystal */}
          <polygon
            points="60,5 66,15 60,25 54,15"
            fill="url(#sh3d-gem)"
            stroke="#F3E8FF"
            strokeWidth="1.3"
          />
          <polygon points="60,8 63,13 60,16 58,12" fill="#FFFFFF" opacity="0.8" />
          {/* Bottom 3D Shadow Spikes */}
          <polygon points="45,98 51,109 56,100" fill="url(#sh3d-horn)" stroke="#A855F7" strokeWidth="1" />
          <polygon points="56,99 60,112 64,99" fill="url(#sh3d-gem)" stroke="#F3E8FF" strokeWidth="1" />
          <polygon points="75,98 69,109 64,100" fill="url(#sh3d-horn)" stroke="#A855F7" strokeWidth="1" />
        </svg>
      );

    case 'cyber-visor':
      return (
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full overflow-visible drop-shadow-[0_2px_10px_rgba(6,182,212,0.75)]"
        >
          <defs>
            <linearGradient id="cy3d-armor" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ECFEFF" />
              <stop offset="40%" stopColor="#22D3EE" />
              <stop offset="80%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <circle
            cx="60"
            cy="60"
            r="42"
            fill="none"
            stroke="url(#cy3d-armor)"
            strokeWidth="3.2"
            strokeDasharray="26 6 8 6"
          />
          {/* Top 3D Mecha Visor Shield */}
          <path
            d="M30 25 L45 12 L75 12 L90 25 L79 29 L60 22 L41 29 Z"
            fill="url(#cy3d-armor)"
            stroke="#CFFAFE"
            strokeWidth="1.5"
          />
          <path d="M46 15 L74 15 L68 19 L52 19 Z" fill="#FFFFFF" opacity="0.75" />
          {/* Side 3D Mecha Fins */}
          <polygon
            points="12,54 6,30 18,41 18,68 12,68"
            fill="url(#cy3d-armor)"
            stroke="#CFFAFE"
            strokeWidth="1.1"
          />
          <polygon
            points="108,54 114,30 102,41 102,68 108,68"
            fill="url(#cy3d-armor)"
            stroke="#CFFAFE"
            strokeWidth="1.1"
          />
          {/* Bottom 3D Core Reactor */}
          <rect
            x="49"
            y="97"
            width="22"
            height="7"
            rx="3.5"
            fill="url(#cy3d-armor)"
            stroke="#FFFFFF"
            strokeWidth="1.1"
          />
        </svg>
      );

    case 'frost-crown':
      return (
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full overflow-visible drop-shadow-[0_4px_10px_rgba(103,232,249,0.7)]"
        >
          <defs>
            <linearGradient id="fr3d-ice" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="45%" stopColor="#A5F3FC" />
              <stop offset="80%" stopColor="#06B6D4" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="41.5" fill="none" stroke="url(#fr3d-ice)" strokeWidth="3.2" />
          {/* 3D Faceted Ice Crown Spires */}
          <polygon points="60,1 66,18 60,24 54,18" fill="url(#fr3d-ice)" stroke="#FFFFFF" strokeWidth="1.3" />
          <polygon points="44,8 51,21 46,26 40,18" fill="url(#fr3d-ice)" stroke="#E0F2FE" strokeWidth="1.1" />
          <polygon points="76,8 69,21 74,26 80,18" fill="url(#fr3d-ice)" stroke="#E0F2FE" strokeWidth="1.1" />
          <polygon points="31,18 40,26 35,31 28,25" fill="url(#fr3d-ice)" stroke="#BAE6FD" strokeWidth="1" />
          <polygon points="89,18 80,26 85,31 92,25" fill="url(#fr3d-ice)" stroke="#BAE6FD" strokeWidth="1" />
          {/* Bottom 3D Glacial Diamond */}
          <polygon points="60,94 66,103 60,112 54,103" fill="url(#fr3d-ice)" stroke="#FFFFFF" strokeWidth="1.2" />
        </svg>
      );

    case 'astral-orbit':
    default:
      return (
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full overflow-visible drop-shadow-[0_4px_12px_rgba(129,140,248,0.75)]"
        >
          <defs>
            <linearGradient id="as3d-ring" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#818CF8" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
            <radialGradient id="as3d-star" cx="40%" cy="35%" r="60%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="50%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#D97706" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="41.5" fill="none" stroke="url(#as3d-ring)" strokeWidth="3" />
          {/* 3D Tilted Planetary Ring */}
          <ellipse
            cx="60"
            cy="60"
            rx="51"
            ry="16"
            transform="rotate(-24 60 60)"
            fill="none"
            stroke="url(#as3d-ring)"
            strokeWidth="2.8"
          />
          {/* 3D Star & Orbiting Planets */}
          <path
            d="M60 3 L63 11 L71 14 L63 17 L60 25 L57 17 L49 14 L57 11 Z"
            fill="url(#as3d-star)"
            stroke="#FFFFFF"
            strokeWidth="1"
          />
          <circle cx="15" cy="42" r="4.5" fill="url(#as3d-ring)" stroke="#FFFFFF" strokeWidth="1" />
          <circle cx="105" cy="78" r="4.5" fill="url(#as3d-star)" stroke="#FFFFFF" strokeWidth="1" />
        </svg>
      );
  }
}
