import { FAVORITE_BOOKMARKS_CHANGED_EVENT } from './firestoreEpisodeAlerts';

export interface ReleaseReminderItem {
  id: string;
  type: 'anime' | 'donghua' | 'movie';
  title: string;
  poster?: string;
  day?: string;
  createdAt: string;
}

const RELEASE_REMINDERS_KEY = 'zonestream_release_reminders_v1';
export const RELEASE_REMINDERS_CHANGED_EVENT = 'zonestream:release-reminders-changed';

function makeKey(type: string, id: string): string {
  return `${type}:${id}`;
}

export function getReleaseReminders(): ReleaseReminderItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RELEASE_REMINDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function hasReleaseReminder(type: string, id: string): boolean {
  const key = makeKey(type, id);
  return getReleaseReminders().some((r) => makeKey(r.type, r.id) === key);
}

function saveReleaseReminders(items: ReleaseReminderItem[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(RELEASE_REMINDERS_KEY, JSON.stringify(items.slice(0, 120)));
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent(RELEASE_REMINDERS_CHANGED_EVENT, { detail: items }));
  // Re-trigger bookmark/favorite listener so NotificationBell checks alerts right away
  window.dispatchEvent(new CustomEvent(FAVORITE_BOOKMARKS_CHANGED_EVENT));
}

export function toggleReleaseReminder(item: Omit<ReleaseReminderItem, 'createdAt'>): boolean {
  const current = getReleaseReminders();
  const key = makeKey(item.type, item.id);
  const exists = current.some((r) => makeKey(r.type, r.id) === key);
  if (exists) {
    saveReleaseReminders(current.filter((r) => makeKey(r.type, r.id) !== key));
    return false;
  }
  const next: ReleaseReminderItem[] = [
    {
      ...item,
      createdAt: new Date().toISOString(),
    },
    ...current,
  ];
  saveReleaseReminders(next);
  return true;
}

export function removeReleaseReminder(type: string, id: string): void {
  const key = makeKey(type, id);
  const current = getReleaseReminders();
  const next = current.filter((r) => makeKey(r.type, r.id) !== key);
  if (next.length !== current.length) {
    saveReleaseReminders(next);
  }
}
