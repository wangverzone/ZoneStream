export type SubtitleFontSize = 'sm' | 'md' | 'lg' | 'xl';
export type SubtitleColor = '#FFFFFF' | '#FDE047' | '#67E8F9' | '#86EFAC';

export interface SubtitleStylePrefs {
  fontSize: SubtitleFontSize;
  color: SubtitleColor;
  bgOpacity: number; // 0 to 85
  bottomOffsetPx: number; // 24 to 110
  dualEnabled: boolean;
  secondaryLang: string; // 'id' | 'en' | 'ja' | 'zh'
}

export type DefaultVideoQuality = 'auto' | '1080p' | '720p';
export type DefaultSubtitleLang = 'id' | 'en';

export interface PlayerPreferences {
  defaultQuality: DefaultVideoQuality;
  defaultSubtitleLang: DefaultSubtitleLang;
  autoSkipIntro: boolean;
  introSkipSeconds: number;
  autoSkipOutro: boolean;
  outroThresholdSeconds: number;
  autoPlayNext: boolean;
  nextEpisodeCountdownSec: number;
  playbackRate: number;
  subtitleStyle: SubtitleStylePrefs;
}

const PREFS_STORAGE_KEY = 'zonestream_player_prefs_v1';

export const DEFAULT_PLAYER_PREFS: PlayerPreferences = {
  defaultQuality: 'auto',
  defaultSubtitleLang: 'id',
  autoSkipIntro: false,
  introSkipSeconds: 85,
  autoSkipOutro: false,
  outroThresholdSeconds: 90,
  autoPlayNext: true,
  nextEpisodeCountdownSec: 8,
  playbackRate: 1,
  subtitleStyle: {
    fontSize: 'md',
    color: '#FFFFFF',
    bgOpacity: 65,
    bottomOffsetPx: 42,
    dualEnabled: false,
    secondaryLang: 'en',
  },
};

export const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;

export const SUBTITLE_FONT_SIZE_MAP: Record<SubtitleFontSize, { label: string; cssPx: string }> = {
  sm: { label: 'Kecil', cssPx: '14px' },
  md: { label: 'Sedang', cssPx: '18px' },
  lg: { label: 'Besar', cssPx: '22px' },
  xl: { label: 'Ekstra', cssPx: '26px' },
};

export const SUBTITLE_COLOR_OPTIONS: Array<{ value: SubtitleColor; label: string }> = [
  { value: '#FFFFFF', label: 'Putih' },
  { value: '#FDE047', label: 'Kuning' },
  { value: '#67E8F9', label: 'Cyan' },
  { value: '#86EFAC', label: 'Hijau' },
];

export function loadPlayerPreferences(): PlayerPreferences {
  if (typeof window === 'undefined') return DEFAULT_PLAYER_PREFS;
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PLAYER_PREFS;
    const parsed = JSON.parse(raw) as Partial<PlayerPreferences>;
    const sub = (parsed?.subtitleStyle || {}) as Partial<SubtitleStylePrefs>;

    const fontSize: SubtitleFontSize =
      sub.fontSize === 'sm' || sub.fontSize === 'md' || sub.fontSize === 'lg' || sub.fontSize === 'xl'
        ? sub.fontSize
        : DEFAULT_PLAYER_PREFS.subtitleStyle.fontSize;

    const color: SubtitleColor =
      sub.color === '#FFFFFF' ||
      sub.color === '#FDE047' ||
      sub.color === '#67E8F9' ||
      sub.color === '#86EFAC'
        ? sub.color
        : DEFAULT_PLAYER_PREFS.subtitleStyle.color;

    const playbackRate =
      typeof parsed.playbackRate === 'number' &&
      PLAYBACK_SPEEDS.includes(parsed.playbackRate as (typeof PLAYBACK_SPEEDS)[number])
        ? parsed.playbackRate
        : 1;

    const defaultQuality: DefaultVideoQuality =
      parsed.defaultQuality === 'auto' ||
      parsed.defaultQuality === '1080p' ||
      parsed.defaultQuality === '720p'
        ? parsed.defaultQuality
        : DEFAULT_PLAYER_PREFS.defaultQuality;

    const defaultSubtitleLang: DefaultSubtitleLang =
      parsed.defaultSubtitleLang === 'id' || parsed.defaultSubtitleLang === 'en'
        ? parsed.defaultSubtitleLang
        : DEFAULT_PLAYER_PREFS.defaultSubtitleLang;

    return {
      defaultQuality,
      defaultSubtitleLang,
      autoSkipIntro: Boolean(parsed.autoSkipIntro),
      introSkipSeconds: Math.min(180, Math.max(15, Number(parsed.introSkipSeconds) || 85)),
      autoSkipOutro: Boolean(parsed.autoSkipOutro),
      outroThresholdSeconds: Math.min(180, Math.max(20, Number(parsed.outroThresholdSeconds) || 90)),
      autoPlayNext: parsed.autoPlayNext !== undefined ? Boolean(parsed.autoPlayNext) : true,
      nextEpisodeCountdownSec: Math.min(
        20,
        Math.max(3, Number(parsed.nextEpisodeCountdownSec) || 8)
      ),
      playbackRate,
      subtitleStyle: {
        fontSize,
        color,
        bgOpacity: Math.min(85, Math.max(0, Number(sub.bgOpacity ?? 65))),
        bottomOffsetPx: Math.min(110, Math.max(20, Number(sub.bottomOffsetPx ?? 42))),
        dualEnabled: Boolean(sub.dualEnabled),
        secondaryLang:
          typeof sub.secondaryLang === 'string' && sub.secondaryLang
            ? sub.secondaryLang
            : DEFAULT_PLAYER_PREFS.subtitleStyle.secondaryLang,
      },
    };
  } catch {
    return DEFAULT_PLAYER_PREFS;
  }
}

export function savePlayerPreferences(prefs: PlayerPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetPlayerPreferences(): PlayerPreferences {
  savePlayerPreferences(DEFAULT_PLAYER_PREFS);
  return DEFAULT_PLAYER_PREFS;
}
