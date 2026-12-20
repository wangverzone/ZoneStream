import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut as firebaseSignOut,
  type User as FirebaseAuthUser,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { ensureFirestoreUserDoc, syncBookmarkToFirestore } from '../utils/firestoreData';
import { isNativeCapacitorRuntime } from '../utils/apiBase';
import { playSoundEffect } from '../utils/soundEffects';
import { logSessionEvent } from '../utils/sessionLogger';
import {
  acceptClanInvite,
  CLAN_INVITE_RESOLVED_EVENT,
  clearPendingClanInvite,
  getPendingClanInvite,
  type ClanInviteResolveResult,
} from '../utils/clanInvite';
import type {
  UserProfile,
  WatchHistoryItem,
  BookmarkItem,
  EpisodeBookmarkItem,
  WatchHistoryReward,
} from '../types';

const TOKEN_STORAGE_KEY = 'zonestream_session_token_v1';
const LEGACY_TOKEN_KEY = 'donghive_session_token_v1';
const GUEST_STORAGE_KEY = 'zonestream_guest_profile_v1';
const USER_CACHE_KEY = 'zonestream_user_cache_v2';
const LOCAL_SESSION_HISTORY_KEY = 'zonestream_local_session_history_v1';
export const HISTORY_UPDATED_EVENT = 'zonestream:history-updated';

function readStoredToken(): string {
  try {
    const primary = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (primary) return primary;
    const legacy = localStorage.getItem(LEGACY_TOKEN_KEY);
    if (legacy) {
      try {
        localStorage.setItem(TOKEN_STORAGE_KEY, legacy);
      } catch {
        // ignore migration write failure
      }
      return legacy;
    }
    return '';
  } catch {
    return '';
  }
}

function compactUserForStorage(u: UserProfile): UserProfile {
  const safePhoto =
    u.photoUrl && u.photoUrl.startsWith('data:image/') && u.photoUrl.length > 100_000
      ? ''
      : u.photoUrl;
  const safeBanner =
    u.bannerUrl && u.bannerUrl.startsWith('data:image/') && u.bannerUrl.length > 100_000
      ? ''
      : u.bannerUrl;
  return {
    ...u,
    photoUrl: safePhoto,
    bannerUrl: safeBanner,
    watchHistory: Array.isArray(u.watchHistory) ? u.watchHistory.slice(0, 15) : [],
  };
}

function writeCachedUser(u: UserProfile | null) {
  try {
    if (!u) {
      localStorage.removeItem(USER_CACHE_KEY);
    } else {
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(compactUserForStorage(u)));
    }
  } catch {
    // Evict stale cache if localStorage quota is full so token writes never fail
    try {
      localStorage.removeItem(USER_CACHE_KEY);
    } catch {
      // Ignore storage restrictions
    }
  }
}

function readCachedUser(): UserProfile | null {
  try {
    const token = readStoredToken();
    if (!token) return null;
    const raw = localStorage.getItem(USER_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

function safePersistToken(token: string, uid?: string, source = 'auth'): boolean {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    logSessionEvent('token_saved', {
      uid,
      hasJwt: true,
      hasFirebaseUser: Boolean(auth.currentUser),
      detail: { source },
    });
    return true;
  } catch (err) {
    // Recover from QuotaExceededError by clearing non-critical cache entries first
    try {
      localStorage.removeItem(USER_CACHE_KEY);
      localStorage.removeItem(LEGACY_TOKEN_KEY);
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
      logSessionEvent('token_storage_recovered', {
        level: 'warn',
        uid,
        hasJwt: true,
        detail: { source, reason: err instanceof Error ? err.message : 'quota_exceeded' },
      });
      return true;
    } catch (retryErr) {
      logSessionEvent('token_storage_recovered', {
        level: 'error',
        uid,
        hasJwt: false,
        detail: {
          source,
          failed: true,
          error: retryErr instanceof Error ? retryErr.message : String(retryErr),
        },
      });
      return false;
    }
  }
}

function clearStoredTokens(reason: string, uid?: string) {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    localStorage.removeItem(USER_CACHE_KEY);
    localStorage.setItem('zonestream_is_premium', 'false');
    localStorage.removeItem('donghive_is_premium');
  } catch {
    // ignore storage errors
  }
  logSessionEvent('token_removed', {
    level: reason === 'explicit_logout' ? 'info' : 'warn',
    uid,
    hasJwt: false,
    hasFirebaseUser: Boolean(auth.currentUser),
    detail: { reason },
  });
}

interface AuthContextValue {
  user: UserProfile | null;
  firebaseUser: FirebaseAuthUser | null;
  firebaseAuthReady: boolean;
  isPremium: boolean;
  loading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  profileError: string | null;
  clearProfileError: () => void;
  login: (identifier: string, password: string) => Promise<boolean>;
  loginWithGoogle: () => Promise<boolean>;
  register: (
    username: string,
    email: string,
    name: string,
    password: string,
    code: string
  ) => Promise<boolean>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateProfile: (data: {
    name?: string;
    bio?: string;
    photoUrl?: string;
    bannerUrl?: string;
    activeBorder?: string;
    activeBadge?: string;
    profileTheme?: string;
    profileBgColor?: string;
    statusEmoji?: string;
    newPassword?: string;
  }) => Promise<boolean>;
  toggleFounderAdPreview: () => Promise<boolean>;
  recordWatchHistory: (item: Omit<WatchHistoryItem, 'updatedAt'>) => Promise<WatchHistoryReward>;
  updateWatchProgress: (patch: {
    id: string;
    type: 'anime' | 'donghua' | 'movie';
    episodeId: string;
    title?: string;
    poster?: string;
    episodeTitle?: string;
    episodeNumber?: string;
    progress: number;
    currentTimeSec?: number;
    durationSec?: number;
  }) => void;
  removeLocalHistoryItem: (seriesId: string, type?: string) => void;
  clearLocalHistory: () => void;
  recordWatchDuration: (
    minutes: number,
    meta?: { title?: string }
  ) => Promise<WatchHistoryReward>;
  applyUserSnapshot: (nextUser: UserProfile) => void;
  toggleBookmark: (item: Omit<BookmarkItem, 'addedAt'>) => Promise<boolean>;
  toggleEpisodeBookmark: (item: Omit<EpisodeBookmarkItem, 'addedAt'>) => Promise<boolean>;
  getLocalHistory: () => WatchHistoryItem[];
  getLocalBookmarks: () => BookmarkItem[];
  getLocalEpisodeBookmarks: () => EpisodeBookmarkItem[];
  lastClanInviteResult: ClanInviteResolveResult | null;
  clearLastClanInviteResult: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function clampProgress(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.min(100, Math.max(0, Math.round(val)));
}

function readLocalSessionHistory(): WatchHistoryItem[] {
  try {
    const raw =
      localStorage.getItem(LOCAL_SESSION_HISTORY_KEY) ||
      sessionStorage.getItem(LOCAL_SESSION_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WatchHistoryItem[]) : [];
  } catch {
    return [];
  }
}

function writeLocalSessionHistory(items: WatchHistoryItem[]) {
  const sliced = items.slice(0, 30);
  const serialized = JSON.stringify(sliced);
  try {
    localStorage.setItem(LOCAL_SESSION_HISTORY_KEY, serialized);
  } catch {
    // ignore localStorage quota issues
  }
  try {
    sessionStorage.setItem(LOCAL_SESSION_HISTORY_KEY, serialized);
  } catch {
    // ignore sessionStorage issues
  }
  try {
    window.dispatchEvent(new CustomEvent(HISTORY_UPDATED_EVENT));
  } catch {
    // ignore SSR/event errors
  }
}

function mergeHistoryLists(...lists: Array<WatchHistoryItem[] | undefined>): WatchHistoryItem[] {
  const bySeriesKey = new Map<string, WatchHistoryItem>();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      if (!entry || !entry.id) continue;
      const seriesKey = `${entry.type || 'anime'}:${entry.id}`;
      const existing = bySeriesKey.get(seriesKey);
      if (!existing) {
        bySeriesKey.set(seriesKey, {
          ...entry,
          progress: clampProgress(entry.progress),
        });
        continue;
      }
      const existingTs = new Date(existing.updatedAt || 0).getTime() || 0;
      const nextTs = new Date(entry.updatedAt || 0).getTime() || 0;
      const newer = nextTs >= existingTs ? entry : existing;
      const older = nextTs >= existingTs ? existing : entry;
      const sameEpisode = newer.episodeId === older.episodeId;
      bySeriesKey.set(seriesKey, {
        ...newer,
        poster: newer.poster || older.poster || '',
        progress: sameEpisode
          ? clampProgress(Math.max(newer.progress || 0, older.progress || 0))
          : clampProgress(newer.progress),
        currentTimeSec:
          newer.currentTimeSec ?? (sameEpisode ? older.currentTimeSec : undefined),
        durationSec:
          newer.durationSec ?? (sameEpisode ? older.durationSec : undefined),
      });
    }
  }
  return Array.from(bySeriesKey.values()).sort((a, b) => {
    const ta = new Date(a.updatedAt || 0).getTime() || 0;
    const tb = new Date(b.updatedAt || 0).getTime() || 0;
    return tb - ta;
  });
}

