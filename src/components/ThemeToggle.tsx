import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Ubah ke Mode Terang' : 'Ubah ke Mode Gelap'}
      aria-pressed={isDark}
      title={isDark ? 'Mode Terang' : 'Mode Gelap'}
      className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-xl border transition-colors duration-300 ease-out whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84A18]/60 ${
        compact ? 'min-w-[40px] px-2.5' : 'px-3'
      } bg-white hover:bg-slate-100 border-slate-200 text-slate-700 dark:bg-[#14161E] dark:hover:bg-[#1D202C] dark:border-white/[0.08] dark:text-gray-200`}
    >
      <span className="relative w-4 h-4 flex items-center justify-center overflow-hidden">
        <Sun
          aria-hidden="true"
          className={`w-4 h-4 text-amber-400 absolute transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isDark
              ? 'opacity-100 scale-100 rotate-0'
              : 'opacity-0 scale-75 -rotate-45 pointer-events-none'
          }`}
        />
        <Moon
          aria-hidden="true"
          className={`w-4 h-4 text-[#E84A18] absolute transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            !isDark
              ? 'opacity-100 scale-100 rotate-0'
              : 'opacity-0 scale-75 rotate-45 pointer-events-none'
          }`}
        />
      </span>
      {!compact && (
        <span className="text-xs font-semibold transition-opacity duration-200">
          {isDark ? 'Terang' : 'Gelap'}
        </span>
      )}
    </button>
  );
}
