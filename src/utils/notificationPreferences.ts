export interface NotificationPreferences {
  favoriteEpisodeAlerts: boolean;
  vipExpiryReminder: boolean;
}

const NOTIF_STORAGE_KEY = 'zonestream_notif_prefs_v1';
export const NOTIFICATION_PREFS_UPDATED_EVENT = 'zonestream:notif-prefs-updated';

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  favoriteEpisodeAlerts: true,
  vipExpiryReminder: true,
};

export function loadNotificationPreferences(): NotificationPreferences {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATION_PREFS;
  try {
    const raw = localStorage.getItem(NOTIF_STORAGE_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_PREFS;
    const parsed = JSON.parse(raw) as Partial<NotificationPreferences>;
    return {
      favoriteEpisodeAlerts:
        parsed.favoriteEpisodeAlerts !== undefined
          ? Boolean(parsed.favoriteEpisodeAlerts)
          : DEFAULT_NOTIFICATION_PREFS.favoriteEpisodeAlerts,
      vipExpiryReminder:
        parsed.vipExpiryReminder !== undefined
          ? Boolean(parsed.vipExpiryReminder)
          : DEFAULT_NOTIFICATION_PREFS.vipExpiryReminder,
    };
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export function saveNotificationPreferences(prefs: NotificationPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(prefs));
    window.dispatchEvent(new CustomEvent(NOTIFICATION_PREFS_UPDATED_EVENT, { detail: prefs }));
  } catch {
    // Ignore storage quota errors
  }
}