function readGuestData(): {
  history: WatchHistoryItem[];
  bookmarks: BookmarkItem[];
  episodeBookmarks: EpisodeBookmarkItem[];
} {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return { history: [], bookmarks: [], episodeBookmarks: [] };
    const parsed = JSON.parse(raw);
    return {
      history: parsed.history || [],
      bookmarks: parsed.bookmarks || [],
      episodeBookmarks: parsed.episodeBookmarks || [],
    };
  } catch {
    return { history: [], bookmarks: [], episodeBookmarks: [] };
  }
}

function writeGuestData(data: {
  history: WatchHistoryItem[];
  bookmarks: BookmarkItem[];
  episodeBookmarks: EpisodeBookmarkItem[];
}) {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota issues
  }
}

export const AVATAR_BORDER_STYLES: Record<
  string,
  { label: string; ringClass: string; previewColor: string; premiumOnly?: boolean }
> = {
  'dragon-crown': {
    label: 'Sovereign Dragon Crown',
    ringClass: 'ring-1 ring-amber-400/40',
    previewColor: 'from-amber-300 via-yellow-500 to-orange-600',
    premiumOnly: true,
  },
  'cat-ears': {
    label: 'Cyber Neko Headset',
    ringClass: 'ring-1 ring-pink-400/40',
    previewColor: 'from-pink-400 via-rose-500 to-indigo-500',
    premiumOnly: true,
  },
  'kitsune-ears': {
    label: 'Nine-Tail Kitsune Spirit',
    ringClass: 'ring-1 ring-rose-400/40',
    previewColor: 'from-rose-400 via-red-500 to-sky-400',
    premiumOnly: true,
  },
  'angel-wings': {
    label: 'Seraphim Celestial Wings',
    ringClass: 'ring-1 ring-sky-300/40',
    previewColor: 'from-sky-200 via-cyan-300 to-blue-500',
    premiumOnly: true,
  },
  'lightning-aura': {
    label: 'Thunder God Aureole',
    ringClass: 'ring-1 ring-purple-400/40',
    previewColor: 'from-purple-400 via-violet-500 to-amber-300',
    premiumOnly: true,
  },
  'sakura-wreath': {
    label: 'Sakura Blossom Wreath',
    ringClass: 'ring-1 ring-pink-300/40',
    previewColor: 'from-pink-300 via-rose-400 to-pink-600',
    premiumOnly: true,
  },
  'sword-lotus': {
    label: 'Immortal Flying Swords',
    ringClass: 'ring-1 ring-emerald-400/40',
    previewColor: 'from-emerald-300 via-teal-500 to-green-700',
    premiumOnly: true,
  },
  'shadow-horns': {
    label: 'Abyssal Monarch Horns',
    ringClass: 'ring-1 ring-violet-500/40',
    previewColor: 'from-violet-500 via-purple-700 to-slate-900',
    premiumOnly: true,
  },
  'cyber-visor': {
    label: 'Mecha Tactical HUD',
    ringClass: 'ring-1 ring-cyan-400/40',
    previewColor: 'from-cyan-300 via-sky-500 to-blue-700',
    premiumOnly: true,
  },
  'frost-crown': {
    label: 'Glacial Ice Diadem',
    ringClass: 'ring-1 ring-cyan-200/40',
    previewColor: 'from-cyan-100 via-sky-300 to-blue-500',
    premiumOnly: true,
  },
  'astral-orbit': {
    label: 'Cosmic Starlight Orbit',
    ringClass: 'ring-1 ring-indigo-400/40',
    previewColor: 'from-indigo-300 via-violet-500 to-amber-300',
    premiumOnly: true,
  },
  'streak-ember': {
    label: 'Ember Pulse (3d Streak)',
    ringClass: 'ring-1 ring-orange-400/50',
    previewColor: 'from-orange-500 via-amber-400 to-red-600',
    premiumOnly: false,
  },
  'streak-aurora': {
    label: 'Aurora Prism (7d Streak)',
    ringClass: 'ring-1 ring-cyan-400/50',
    previewColor: 'from-cyan-400 via-emerald-400 to-purple-500',
    premiumOnly: false,
  },
  'streak-celestial': {
    label: 'Celestial Orbit (14d Streak)',
    ringClass: 'ring-1 ring-yellow-400/50',
    previewColor: 'from-amber-300 via-yellow-500 to-sky-500',
    premiumOnly: false,
  },
  'streak-eternal': {
    label: 'Eternal Phoenix (30d Streak)',
    ringClass: 'ring-1 ring-rose-500/50',
    previewColor: 'from-rose-500 via-amber-400 to-red-600',
    premiumOnly: false,
  },
  'level-auto': {
    label: 'Auto Skala Level (Bronze → Platinum)',
    ringClass: 'ring-1 ring-[#E84A18]/50',
    previewColor: 'from-amber-600 via-yellow-400 to-cyan-400',
    premiumOnly: false,
  },
  'rank-bronze': {
    label: 'Bronze Vanguard (Lv. 1+)',
    ringClass: 'ring-1 ring-amber-600/50',
    previewColor: 'from-orange-300 via-amber-600 to-amber-900',
    premiumOnly: false,
  },
  'rank-silver': {
    label: 'Silver Sentinel (Lv. 5+)',
    ringClass: 'ring-1 ring-slate-300/50',
    previewColor: 'from-white via-slate-300 to-slate-600',
    premiumOnly: false,
  },
  'rank-gold': {
    label: 'Gold Sovereign (Lv. 15+)',
    ringClass: 'ring-1 ring-yellow-400/55',
    previewColor: 'from-amber-200 via-yellow-400 to-amber-700',
    premiumOnly: false,
  },
  'rank-platinum': {
    label: 'Platinum Paragon (Lv. 30+)',
    ringClass: 'ring-1 ring-cyan-300/60',
    previewColor: 'from-white via-cyan-300 to-indigo-500',
    premiumOnly: false,
  },
  none: {
    label: 'Polos (Tanpa Dekorasi)',
    ringClass: 'ring-1 ring-white/15',
    previewColor: 'from-slate-600 to-slate-800',
  },
  classic: {
    label: 'Auto Skala Level (Bronze → Platinum)',
    ringClass: 'ring-1 ring-[#E84A18]/50',
    previewColor: 'from-amber-600 via-yellow-400 to-cyan-400',
  },
};

