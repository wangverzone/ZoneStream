import { Router } from 'express';
import {
  ANIME_GIF_STICKERS,
  GIFUKAI_ACTION_TO_CATEGORY,
  type AnimeGifCategoryId,
} from '../../src/data/animeGifStickers.ts';

const router = Router();

const GIFUKAI_BASE = 'https://api.gifukai.com/v1';

const FALLBACK_ACTIONS = [
  'hug',
  'pat',
  'kiss',
  'cry',
  'sleep',
  'happy',
  'dance',
  'shock',
  'slap',
  'blush',
  'cuddle',
  'wave',
];

let cachedActions: { actions: string[]; fetchedAt: number } | null = null;

async function fetchGifukaiJson(path: string, timeoutMs = 4500): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${GIFUKAI_BASE}${path}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function getAvailableGifukaiActions(): Promise<string[]> {
  if (cachedActions && Date.now() - cachedActions.fetchedAt < 15 * 60 * 1000) {
    return cachedActions.actions;
  }
  const data = await fetchGifukaiJson('/actions');
  if (data && data.actions && typeof data.actions === 'object') {
    const keys = Object.keys(data.actions).filter((k) => /^[a-z0-9_-]+$/i.test(k));
    if (keys.length > 0) {
      cachedActions = { actions: keys, fetchedAt: Date.now() };
      return keys;
    }
  }
  return FALLBACK_ACTIONS;
}

function getActionsForCategory(category: string, available: string[]): string[] {
  const cleanCat = String(category || 'all').toLowerCase() as AnimeGifCategoryId;
  if (cleanCat === 'all') {
    const preferred = ['hug', 'pat', 'happy', 'shock', 'cry', 'sleep', 'dance', 'slap'];
    return preferred.filter((a) => available.includes(a)).length > 0
      ? preferred.filter((a) => available.includes(a))
      : available.slice(0, 8);
  }
  const matching = available.filter((a) => GIFUKAI_ACTION_TO_CATEGORY[a.toLowerCase()] === cleanCat);
  if (matching.length > 0) return matching;
  const fallbackMap: Record<string, string[]> = {
    happy: ['happy', 'dance', 'smile', 'laugh'],
    sad: ['cry', 'sad', 'pout'],
    hug: ['hug', 'pat', 'kiss', 'cuddle'],
    shock: ['shock', 'surprised', 'stare'],
    angry: ['slap', 'punch', 'angry', 'bonk'],
    sleep: ['sleep', 'yawn', 'sip'],
  };
  return (fallbackMap[cleanCat] || ['hug', 'pat']).filter((a) => available.includes(a));
}

// GET /api/stickers/gifukai/actions
router.get('/gifukai/actions', async (_req, res) => {
  const actions = await getAvailableGifukaiActions();
  return res.json({ ok: true, actions });
});

// GET /api/stickers/gifukai/random?action=hug&category=all&count=8
router.get('/gifukai/random', async (req, res) => {
  const rawAction = String(req.query.action || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
  const category = String(req.query.category || 'all').trim().toLowerCase();
  const count = Math.min(12, Math.max(1, Number(req.query.count || 8)));

  const available = await getAvailableGifukaiActions();
  let actionsPool: string[];
  if (rawAction && available.includes(rawAction)) {
    actionsPool = Array.from({ length: count }, () => rawAction);
  } else {
    const catActions = getActionsForCategory(category, available);
    actionsPool = Array.from({ length: count }, (_, idx) => catActions[idx % catActions.length]);
  }

  interface StickerResultItem {
    id: string;
    anime: string;
    characters: string[];
    sentiments: string[];
    category: string;
    url: string;
    source: 'gifukai';
  }

  const results = await Promise.all(
    actionsPool.map(async (act, idx): Promise<StickerResultItem | null> => {
      const data = await fetchGifukaiJson(`/${encodeURIComponent(act)}`);
      if (!data || !data.url || !/^https:\/\//i.test(String(data.url))) return null;
      return {
        id: `gifukai-${act}-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        anime: String(data.anime || data.anime_name || 'Anime Reaction').trim(),
        characters: [] as string[],
        sentiments: [act],
        category: GIFUKAI_ACTION_TO_CATEGORY[act] || 'happy',
        url: String(data.url).trim(),
        source: 'gifukai' as const,
      };
    })
  );

  const seen = new Set<string>();
  const liveItems: StickerResultItem[] = results.filter(
    (item): item is StickerResultItem => {
      if (!item) return false;
      if (seen.has(item.url)) return false;
      seen.add(item.url);
      return true;
    }
  );

  if (liveItems.length >= 4) {
    return res.json({ ok: true, source: 'live', items: liveItems });
  }

  // Fill remainder from curated archive pool shuffled if network rate-limits
  const fallbackPool = ANIME_GIF_STICKERS.filter(
    (item) => category === 'all' || item.category === category
  );
  const shuffled = [...fallbackPool].sort(() => Math.random() - 0.5);
  for (const item of shuffled) {
    if (liveItems.length >= count) break;
    if (!seen.has(item.url)) {
      seen.add(item.url);
      liveItems.push({
        id: `refresh-${item.id}-${Date.now()}`,
        anime: item.anime,
        characters: item.characters,
        sentiments: item.sentiments,
        category: item.category,
        url: item.url,
        source: 'gifukai',
      });
    }
  }

  return res.json({ ok: true, source: liveItems.length > 0 ? 'hybrid' : 'archive', items: liveItems });
});

export default router;
