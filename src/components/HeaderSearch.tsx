import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Loader2, Mic, Search, Square, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PredictiveSearchDropdown } from './PredictiveSearchDropdown';
import { useAudioTranscriber } from '../hooks/useAudioTranscriber';
import {
  clearRecentSearches,
  ensureCatalogLoaded,
  fetchCatalogSuggestions,
  getCachedCatalogSnapshot,
  getRecentSearches,
  mergeCatalogItems,
  removeRecentSearch,
  saveRecentSearch,
  searchCatalogLocal,
  type CatalogSearchItem,
} from '../utils/catalogSearch';

interface HeaderSearchProps {
  className?: string;
  placeholder?: string;
  enableGlobalShortcut?: boolean;
  compact?: boolean;
  autoFocus?: boolean;
  dropdownClassName?: string;
}

export function HeaderSearch({
  className = '',
  placeholder = 'Cari Anime, Donghua...',
  enableGlobalShortcut = false,
  compact = false,
  autoFocus = false,
  dropdownClassName,
}: HeaderSearchProps) {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [catalogItems, setCatalogItems] = useState<CatalogSearchItem[]>(() =>
    getCachedCatalogSnapshot()
  );
  const [isLoadingRemote, setIsLoadingRemote] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    getRecentSearches()
  );

  const {
    isRecording: isVoiceRecording,
    isTranscribing: isVoiceTranscribing,
    elapsedSeconds: voiceSeconds,
    error: voiceError,
    clearError: clearVoiceError,
    toggleRecording: toggleVoiceRecording,
  } = useAudioTranscriber({
    mode: 'search',
    maxDurationSeconds: 20,
    onTranscribed: (transcript) => {
      const clean = transcript.trim();
      if (!clean) return;
      setQuery(clean);
      setIsOpen(true);
      setActiveIndex(-1);
      setRecentSearches(saveRecentSearch(clean));
      inputRef.current?.focus();
    },
  });

  // Preload catalog index silently when header mounts so suggestions are instant on first keystroke
  useEffect(() => {
    let active = true;
    const load = () => {
      ensureCatalogLoaded().then((loaded) => {
        if (active && loaded.length > 0) {
          setCatalogItems((prev) => mergeCatalogItems(prev, loaded));
        }
      });
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const idleId = (window as Window & {
        requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback: (id: number) => void;
      }).requestIdleCallback(load, { timeout: 1200 });
      return () => {
        active = false;
        (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(idleId);
      };
    }

    const timer = setTimeout(load, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  // Optional '/' or Ctrl+K / Cmd+K keyboard shortcut to focus header search
  useEffect(() => {
    if (!enableGlobalShortcut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const isCmdK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';
      const isSlash = e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey;
      if (!isCmdK && !isSlash) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        !isCmdK &&
        (tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          target?.isContentEditable)
      ) {
        return;
      }
      if (!inputRef.current || inputRef.current.offsetParent === null) return;
      e.preventDefault();
      inputRef.current.focus();
      setIsOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enableGlobalShortcut]);

  // Close on outside click or focus leaving container
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  // Debounced live catalog search enrichment as user types >= 2 characters
  useEffect(() => {
    const trimmed = query.trim();
    setActiveIndex(-1);

    if (trimmed.length < 2) {
      setIsLoadingRemote(false);
      return;
    }

    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(async () => {
      setIsLoadingRemote(true);
      try {
        const remote = await fetchCatalogSuggestions(trimmed, controller.signal);
        if (active && remote.length > 0) {
          setCatalogItems((prev) => mergeCatalogItems(prev, remote));
        }
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') {
          // Ignore transient search error; local catalog matches still remain visible
        }
      } finally {
        if (active) setIsLoadingRemote(false);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Keep options array aligned with PredictiveSearchDropdown for keyboard navigation
  const navigableItems = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return catalogItems.slice(0, 4);
    return searchCatalogLocal(trimmed, catalogItems, 7);
  }, [query, catalogItems]);

  const handleFocus = () => {
    setIsOpen(true);
    setRecentSearches(getRecentSearches());
    const snap = getCachedCatalogSnapshot();
    if (snap.length > 0) {
      setCatalogItems((prev) => mergeCatalogItems(prev, snap));
    }
    ensureCatalogLoaded().then((loaded) => {
      if (loaded.length > 0) {
        setCatalogItems((prev) => mergeCatalogItems(prev, loaded));
      }
    });
  };

  const navigateToItem = (item: CatalogSearchItem) => {
    const nextRecents = saveRecentSearch(item.title);
    setRecentSearches(nextRecents);
    setIsOpen(false);
    setActiveIndex(-1);
    const epQuery = item.episodeId ? `?ep=${encodeURIComponent(item.episodeId)}` : '';
    navigate(`/detail/${item.type}/${encodeURIComponent(item.id)}${epQuery}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && navigableItems[activeIndex]) {
      navigateToItem(navigableItems[activeIndex]);
      return;
    }
    const trimmed = query.trim();
    if (!trimmed) return;
    setRecentSearches(saveRecentSearch(trimmed));
    setIsOpen(false);
    setActiveIndex(-1);
    navigate(`/catalog?q=${encodeURIComponent(trimmed)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
      inputRef.current?.blur();
      return;
    }

    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }

    if (e.key === 'ArrowDown') {
      if (navigableItems.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % navigableItems.length);
    } else if (e.key === 'ArrowUp') {
      if (navigableItems.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? navigableItems.length - 1 : prev - 1));
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form
        onSubmit={handleSubmit}
        role="search"
        className="relative w-full"
      >
        <Search
          aria-hidden="true"
          className="w-4 h-4 text-slate-400 dark:text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
        />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-activedescendant={
            activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined
          }
          aria-label="Cari judul anime atau donghua"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          placeholder={
            isVoiceRecording
              ? `Merekam suara (${voiceSeconds}d)... tekan Stop`
              : isVoiceTranscribing
              ? 'Mentranskripsi suara...'
              : placeholder
          }
          autoFocus={autoFocus}
          autoComplete="off"
          spellCheck={false}
          className={`w-full ${
            compact ? 'h-10 text-xs rounded-xl' : 'h-12 text-sm rounded-2xl'
          } pl-10 ${
            query ? 'pr-[72px]' : 'pr-11'
          } bg-[#181A20] hover:bg-[#1E2028] focus:bg-[#181A20] border ${
            isVoiceRecording
              ? 'border-rose-500/80 ring-2 ring-rose-500/20'
              : 'border-white/[0.09] focus:border-[#2E90FA] focus:ring-2 focus:ring-[#2E90FA]/20'
          } text-white placeholder-[#9CA3AF] focus:outline-none transition-colors`}
        />
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {query && !isVoiceRecording && (
            <button
              type="button"
              aria-label="Bersihkan pencarian"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setQuery('');
                setActiveIndex(-1);
                inputRef.current?.focus();
              }}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            disabled={isVoiceTranscribing}
            aria-label={
              isVoiceRecording
                ? 'Hentikan rekaman & transkrip pencarian'
                : 'Cari dengan suara (Transkrip Mikrofon)'
            }
            title={
              isVoiceRecording
                ? 'Tekan untuk berhenti & transkrip'
                : 'Cari dengan mikrofon (Transkrip Suara)'
            }
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              clearVoiceError();
              void toggleVoiceRecording();
            }}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isVoiceRecording
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-sm shadow-rose-600/30'
                : isVoiceTranscribing
                ? 'bg-[#2E90FA]/20 text-[#60A5FA]'
                : 'text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            {isVoiceTranscribing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : isVoiceRecording ? (
              <Square className="w-3 h-3 fill-current" />
            ) : (
              <Mic className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </form>

      {voiceError && (
        <div className="mt-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-[11px] text-rose-200 flex items-center justify-between gap-2">
          <span className="truncate">{voiceError}</span>
          <button
            type="button"
            onClick={clearVoiceError}
            aria-label="Tutup pesan suara"
            className="shrink-0 text-rose-300 hover:text-white"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      <PredictiveSearchDropdown
        query={query}
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
          setActiveIndex(-1);
        }}
        items={catalogItems}
        activeIndex={activeIndex}
        onHoverIndex={setActiveIndex}
        isLoadingRemote={isLoadingRemote}
        recentSearches={recentSearches}
        onSelectRecentSearch={(term) => {
          setQuery(term);
          const next = saveRecentSearch(term);
          setRecentSearches(next);
          setIsOpen(false);
          setActiveIndex(-1);
          navigate(`/catalog?q=${encodeURIComponent(term)}`);
        }}
        onRemoveRecentSearch={(term) => {
          setRecentSearches(removeRecentSearch(term));
        }}
        onClearAllRecentSearches={() => {
          clearRecentSearches();
          setRecentSearches([]);
        }}
        onSelectItem={(item) => {
          setRecentSearches(saveRecentSearch(item.title));
        }}
        listboxId={listboxId}
        dropdownClassName={dropdownClassName}
      />
    </div>
  );
}