export interface ProfileThemeDef {
  id: string;
  label: string;
  desc: string;
  shellClass: string;
  bannerGradientOverlay: string;
  cardClass: string;
  accentTextClass: string;
  previewSwatch: string;
  premiumOnly?: boolean;
}

export const PROFILE_THEMES: Record<string, ProfileThemeDef> = {
  default: {
    id: 'default',
    label: 'Standar ZoneStream',
    desc: 'Studio sinematik gelap bersih',
    shellClass: '',
    bannerGradientOverlay: 'from-[#F5F7FB] dark:from-[#090A0E] via-[#090A0E]/45 to-black/25',
    cardClass: 'bg-white dark:bg-[#13151C] border-slate-200 dark:border-white/[0.07]',
    accentTextClass: 'text-[#E84A18]',
    previewSwatch: 'from-slate-700 via-slate-800 to-slate-900',
  },
  'sovereign-gold': {
    id: 'sovereign-gold',
    label: 'Sovereign Gold',
    desc: 'Aksen kultivator kaisar emas',
    shellClass: 'bg-gradient-to-b from-amber-500/[0.06] via-transparent to-transparent',
    bannerGradientOverlay: 'from-[#F5F7FB] dark:from-[#090A0E] via-[#120F08]/60 to-black/30',
    cardClass: 'bg-white dark:bg-[#141310] border-amber-500/20 dark:border-amber-500/20',
    accentTextClass: 'text-amber-500 dark:text-amber-400',
    previewSwatch: 'from-amber-400 via-yellow-500 to-orange-600',
    premiumOnly: true,
  },
  'nitro-aurora': {
    id: 'nitro-aurora',
    label: 'Midnight Indigo',
    desc: 'Nuansa indigo & cyan elegan',
    shellClass: 'bg-gradient-to-b from-indigo-500/[0.06] via-transparent to-transparent',
    bannerGradientOverlay: 'from-[#F5F7FB] dark:from-[#090A0E] via-[#0B1020]/60 to-black/30',
    cardClass: 'bg-white dark:bg-[#111522] border-indigo-500/20 dark:border-indigo-400/20',
    accentTextClass: 'text-indigo-500 dark:text-indigo-400',
    previewSwatch: 'from-indigo-500 via-sky-500 to-teal-400',
    premiumOnly: true,
  },
  'cyber-neon': {
    id: 'cyber-neon',
    label: 'Cyber Mecha',
    desc: 'Permukaan biru siber masa depan',
    shellClass: 'bg-gradient-to-b from-cyan-500/[0.06] via-transparent to-transparent',
    bannerGradientOverlay: 'from-[#F5F7FB] dark:from-[#090A0E] via-[#08131C]/60 to-black/30',
    cardClass: 'bg-white dark:bg-[#101720] border-cyan-500/20 dark:border-cyan-400/20',
    accentTextClass: 'text-cyan-500 dark:text-cyan-400',
    previewSwatch: 'from-cyan-400 via-sky-500 to-indigo-600',
    premiumOnly: true,
  },
  'crimson-eclipse': {
    id: 'crimson-eclipse',
    label: 'Crimson Ember',
    desc: 'Aksen merah bara sinematik',
    shellClass: 'bg-gradient-to-b from-rose-500/[0.06] via-transparent to-transparent',
    bannerGradientOverlay: 'from-[#F5F7FB] dark:from-[#090A0E] via-[#170A0E]/60 to-black/30',
    cardClass: 'bg-white dark:bg-[#171115] border-rose-500/20 dark:border-rose-500/20',
    accentTextClass: 'text-rose-500 dark:text-rose-400',
    previewSwatch: 'from-rose-500 via-red-600 to-orange-600',
    premiumOnly: true,
  },
  'abyss-void': {
    id: 'abyss-void',
    label: 'Abyssal Monarch',
    desc: 'Ungu gelap shadow monarch',
    shellClass: 'bg-gradient-to-b from-violet-500/[0.06] via-transparent to-transparent',
    bannerGradientOverlay: 'from-[#F5F7FB] dark:from-[#090A0E] via-[#110B1D]/60 to-black/30',
    cardClass: 'bg-white dark:bg-[#14111D] border-violet-500/20 dark:border-violet-400/20',
    accentTextClass: 'text-violet-500 dark:text-violet-400',
    previewSwatch: 'from-violet-500 via-purple-600 to-slate-900',
    premiumOnly: true,
  },
  'sakura-dream': {
    id: 'sakura-dream',
    label: 'Sakura Twilight',
    desc: 'Sentuhan bunga sakura malam',
    shellClass: 'bg-gradient-to-b from-pink-500/[0.06] via-transparent to-transparent',
    bannerGradientOverlay: 'from-[#F5F7FB] dark:from-[#090A0E] via-[#180C14]/60 to-black/30',
    cardClass: 'bg-white dark:bg-[#181217] border-pink-500/20 dark:border-pink-400/20',
    accentTextClass: 'text-pink-500 dark:text-pink-400',
    previewSwatch: 'from-pink-400 via-rose-500 to-purple-600',
    premiumOnly: true,
  },
  'frost-monarch': {
    id: 'frost-monarch',
    label: 'Glacial Frost',
    desc: 'Biru es glasial tenang',
    shellClass: 'bg-gradient-to-b from-sky-500/[0.06] via-transparent to-transparent',
    bannerGradientOverlay: 'from-[#F5F7FB] dark:from-[#090A0E] via-[#09131E]/60 to-black/30',
    cardClass: 'bg-white dark:bg-[#101620] border-sky-500/20 dark:border-sky-400/20',
    accentTextClass: 'text-sky-500 dark:text-sky-400',
    previewSwatch: 'from-sky-300 via-blue-500 to-indigo-700',
    premiumOnly: true,
  },
  'dragon-jade': {
    id: 'dragon-jade',
    label: 'Immortal Jade',
    desc: 'Hijau giok sekte abadi',
    shellClass: 'bg-gradient-to-b from-emerald-500/[0.06] via-transparent to-transparent',
    bannerGradientOverlay: 'from-[#F5F7FB] dark:from-[#090A0E] via-[#081511]/60 to-black/30',
    cardClass: 'bg-white dark:bg-[#101815] border-emerald-500/20 dark:border-emerald-400/20',
    accentTextClass: 'text-emerald-500 dark:text-emerald-400',
    previewSwatch: 'from-emerald-400 via-teal-500 to-green-800',
    premiumOnly: true,
  },
  'galactic-prism': {
    id: 'galactic-prism',
    label: 'Astral Nebula',
    desc: 'Kosmik bintang gelap',
    shellClass: 'bg-gradient-to-b from-purple-500/[0.06] via-transparent to-transparent',
    bannerGradientOverlay: 'from-[#F5F7FB] dark:from-[#090A0E] via-[#120C1C]/60 to-black/30',
    cardClass: 'bg-white dark:bg-[#14121C] border-purple-500/20 dark:border-purple-400/20',
    accentTextClass: 'text-purple-500 dark:text-purple-400',
    previewSwatch: 'from-indigo-500 via-purple-500 to-pink-500',
    premiumOnly: true,
  },
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<UserProfile | null>(readCachedUser);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseAuthUser | null>(() => auth.currentUser);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [guestData, setGuestData] = useState(readGuestData);
  const [lastClanInviteResult, setLastClanInviteResult] = useState<ClanInviteResolveResult | null>(null);
  const userRef = useRef<UserProfile | null>(user);
  userRef.current = user;
  const resolvingInviteRef = useRef<string | null>(null);
  const lastKnownLevelRef = useRef<{ uid: string; level: number } | null>(null);
  const sessionEpochRef = useRef<number>(0);
  const inFlightSessionRef = useRef<Promise<void> | null>(null);
  const explicitLogoutRef = useRef<boolean>(false);
  const profileMutationSeqRef = useRef<number>(0);
  const inFlightProfileMutationsRef = useRef<number>(0);
  const lastProfileMutationAtRef = useRef<number>(0);

  const setUser = useCallback((next: UserProfile | null) => {
    if (next) {
      const prev = lastKnownLevelRef.current;
      if (
        prev &&
        prev.uid === next.uid &&
        next.role !== 'founder' &&
        typeof next.level === 'number' &&
        next.level > prev.level
      ) {
        playSoundEffect('levelUp');
      }
      lastKnownLevelRef.current = { uid: next.uid, level: Number(next.level) || 1 };
    } else {
      lastKnownLevelRef.current = null;
    }
    setUserState(next);
    writeCachedUser(next);
  }, []);

  const getToken = () => readStoredToken();

  const exchangeFirebaseGoogleIdToken = useCallback(
    async (idToken: string, source = 'google_oauth'): Promise<boolean> => {
      const epochAtStart = sessionEpochRef.current;
      const resp = await fetch('/api/user/firebase-google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setAuthError(json.error || 'Gagal masuk dengan akun Google');
        logSessionEvent('login_google_error', {
          level: 'warn',
          hasJwt: Boolean(readStoredToken()),
          hasFirebaseUser: Boolean(auth.currentUser),
          detail: { source, status: resp.status, error: json.error },
        });
        return false;
      }
      if (epochAtStart !== sessionEpochRef.current && explicitLogoutRef.current) {
        return false;
      }
      explicitLogoutRef.current = false;
      sessionEpochRef.current += 1;
      safePersistToken(json.token, json.user?.uid, source);
      setUser(json.user);
      try {
        localStorage.setItem('zonestream_is_premium', String(Boolean(json.user?.isPremium)));
      } catch {
        // ignore
      }
      logSessionEvent('login_google_success', {
        uid: json.user?.uid,
        hasJwt: true,
        hasFirebaseUser: Boolean(auth.currentUser),
        detail: { source, role: json.user?.role },
      });
      return true;
    },
    [setUser]
  );

  const loadSession = useCallback(async () => {
    if (inFlightProfileMutationsRef.current > 0) {
      return;
    }
    if (inFlightSessionRef.current) {
      return inFlightSessionRef.current;
    }

    const run = (async () => {
      const startedAt = Date.now();
      const epochAtStart = sessionEpochRef.current;
      const mutationSeqAtStart = profileMutationSeqRef.current;
      const token = readStoredToken();
      if (!token) {
        if (epochAtStart === sessionEpochRef.current) {
          setUser(null);
          try {
            localStorage.setItem('zonestream_is_premium', 'false');
          } catch {
            // ignore
          }
          setLoading(false);
        }
        return;
      }

      logSessionEvent('session_restore_start', {
        hasJwt: true,
        hasFirebaseUser: Boolean(auth.currentUser),
        detail: { epoch: epochAtStart },
      });

      try {
        const manualOffline = localStorage.getItem('zonestream_manual_offline_v1') === 'true';
        const meUrl = manualOffline ? '/api/user/me?preserveOffline=1' : '/api/user/me';
        const resp = await fetch(meUrl, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });

        // Guard against stale async completion if user logged in/out or mutated profile while request was in flight
        if (
          epochAtStart !== sessionEpochRef.current ||
          mutationSeqAtStart !== profileMutationSeqRef.current ||
          inFlightProfileMutationsRef.current > 0 ||
          lastProfileMutationAtRef.current > startedAt ||
          readStoredToken() !== token
        ) {
          return;
        }

        if (resp.ok) {
          const json = await resp.json();
          if (
            epochAtStart !== sessionEpochRef.current ||
            mutationSeqAtStart !== profileMutationSeqRef.current ||
            inFlightProfileMutationsRef.current > 0
          ) {
            return;
          }
          if (json.user) {
            setUser(json.user);
            try {
              localStorage.setItem('zonestream_is_premium', String(Boolean(json.user.isPremium)));
            } catch {
              // ignore
            }
            logSessionEvent('session_restore_ok', {
              uid: json.user.uid,
              hasJwt: true,
              hasFirebaseUser: Boolean(auth.currentUser),
            });
          }
          return;
        }

        // Only explicit 401 (expired/invalid JWT) or 403 banned should invalidate a stored session.
        // Never log out on 404/429/500/502/503/504 transient errors!
        if (resp.status === 403) {
          let errJson: any = null;
          try {
            errJson = await resp.json();
          } catch {
            // ignore JSON parse failure
          }
          if (errJson?.banned) {
            const banMsg = errJson.error || 'Akun Anda telah dibanned oleh Founder.';
            sessionEpochRef.current += 1;
            clearStoredTokens('http_403_banned', user?.uid);
            firebaseSignOut(auth).catch(() => {});
            setUser(null);
            setAuthError(banMsg);
            logSessionEvent('session_invalidated_banned', {
              level: 'error',
              hasJwt: false,
              detail: { status: 403, banReason: errJson.banReason || '' },
            });
            return;
          }
        }

        if (resp.status === 401) {
          // If Firebase Auth still has an active Google session, attempt seamless JWT recovery first
          if (auth.currentUser && !explicitLogoutRef.current) {
            try {
              const freshIdToken = await auth.currentUser.getIdToken(true);
              const recovered = await exchangeFirebaseGoogleIdToken(
                freshIdToken,
                'jwt_401_firebase_recovery'
              );
              if (recovered) {
                logSessionEvent('firebase_session_recovered', {
                  hasJwt: true,
                  hasFirebaseUser: true,
                  detail: { trigger: 'http_401' },
                });
                return;
              }
            } catch {
              // Fall through to explicit invalidation if Firebase token refresh also fails
            }
          }

          sessionEpochRef.current += 1;
          clearStoredTokens('http_401_unauthorized', user?.uid);
          firebaseSignOut(auth).catch(() => {});
          setUser(null);
          logSessionEvent('session_invalidated_401', {
            level: 'warn',
            hasJwt: false,
            detail: { status: 401 },
          });
          return;
        }

        // Transient HTTP errors (404/429/500/502/503/504): keep token & active session intact!
        logSessionEvent('session_preserved_on_transient_error', {
          level: 'warn',
          uid: user?.uid,
          hasJwt: true,
          hasFirebaseUser: Boolean(auth.currentUser),
          detail: { status: resp.status },
        });
      } catch (err) {
        // Network error / server restarting: preserve token & cached session
        logSessionEvent('session_preserved_on_transient_error', {
          level: 'warn',
          uid: user?.uid,
          hasJwt: Boolean(readStoredToken()),
          hasFirebaseUser: Boolean(auth.currentUser),
          detail: { error: err instanceof Error ? err.message : 'network_error' },
        });
      } finally {
        setLoading(false);
      }
    })();

    inFlightSessionRef.current = run;
    try {
      await run;
    } finally {
      if (inFlightSessionRef.current === run) {
        inFlightSessionRef.current = null;
      }
    }
  }, [setUser, exchangeFirebaseGoogleIdToken, user?.uid]);

  useEffect(() => {
    let active = true;
    const initialToken = readStoredToken();
    const initialCached = readCachedUser();

    logSessionEvent('session_init', {
      uid: initialCached?.uid,
      hasJwt: Boolean(initialToken),
      hasFirebaseUser: Boolean(auth.currentUser),
      detail: { hasCachedProfile: Boolean(initialCached) },
    });

    void (async () => {
      try {
        const redirectResult = await getRedirectResult(auth);
        if (active && redirectResult?.user) {
          logSessionEvent('firebase_redirect_result', {
            hasJwt: Boolean(readStoredToken()),
            hasFirebaseUser: true,
            detail: { email: redirectResult.user.email },
          });
          const idToken = await redirectResult.user.getIdToken();
          await exchangeFirebaseGoogleIdToken(idToken, 'google_redirect_result');
          setLoading(false);
          return;
        }
      } catch (err: any) {
        const msg = String(err?.code || err?.message || '');
        logSessionEvent('login_google_error', {
          level: 'warn',
          detail: { source: 'getRedirectResult', code: msg },
        });
        if (msg.includes('unauthorized-domain')) {
          setAuthError(
            'Domain belum terdaftar di Firebase Authorized Domains (tambahkan domain ini di Firebase Console -> Authentication -> Settings).'
          );
        }
      }
      if (active) {
        await loadSession();
      }
    })();

    // Monitor Firebase Auth state cleanly: recover Google sessions if JWT is missing,
    // sync verified Google profile to Firestore, and NEVER wipe Email/Password JWT sessions when fbUser is null.
    const unsubscribeAuth = onAuthStateChanged(auth, (fbUser) => {
      if (!active) return;
      setFirebaseUser(fbUser);
      setFirebaseAuthReady(true);
      const currentJwt = readStoredToken();
      logSessionEvent('firebase_auth_state_changed', {
        hasJwt: Boolean(currentJwt),
        hasFirebaseUser: Boolean(fbUser),
        detail: {
          fbUid: fbUser?.uid || null,
          fbEmail: fbUser?.email || null,
          explicitLogout: explicitLogoutRef.current,
        },
      });

      if (fbUser && fbUser.emailVerified) {
        void ensureFirestoreUserDoc(userRef.current).catch((err) => {
          console.warn('[Firestore Profile Sync]', err);
        });
      }

      if (fbUser && !currentJwt && !explicitLogoutRef.current) {
        void (async () => {
          try {
            const idToken = await fbUser.getIdToken();
            if (!active || readStoredToken() || explicitLogoutRef.current) return;
            const ok = await exchangeFirebaseGoogleIdToken(idToken, 'onAuthStateChanged_recovery');
            if (ok) {
              logSessionEvent('firebase_session_recovered', {
                hasJwt: true,
                hasFirebaseUser: true,
                detail: { trigger: 'onAuthStateChanged' },
              });
            }
          } catch {
            // ignore silent recovery errors
          } finally {
            if (active) setLoading(false);
          }
        })();
      }
    });

    // Cross-tab localStorage synchronization
    const onStorageChange = (e: StorageEvent) => {
      if (e.key !== TOKEN_STORAGE_KEY) return;
      logSessionEvent('cross_tab_storage_sync', {
        hasJwt: Boolean(e.newValue),
        detail: { hadOldValue: Boolean(e.oldValue), hasNewValue: Boolean(e.newValue) },
      });
      if (!e.newValue) {
        sessionEpochRef.current += 1;
        setUser(null);
      } else if (e.newValue !== e.oldValue) {
        sessionEpochRef.current += 1;
        void loadSession();
      }
    };
    window.addEventListener('storage', onStorageChange);

    return () => {
      active = false;
      unsubscribeAuth();
      window.removeEventListener('storage', onStorageChange);
    };
  }, [loadSession, exchangeFirebaseGoogleIdToken, setUser]);

  // Real-time session heartbeat: detect ban / role / VIP changes reliably without aggressive polling
  useEffect(() => {
    if (!user) return;
    const poll = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadSession();
      }
    }, 15_000);
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void loadSession();
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.clearInterval(poll);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [user?.uid, loadSession]);

  // Real-time auto-join clan whenever a pending recruit invite exists and the user becomes authenticated
  useEffect(() => {
    if (!user?.uid) return;
    const pendingCode = getPendingClanInvite();
    if (!pendingCode) return;
    const attemptKey = `${user.uid}:${pendingCode}`;
    if (resolvingInviteRef.current === attemptKey) return;

    const token = readStoredToken();
    if (!token) return;

    resolvingInviteRef.current = attemptKey;
    clearPendingClanInvite();

    void (async () => {
      const result = await acceptClanInvite(pendingCode, token);
      setLastClanInviteResult(result);
      if (result.ok && !result.alreadyMember) {
        playSoundEffect('notification');
      }
      window.dispatchEvent(new CustomEvent(CLAN_INVITE_RESOLVED_EVENT, { detail: result }));
      if (resolvingInviteRef.current === attemptKey) {
        resolvingInviteRef.current = null;
      }
    })();
  }, [user?.uid]);

  const clearAuthError = () => setAuthError(null);
  const clearProfileError = useCallback(() => setProfileError(null), []);
  const clearLastClanInviteResult = useCallback(() => setLastClanInviteResult(null), []);

  const login = async (identifier: string, password: string): Promise<boolean> => {
    setAuthError(null);
    explicitLogoutRef.current = false;
    const cleanIdentifier = String(identifier || '').trim();
    try {
      const resp = await fetch('/api/user/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: cleanIdentifier, password }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setAuthError(json.error || 'Login gagal');
        logSessionEvent('login_password_failed', {
          level: 'warn',
          detail: { status: resp.status, error: json.error },
        });
        return false;
      }
      sessionEpochRef.current += 1;
      safePersistToken(json.token, json.user?.uid, 'login_password');
      setUser(json.user);
      try {
        localStorage.setItem('zonestream_is_premium', String(Boolean(json.user?.isPremium)));
      } catch {
        // ignore
      }
      logSessionEvent('login_password_success', {
        uid: json.user?.uid,
        hasJwt: true,
        detail: { role: json.user?.role },
      });
      return true;
    } catch {
      setAuthError('Tidak dapat terhubung ke server');
      return false;
    }
  };

  const completeGoogleIdTokenSignIn = useCallback(
    async (rawGoogleOrFirebaseToken: string, source: string): Promise<boolean> => {
      let tokenToExchange = rawGoogleOrFirebaseToken;
      try {
        const credential = GoogleAuthProvider.credential(rawGoogleOrFirebaseToken);
        const credResult = await signInWithCredential(auth, credential);
        tokenToExchange = await credResult.user.getIdToken();
      } catch {
        // If rawGoogleOrFirebaseToken is already a Firebase idToken or if backend verifies Google idToken directly
        tokenToExchange = rawGoogleOrFirebaseToken;
      }
      return await exchangeFirebaseGoogleIdToken(tokenToExchange, source);
    },
    [exchangeFirebaseGoogleIdToken]
  );

  const loginWithGoogle = async (): Promise<boolean> => {
    explicitLogoutRef.current = false;
    setAuthError(null);

    const w = window as unknown as {
      ZoneStreamNativeAuth?: { openGoogleAuthSheet?: (url: string) => void };
      __zonestreamReceiveNativeGoogleIdToken?: (idToken: string) => void;
      __zonestreamCancelNativeGoogleAuth?: () => void;
    };

    // 1. Native Android In-App Bottom-Sheet Google Account Picker (Zero external Chrome)
    if (typeof w.ZoneStreamNativeAuth?.openGoogleAuthSheet === 'function') {
      logSessionEvent('login_google_popup_start', {
        hasJwt: Boolean(readStoredToken()),
        hasFirebaseUser: Boolean(auth.currentUser),
        detail: { mode: 'native_apk_sheet' },
      });
      return await new Promise<boolean>((resolve) => {
        let settled = false;
        const finish = (result: boolean) => {
          if (settled) return;
          settled = true;
          delete w.__zonestreamReceiveNativeGoogleIdToken;
          delete w.__zonestreamCancelNativeGoogleAuth;
          resolve(result);
        };

        w.__zonestreamReceiveNativeGoogleIdToken = (googleIdToken: string) => {
          if (!googleIdToken) {
            setAuthError('Token Google tidak ditemukan. Silakan coba lagi.');
            finish(false);
            return;
          }
          void completeGoogleIdTokenSignIn(googleIdToken, 'native_apk_google_sheet').then(
            (ok) => finish(ok),
            () => {
              setAuthError('Gagal memverifikasi akun Google di aplikasi.');
              finish(false);
            }
          );
        };

        w.__zonestreamCancelNativeGoogleAuth = () => {
          finish(false);
        };

        const nonce = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
        const oauthUrl =
          `https://accounts.google.com/o/oauth2/v2/auth` +
          `?client_id=752723113015-dv2p2dkqcs6ugom72ou0amtr7quq6ulb.apps.googleusercontent.com` +
          `&redirect_uri=${encodeURIComponent('https://zonestream-61ffe.firebaseapp.com/__/auth/handler')}` +
          `&response_type=id_token` +
          `&scope=${encodeURIComponent('openid email profile')}` +
          `&nonce=${encodeURIComponent(nonce)}` +
          `&prompt=select_account`;

        try {
          w.ZoneStreamNativeAuth!.openGoogleAuthSheet!(oauthUrl);
        } catch {
          setAuthError('Gagal membuka jendela login Google di aplikasi.');
          finish(false);
        }
      });
    }

    // 2. Standard Web / PWA / Capacitor Fallback with In-App Popup Interception
    let nativeTokenFallbackPromise: Promise<boolean | null> | null = null;
    const cleanupFallback = () => {
      delete w.__zonestreamReceiveNativeGoogleIdToken;
      delete w.__zonestreamCancelNativeGoogleAuth;
    };
    if (isNativeCapacitorRuntime()) {
      nativeTokenFallbackPromise = new Promise<boolean | null>((resolve) => {
        w.__zonestreamReceiveNativeGoogleIdToken = (googleIdToken: string) => {
          cleanupFallback();
          if (!googleIdToken) {
            resolve(false);
            return;
          }
          void completeGoogleIdTokenSignIn(googleIdToken, 'capacitor_popup_intercept').then(
            (ok) => resolve(ok),
            () => resolve(false)
          );
        };
        w.__zonestreamCancelNativeGoogleAuth = () => {
          cleanupFallback();
          resolve(false);
        };
      });
    }

    // Trigger signInWithPopup synchronously before any React state update so the browser preserves user activation
    const popupPromise = signInWithPopup(auth, googleProvider);
    logSessionEvent('login_google_popup_start', {
      hasJwt: Boolean(readStoredToken()),
      hasFirebaseUser: Boolean(auth.currentUser),
    });
    try {
      const popupRace = popupPromise.then(async (result) => {
        const idToken = await result.user.getIdToken();
        return await exchangeFirebaseGoogleIdToken(idToken, 'google_popup');
      });

      if (nativeTokenFallbackPromise) {
        const raced = await Promise.race([
          popupRace,
          nativeTokenFallbackPromise.then((res) => (res === null ? popupRace : res)),
        ]);
        cleanupFallback();
        return Boolean(raced);
      }

      return await popupRace;
    } catch (err: any) {
      cleanupFallback();
      const msg = String(err?.code || err?.message || '');
      logSessionEvent('login_google_error', {
        level: 'warn',
        detail: { source: 'google_popup', code: msg },
      });
      if (msg.includes('popup-blocked') || msg.includes('cancelled-popup-request')) {
        // IMPORTANT: Never call signInWithRedirect inside Capacitor Android APK because
        // Capacitor intercepts external redirects and opens Chrome on localhost!
        if (isNativeCapacitorRuntime()) {
          setAuthError(
            'Silakan perbarui ZoneStream.apk ke versi rilis terbaru dari GitHub Releases agar Login Google berjalan langsung di dalam aplikasi (tanpa dialihkan ke Chrome), atau masuk dengan Email/Username & Password.'
          );
          return false;
        }
        try {
          await signInWithRedirect(auth, googleProvider);
          return false;
        } catch {
          setAuthError(
            'Pop-up diblokir oleh browser. Izinkan pop-up untuk situs ini di ikon kanan atas address bar atau gunakan Email & Password.'
          );
          return false;
        }
      } else if (msg.includes('popup-closed-by-user')) {
        setAuthError('Jendela login Google ditutup sebelum selesai.');
      } else if (msg.includes('unauthorized-domain')) {
        setAuthError(
          'Domain belum terdaftar di Firebase Authorized Domains (tambahkan domain ini di Firebase Console -> Authentication -> Settings).'
        );
      } else {
        setAuthError('Login Google gagal diproses. Pastikan popup diizinkan atau gunakan Email & Password.');
      }
      return false;
    }
  };

  const register = async (
    username: string,
    email: string,
    name: string,
    password: string,
    code: string
  ): Promise<boolean> => {
    setAuthError(null);
    explicitLogoutRef.current = false;
    try {
      const resp = await fetch('/api/user/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, name, password, code }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setAuthError(json.error || 'Pendaftaran gagal');
        return false;
      }
      sessionEpochRef.current += 1;
      safePersistToken(json.token, json.user?.uid, 'register');
      setUser(json.user);
      try {
        localStorage.setItem('zonestream_is_premium', String(Boolean(json.user?.isPremium)));
      } catch {
        // ignore
      }
      logSessionEvent('register_success', {
        uid: json.user?.uid,
        hasJwt: true,
      });
      return true;
    } catch {
      setAuthError('Tidak dapat terhubung ke server');
      return false;
    }
  };

  const logout = () => {
    const prevUid = user?.uid;
    explicitLogoutRef.current = true;
    sessionEpochRef.current += 1;
    clearStoredTokens('explicit_logout', prevUid);
    firebaseSignOut(auth).catch(() => {});
    setUser(null);
    logSessionEvent('explicit_logout', {
      uid: prevUid,
      hasJwt: false,
      hasFirebaseUser: false,
    });
  };

  const updateProfile = async (data: {
    name?: string;
    bio?: string;
    photoUrl?: string;
    bannerUrl?: string;
    activeBorder?: string;
    activeBadge?: string;
    profileTheme?: string;
    profileBgColor?: string;
    statusEmoji?: string;
    newPassword?: string;
  }): Promise<boolean> => {
    const token = getToken();
    if (!token) {
      setProfileError('Sesi login tidak ditemukan. Silakan masuk ulang terlebih dahulu.');
      return false;
    }

    const mySeq = ++profileMutationSeqRef.current;
    inFlightProfileMutationsRef.current += 1;
    sessionEpochRef.current += 1;
    lastProfileMutationAtRef.current = Date.now();
    setProfileError(null);

    const prevUserSnapshot = userRef.current;

    // Optimistically update local state & cache immediately so UI reacts cleanly
    setUserState((prev) => {
      if (!prev) return prev;
      const optimistic: UserProfile = {
        ...prev,
        ...(typeof data.name === 'string' ? { name: data.name } : {}),
        ...(typeof data.bio === 'string' ? { bio: data.bio } : {}),
        ...(typeof data.photoUrl === 'string' ? { photoUrl: data.photoUrl } : {}),
        ...(typeof data.bannerUrl === 'string' ? { bannerUrl: data.bannerUrl } : {}),
        ...(typeof data.activeBorder === 'string' ? { activeBorder: data.activeBorder } : {}),
        ...(typeof data.activeBadge === 'string' ? { activeBadge: data.activeBadge } : {}),
        ...(typeof data.profileTheme === 'string' ? { profileTheme: data.profileTheme } : {}),
        ...(typeof data.profileBgColor === 'string'
          ? { profileBgColor: data.profileBgColor }
          : {}),
        ...(typeof data.statusEmoji === 'string' ? { statusEmoji: data.statusEmoji } : {}),
      };
      writeCachedUser(optimistic);
      return optimistic;
    });

    try {
      const resp = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      const json = await resp.json().catch(() => ({}));
      lastProfileMutationAtRef.current = Date.now();
      sessionEpochRef.current += 1;

      if (resp.ok && json.user) {
        if (mySeq === profileMutationSeqRef.current) {
          setUser(json.user);
          setProfileError(null);
        }
        return true;
      }

      const errMsg =
        (typeof json?.error === 'string' && json.error.trim()) ||
        `Gagal menyimpan perubahan profil (HTTP ${resp.status}).`;
      setProfileError(errMsg);
      if (mySeq === profileMutationSeqRef.current && prevUserSnapshot) {
        setUser(prevUserSnapshot);
      }
      return false;
    } catch {
      lastProfileMutationAtRef.current = Date.now();
      setProfileError('Gagal terhubung ke server untuk menyimpan perubahan profil.');
      if (mySeq === profileMutationSeqRef.current && prevUserSnapshot) {
        setUser(prevUserSnapshot);
      }
      return false;
    } finally {
      inFlightProfileMutationsRef.current = Math.max(0, inFlightProfileMutationsRef.current - 1);
    }
  };

  const toggleFounderAdPreview = async (): Promise<boolean> => {
    const token = getToken();
    if (!token) return false;
    try {
      const resp = await fetch('/api/user/toggle-ad-preview', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await resp.json();
      if (resp.ok && json.user) {
        setUser(json.user);
        localStorage.setItem('zonestream_is_premium', String(Boolean(json.user.isPremium)));
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const [localSessionHistory, setLocalSessionHistory] = useState<WatchHistoryItem[]>(
    readLocalSessionHistory
  );

  const upsertLocalHistoryState = useCallback(
    (entry: WatchHistoryItem) => {
      setLocalSessionHistory((prev) => {
        const filtered = prev.filter(
          (h) => !(h.id === entry.id && (h.type || 'anime') === (entry.type || 'anime'))
        );
        const next = [entry, ...filtered].slice(0, 30);
        writeLocalSessionHistory(next);
        return next;
      });
    },
    []
  );

  const recordWatchHistory = async (
    item: Omit<WatchHistoryItem, 'updatedAt'>
  ): Promise<WatchHistoryReward> => {
    const emptyReward: WatchHistoryReward = {
      expGained: 0,
      dailyBonusGained: 0,
      streak: 0,
      levelUp: false,
      newLevel: user?.level || 1,
      isDoubleExp: false,
    };

    const existingSameEp = readLocalSessionHistory().find(
      (h) => h.id === item.id && h.episodeId === item.episodeId
    );
    const initialProgress = clampProgress(
      existingSameEp && existingSameEp.progress > (item.progress || 0)
        ? existingSameEp.progress
        : item.progress || 5
    );
    const localEntry: WatchHistoryItem = {
      ...item,
      progress: Math.max(1, initialProgress),
      currentTimeSec: item.currentTimeSec ?? existingSameEp?.currentTimeSec,
      durationSec: item.durationSec ?? existingSameEp?.durationSec,
      updatedAt: new Date().toISOString(),
    };

    // Always persist immediately in local session history
    upsertLocalHistoryState(localEntry);

    const token = getToken();
    if (token) {
      try {
        const resp = await fetch('/api/user/history', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ ...item, progress: localEntry.progress }),
        });
        const json = await resp.json();
        if (resp.ok && json.user) {
          const latestLocal = readLocalSessionHistory().find(
            (h) => h.id === item.id && h.episodeId === item.episodeId
          );
          const mergedUser: UserProfile = {
            ...json.user,
            watchHistory: mergeHistoryLists(
              latestLocal ? [latestLocal] : [],
              json.user.watchHistory || []
            ),
          };
          setUser(mergedUser);
          return {
            expGained: Number(json.expGained) || 0,
            dailyBonusGained: Number(json.dailyBonusGained) || 0,
            streak: Number(json.streak) || 1,
            longestStreak: Number(json.longestStreak) || Number(json.streak) || 1,
            levelUp: Boolean(json.levelUp),
            newLevel: Number(json.newLevel) || json.user.level || 1,
            coinsGained: Number(json.coinsGained) || 0,
            newCoins: Number(json.newCoins) || json.user.coins || 0,
            isDoubleExp: Boolean(json.isDoubleExp),
            newlyUnlockedFrame: json.newlyUnlockedFrame || null,
          };
        }
      } catch {
        // Fallback to local
      }
    }

    const filtered = guestData.history.filter(
      (h) => !(h.id === item.id && (h.type || 'anime') === (item.type || 'anime'))
    );
    const nextHistory = [localEntry, ...filtered].slice(0, 30);
    const next = { ...guestData, history: nextHistory };
    setGuestData(next);
    writeGuestData(next);
    return emptyReward;
  };

  const updateWatchProgress = useCallback(
    (patch: {
      id: string;
      type: 'anime' | 'donghua' | 'movie';
      episodeId: string;
      title?: string;
      poster?: string;
      episodeTitle?: string;
      episodeNumber?: string;
      progress: number;
      currentTimeSec?: number;
      durationSec?: number;
    }) => {
      const nextProgress = Math.max(1, clampProgress(patch.progress));
      const nowIso = new Date().toISOString();
      const existing = readLocalSessionHistory().find(
        (h) => h.id === patch.id && (h.type || 'anime') === (patch.type || 'anime')
      );
      const updatedEntry: WatchHistoryItem = {
        id: patch.id,
        type: patch.type,
        title: patch.title || existing?.title || 'Video',
        poster: patch.poster || existing?.poster || '',
        episodeId: patch.episodeId,
        episodeTitle:
          patch.episodeTitle || existing?.episodeTitle || `Episode ${patch.episodeNumber || '1'}`,
        episodeNumber: patch.episodeNumber || existing?.episodeNumber || '1',
        progress: nextProgress,
        currentTimeSec: patch.currentTimeSec,
        durationSec: patch.durationSec,
        updatedAt: nowIso,
      };

      upsertLocalHistoryState(updatedEntry);

      setGuestData((prev) => {
        const filtered = prev.history.filter(
          (h) => !(h.id === patch.id && (h.type || 'anime') === (patch.type || 'anime'))
        );
        const next = { ...prev, history: [updatedEntry, ...filtered].slice(0, 30) };
        writeGuestData(next);
        return next;
      });

      setUserState((prev) => {
        if (!prev) return prev;
        const filtered = (prev.watchHistory || []).filter(
          (h) => !(h.id === patch.id && (h.type || 'anime') === (patch.type || 'anime'))
        );
        const nextUser: UserProfile = {
          ...prev,
          watchHistory: [updatedEntry, ...filtered].slice(0, 30),
        };
        writeCachedUser(nextUser);
        return nextUser;
      });
    },
    [upsertLocalHistoryState]
  );

  const removeLocalHistoryItem = useCallback((seriesId: string, mediaType?: string) => {
    const matchTarget = (h: WatchHistoryItem) =>
      h.id === seriesId && (!mediaType || (h.type || 'anime') === mediaType);

    setLocalSessionHistory((prev) => {
      const next = prev.filter((h) => !matchTarget(h));
      writeLocalSessionHistory(next);
      return next;
    });

    setGuestData((prev) => {
      const next = { ...prev, history: prev.history.filter((h) => !matchTarget(h)) };
      writeGuestData(next);
      return next;
    });

    setUserState((prev) => {
      if (!prev) return prev;
      const nextUser: UserProfile = {
        ...prev,
        watchHistory: (prev.watchHistory || []).filter((h) => !matchTarget(h)),
      };
      writeCachedUser(nextUser);
      return nextUser;
    });
  }, []);

  const clearLocalHistory = useCallback(() => {
    setLocalSessionHistory([]);
    writeLocalSessionHistory([]);
    setGuestData((prev) => {
      const next = { ...prev, history: [] };
      writeGuestData(next);
      return next;
    });
    setUserState((prev) => {
      if (!prev) return prev;
      const nextUser: UserProfile = { ...prev, watchHistory: [] };
      writeCachedUser(nextUser);
      return nextUser;
    });
    try {
      window.dispatchEvent(new CustomEvent(HISTORY_UPDATED_EVENT));
    } catch {
      // ignore
    }
  }, []);

  const recordWatchDuration = async (
    minutes: number,
    meta?: { title?: string }
  ): Promise<WatchHistoryReward> => {
    const emptyReward: WatchHistoryReward = {
      expGained: 0,
      dailyBonusGained: 0,
      streak: user?.watchStreak || 1,
      levelUp: false,
      newLevel: user?.level || 1,
      coinsGained: 0,
      newCoins: user?.coins || 0,
      isDoubleExp: false,
    };
    const token = getToken();
    if (!token) return emptyReward;
    try {
      const resp = await fetch('/api/user/watch-duration', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          minutes: Math.max(1, Math.round(minutes || 1)),
          title: meta?.title || 'Anime',
        }),
      });
      const json = await resp.json();
      if (resp.ok && json.user) {
        setUser(json.user);
        return {
          expGained: Number(json.expGained) || 0,
          dailyBonusGained: 0,
          streak: json.user.watchStreak || 1,
          levelUp: Boolean(json.levelUp),
          newLevel: Number(json.newLevel) || json.user.level || 1,
          coinsGained: Number(json.coinsGained) || 0,
          newCoins: Number(json.newCoins) || json.user.coins || 0,
          isDoubleExp: Boolean(json.isDoubleExp),
        };
      }
    } catch {
      // Ignore transient network error
    }
    return emptyReward;
  };

  const applyUserSnapshot = useCallback(
    (nextUser: UserProfile) => {
      if (nextUser && nextUser.uid) {
        setUser(nextUser);
      }
    },
    [setUser]
  );

  const toggleBookmark = async (item: Omit<BookmarkItem, 'addedAt'>): Promise<boolean> => {
    const token = getToken();
    if (token) {
      try {
        const resp = await fetch('/api/user/bookmark', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(item),
        });
        const json = await resp.json();
        if (resp.ok && json.user) {
          setUser(json.user);
          window.dispatchEvent(new CustomEvent('zonestream:bookmarks-changed'));
          void syncBookmarkToFirestore(item, Boolean(json.bookmarked), json.user).catch((err) => {
            console.warn('[Firestore Bookmark Sync]', err);
          });
          return Boolean(json.bookmarked);
        }
      } catch {
        // Fallback
      }
    }

    const exists = guestData.bookmarks.some(
      (b) => b.id === item.id && b.type === item.type
    );
    const nextBookmarks = exists
      ? guestData.bookmarks.filter((b) => !(b.id === item.id && b.type === item.type))
      : [{ ...item, addedAt: new Date().toISOString() }, ...guestData.bookmarks];
    const next = { ...guestData, bookmarks: nextBookmarks };
    setGuestData(next);
    writeGuestData(next);
    window.dispatchEvent(new CustomEvent('zonestream:bookmarks-changed'));
    return !exists;
  };

  const toggleEpisodeBookmark = async (
    item: Omit<EpisodeBookmarkItem, 'addedAt'>
  ): Promise<boolean> => {
    const token = getToken();
    if (token) {
      try {
        const resp = await fetch('/api/user/episode-bookmark', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(item),
        });
        const json = await resp.json();
        if (resp.ok && json.user) {
          setUser(json.user);
          return Boolean(json.bookmarked);
        }
      } catch {
        // Fallback
      }
    }

    const currentEps = guestData.episodeBookmarks || [];
    const exists = currentEps.some((b) => b.episodeId === item.episodeId);
    const nextEps = exists
      ? currentEps.filter((b) => b.episodeId !== item.episodeId)
      : [{ ...item, addedAt: new Date().toISOString() }, ...currentEps];
    const next = { ...guestData, episodeBookmarks: nextEps };
    setGuestData(next);
    writeGuestData(next);
    return !exists;
  };

  const getLocalHistory = useCallback(() => {
    return mergeHistoryLists(
      localSessionHistory,
      user ? user.watchHistory : guestData.history
    );
  }, [localSessionHistory, user, guestData.history]);
  const getLocalBookmarks = () => (user ? user.bookmarks : guestData.bookmarks);
  const getLocalEpisodeBookmarks = () =>
    user ? user.episodeBookmarks || [] : guestData.episodeBookmarks || [];

  const isPremium = Boolean(user?.isPremium);

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        firebaseAuthReady,
        isPremium,
        loading,
        authError,
        clearAuthError,
        profileError,
        clearProfileError,
        login,
        loginWithGoogle,
        register,
        logout,
        refreshUser: loadSession,
        updateProfile,
        toggleFounderAdPreview,
        recordWatchHistory,
        updateWatchProgress,
        removeLocalHistoryItem,
        clearLocalHistory,
        recordWatchDuration,
        applyUserSnapshot,
        toggleBookmark,
        toggleEpisodeBookmark,
        getLocalHistory,
        getLocalBookmarks,
        getLocalEpisodeBookmarks,
        lastClanInviteResult,
        clearLastClanInviteResult,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
