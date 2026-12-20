const AD_PASS_STORAGE_KEY = 'zonestream_ad_pass_until_v1';
export const AD_PASS_DURATION_MS = 30 * 60 * 1000; // 30 minutes
export const AD_PASS_UPDATED_EVENT = 'zonestream:ad-pass-updated';

function readExpiry(): number {
  try {
    const raw = localStorage.getItem(AD_PASS_STORAGE_KEY);
    const ts = Number(raw);
    return Number.isFinite(ts) && ts > 0 ? ts : 0;
  } catch {
    return 0;
  }
}

export function getAdPassRemainingMs(): number {
  const expiry = readExpiry();
  if (!expiry) return 0;
  return Math.max(0, expiry - Date.now());
}

export function isAdPassActive(): boolean {
  return getAdPassRemainingMs() > 0;
}

export function grantAdPass(durationMs: number = AD_PASS_DURATION_MS): number {
  const until = Date.now() + durationMs;
  try {
    localStorage.setItem(AD_PASS_STORAGE_KEY, String(until));
    window.dispatchEvent(new CustomEvent(AD_PASS_UPDATED_EVENT, { detail: { until } }));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
  return until;
}

export function getAdPassRemainingLabel(): string {
  const remainingMs = getAdPassRemainingMs();
  if (remainingMs <= 0) return '';
  const totalSec = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins >= 1) {
    return `${mins}m ${String(secs).padStart(2, '0')}d`;
  }
  return `${secs}d`;
}
