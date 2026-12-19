import { useEffect } from 'react';
import { Languages, RotateCcw, Subtitles, X } from 'lucide-react';
import { APP_LANGUAGES } from '../utils/language';
import {
  SUBTITLE_COLOR_OPTIONS,
  SUBTITLE_FONT_SIZE_MAP,
  type PlayerPreferences,
  type SubtitleFontSize,
  type SubtitleStylePrefs,
} from '../utils/playerPreferences';
import { CountryFlagBadge } from './CountryFlag';

interface SubtitleSettingsPanelProps {
  open: boolean;
  onClose: () => void;
  primaryLang: string;
  onChangePrimaryLang: (code: string) => void;
  prefs: PlayerPreferences;
  onUpdatePrefs: (patch: Partial<PlayerPreferences>) => void;
  onUpdateSubtitleStyle: (patch: Partial<SubtitleStylePrefs>) => void;
  onResetDefaults: () => void;
}

export function SubtitleSettingsPanel({
  open,
  onClose,
  primaryLang,
  onChangePrimaryLang,
  prefs,
  onUpdatePrefs,
  onUpdateSubtitleStyle,
  onResetDefaults,
}: SubtitleSettingsPanelProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const { subtitleStyle } = prefs;
  const previewPrimary =
    primaryLang === 'off'
      ? 'Subtitle nonaktif'
      : primaryLang === 'en'
      ? 'No matter how high the heavens, I will walk my own path.'
      : primaryLang === 'ja'
      ? '天がどれほど高くとも、俺は自分の道を進む。'
      : primaryLang === 'zh'
      ? '无论天有多高，我都要走自己的路。'
      : 'Setinggi apa pun langit, aku akan menempuh jalanku sendiri.';

  const previewSecondary =
    subtitleStyle.secondaryLang === 'id'
      ? 'Setinggi apa pun langit, aku akan menempuh jalanku sendiri.'
      : subtitleStyle.secondaryLang === 'ja'
      ? '天がどれほど高くとも、俺は自分の道を進む。'
      : subtitleStyle.secondaryLang === 'zh'
      ? '无论天有多高，我都要走自己的路。'
      : 'No matter how high the heavens, I will walk my own path.';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center md:justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subtitle-settings-title"
    >
      <button
        type="button"
        aria-label="Tutup pengaturan subtitle"
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-sm"
      />

      <div className="relative z-10 w-full md:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl md:rounded-2xl bg-white dark:bg-[#12141C] border-t md:border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden">
        <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-white/20" />
        </div>

        {/* Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E84A18]/12 text-[#E84A18] flex items-center justify-center shrink-0">
              <Subtitles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="subtitle-settings-title"
                className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate"
              >
                Pengaturan Subtitle &amp; Skip Otomatis
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Dual subtitle, gaya teks, posisi layar, dan auto-skip intro/outro
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Subtitle Preview */}
        <div className="relative h-28 bg-gradient-to-b from-[#0C0F18] via-[#1B2233] to-[#0A0C12] border-b border-white/10 overflow-hidden shrink-0">
          <div
            className="absolute inset-x-4 flex flex-col items-center gap-1 text-center pointer-events-none transition-all"
            style={{ bottom: `${Math.min(28, Math.max(8, Math.round(subtitleStyle.bottomOffsetPx / 4)))}px` }}
          >
            <span
              className="px-2.5 py-0.5 rounded-md font-semibold leading-snug max-w-full"
              style={{
                fontSize: SUBTITLE_FONT_SIZE_MAP[subtitleStyle.fontSize].cssPx,
                color: subtitleStyle.color,
                backgroundColor: `rgba(0, 0, 0, ${subtitleStyle.bgOpacity / 100})`,
                textShadow: '0 1px 3px rgba(0,0,0,0.9)',
              }}
            >
              {previewPrimary}
            </span>
            {primaryLang !== 'off' &&
              subtitleStyle.dualEnabled &&
              subtitleStyle.secondaryLang !== primaryLang && (
                <span
                  className="px-2 py-0.5 rounded-md font-medium leading-snug opacity-90 max-w-full"
                  style={{
                    fontSize: `calc(${SUBTITLE_FONT_SIZE_MAP[subtitleStyle.fontSize].cssPx} * 0.82)`,
                    color: '#E2E8F0',
                    backgroundColor: `rgba(0, 0, 0, ${Math.max(20, subtitleStyle.bgOpacity - 10) / 100})`,
                    textShadow: '0 1px 2px rgba(0,0,0,0.9)',
                  }}
                >
                  {previewSecondary}
                </span>
              )}
          </div>
          <span className="absolute top-2 left-3 text-[10px] font-semibold text-white/60">
            Pratinjau Live
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-5 text-xs">
          {/* Primary Language */}
          <section className="space-y-2">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 text-[#E84A18]" />
              <span>Bahasa Subtitle Utama</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {APP_LANGUAGES.map((l) => {
                const active = primaryLang === l.code;
                return (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => onChangePrimaryLang(l.code)}
                    className={`min-h-[40px] px-3 rounded-xl font-bold inline-flex items-center gap-1.5 transition-colors ${
                      active
                        ? 'bg-[#E84A18] text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-[#1A1D28] dark:hover:bg-[#242836] dark:text-slate-200'
                    }`}
                  >
                    <CountryFlagBadge countryCode={l.countryCode} size="xs" />
                    <span className="truncate">{l.subLabel}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => onChangePrimaryLang('off')}
                className={`min-h-[40px] px-3 rounded-xl font-bold transition-colors ${
                  primaryLang === 'off'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-[#1A1D28] dark:hover:bg-[#242836] dark:text-slate-200'
                }`}
              >
                Nonaktifkan
              </button>
            </div>
          </section>

          {/* Dual Subtitle Toggle */}
          <section className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#181B25] border border-slate-200 dark:border-white/[0.07] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">Dual Subtitle (2 Bahasa)</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tampilkan terjemahan kedua tepat di bawah baris utama (direct video)
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={subtitleStyle.dualEnabled}
                onClick={() => onUpdateSubtitleStyle({ dualEnabled: !subtitleStyle.dualEnabled })}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                  subtitleStyle.dualEnabled ? 'bg-[#E84A18]' : 'bg-slate-300 dark:bg-white/15'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    subtitleStyle.dualEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {subtitleStyle.dualEnabled && (
              <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-200/80 dark:border-white/[0.06]">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
                  Baris kedua:
                </span>
                {APP_LANGUAGES.filter((l) => l.code !== primaryLang).map((l) => {
                  const active = subtitleStyle.secondaryLang === l.code;
                  return (
                    <button
                      key={`sec-${l.code}`}
                      type="button"
                      onClick={() => onUpdateSubtitleStyle({ secondaryLang: l.code })}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                        active
                          ? 'bg-[#2E90FA] text-white'
                          : 'bg-white dark:bg-[#12141C] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <CountryFlagBadge countryCode={l.countryCode} size="xs" />
                      <span>{l.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Font Size & Color */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block font-bold text-slate-900 dark:text-white">Ukuran Teks</label>
              <div className="grid grid-cols-4 gap-1">
                {(['sm', 'md', 'lg', 'xl'] as SubtitleFontSize[]).map((sizeKey) => (
                  <button
                    key={sizeKey}
                    type="button"
                    onClick={() => onUpdateSubtitleStyle({ fontSize: sizeKey })}
                    className={`min-h-[38px] rounded-xl font-bold transition-colors ${
                      subtitleStyle.fontSize === sizeKey
                        ? 'bg-[#E84A18] text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-[#1A1D28] dark:text-slate-300'
                    }`}
                  >
                    {SUBTITLE_FONT_SIZE_MAP[sizeKey].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block font-bold text-slate-900 dark:text-white">Warna Teks</label>
              <div className="grid grid-cols-4 gap-1.5">
                {SUBTITLE_COLOR_OPTIONS.map((opt) => {
                  const active = subtitleStyle.color === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onUpdateSubtitleStyle({ color: opt.value })}
                      title={opt.label}
                      className={`min-h-[38px] rounded-xl border flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
                        active
                          ? 'border-[#E84A18] bg-[#E84A18]/10 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1A1D28] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/30"
                        style={{ backgroundColor: opt.value }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Background Opacity & Vertical Position Sliders */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="sub-opacity" className="font-bold text-slate-900 dark:text-white">
                  Latar Belakang
                </label>
                <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                  {subtitleStyle.bgOpacity}%
                </span>
              </div>
              <input
                id="sub-opacity"
                type="range"
                min={0}
                max={85}
                step={5}
                value={subtitleStyle.bgOpacity}
                onChange={(e) => onUpdateSubtitleStyle({ bgOpacity: Number(e.target.value) })}
                className="w-full accent-[#E84A18]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="sub-offset" className="font-bold text-slate-900 dark:text-white">
                  Posisi Vertikal
                </label>
                <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                  {subtitleStyle.bottomOffsetPx}px
                </span>
              </div>
              <input
                id="sub-offset"
                type="range"
                min={20}
                max={110}
                step={4}
                value={subtitleStyle.bottomOffsetPx}
                onChange={(e) => onUpdateSubtitleStyle({ bottomOffsetPx: Number(e.target.value) })}
                className="w-full accent-[#E84A18]"
              />
            </div>
          </section>

          {/* Auto-Skip Intro/Outro & Next Episode Autoplay */}
          <section className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-3">
            <h3 className="font-bold text-slate-900 dark:text-white">
              Otomatisasi Pemutar (Direct Video)
            </h3>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Auto-Skip Intro</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Lewati {prefs.introSkipSeconds} detik pertama episode secara otomatis
                </p>
              </div>
              <input
                type="checkbox"
                checked={prefs.autoSkipIntro}
                onChange={(e) => onUpdatePrefs({ autoSkipIntro: e.target.checked })}
                className="w-4 h-4 accent-[#E84A18] rounded shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Auto-Skip Outro</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Mulai hitung mundur episode berikutnya {prefs.outroThresholdSeconds}d sebelum selesai
                </p>
              </div>
              <input
                type="checkbox"
                checked={prefs.autoSkipOutro}
                onChange={(e) => onUpdatePrefs({ autoSkipOutro: e.target.checked })}
                className="w-4 h-4 accent-[#E84A18] rounded shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
                  Autoplay Episode Berikutnya
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Hitung mundur {prefs.nextEpisodeCountdownSec} detik saat episode berakhir
                </p>
              </div>
              <input
                type="checkbox"
                checked={prefs.autoPlayNext}
                onChange={(e) => onUpdatePrefs({ autoPlayNext: e.target.checked })}
                className="w-4 h-4 accent-[#E84A18] rounded shrink-0"
              />
            </label>
          </section>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#12141C]/95 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onResetDefaults}
            className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Default</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 rounded-xl bg-[#E84A18] hover:bg-[#F35B2B] text-white text-xs font-bold"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
