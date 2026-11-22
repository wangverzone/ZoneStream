import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

export type ThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'zonestream_theme_v1';
const THEME_TRANSITION_MS = 360;

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  isTransitioning: boolean;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getInitialTheme(): ThemeMode {
  try {
    const saved =
      localStorage.getItem(THEME_STORAGE_KEY) || localStorage.getItem('donghive_theme_v1');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage read failure
  }
  return 'dark';
}

function applyThemeToDom(next: ThemeMode) {
  const root = document.documentElement;
  if (next === 'dark') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }

  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', next === 'dark' ? '#090A0E' : '#F5F7FB');
  }

  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage write failure
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const cleanupTimerRef = useRef<number | null>(null);
  const transitionIdRef = useRef(0);
  const themeRef = useRef<ThemeMode>(theme);
  themeRef.current = theme;

  // Keep DOM and storage synced on initial mount and any external state update
  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (cleanupTimerRef.current !== null) {
        window.clearTimeout(cleanupTimerRef.current);
      }
      document.documentElement.classList.remove('theme-transitioning', 'theme-vt-active');
    };
  }, []);

  const transitionToTheme = useCallback((next: ThemeMode) => {
    if (next === themeRef.current) return;

    const currentId = ++transitionIdRef.current;

    if (typeof document === 'undefined' || prefersReducedMotion()) {
      applyThemeToDom(next);
      setThemeState(next);
      return;
    }

    if (cleanupTimerRef.current !== null) {
      window.clearTimeout(cleanupTimerRef.current);
      cleanupTimerRef.current = null;
    }

    const root = document.documentElement;

    // Smooth GPU-composited crossfade via View Transitions API when supported
    if (typeof document.startViewTransition === 'function') {
      root.classList.remove('theme-transitioning');
      root.classList.add('theme-vt-active');
      setIsTransitioning(true);

      try {
        const vt = document.startViewTransition(() => {
          flushSync(() => {
            setThemeState(next);
          });
          applyThemeToDom(next);
        });

        vt.finished
          .catch(() => {
            // Ignore AbortError if user toggles rapidly mid-transition
          })
          .finally(() => {
            if (transitionIdRef.current === currentId) {
              root.classList.remove('theme-vt-active');
              setIsTransitioning(false);
            }
          });
        return;
      } catch {
        root.classList.remove('theme-vt-active');
      }
    }

    // Fallback for browsers without View Transitions API: scoped CSS fade + color interpolation
    root.classList.add('theme-transitioning');
    setIsTransitioning(true);

    // Force style flush so initial colors are locked before toggling .dark
    void root.offsetWidth;

    applyThemeToDom(next);
    setThemeState(next);

    cleanupTimerRef.current = window.setTimeout(() => {
      if (transitionIdRef.current === currentId) {
        root.classList.remove('theme-transitioning');
        setIsTransitioning(false);
        cleanupTimerRef.current = null;
      }
    }, THEME_TRANSITION_MS + 40);
  }, []);

  const setTheme = useCallback(
    (next: ThemeMode) => {
      transitionToTheme(next);
    },
    [transitionToTheme]
  );

  const toggleTheme = useCallback(() => {
    transitionToTheme(themeRef.current === 'dark' ? 'light' : 'dark');
  }, [transitionToTheme]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        isTransitioning,
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
