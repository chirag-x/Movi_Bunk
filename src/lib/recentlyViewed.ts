const STORAGE_KEY = 'movibunk_recently_viewed';
const MAX_ITEMS = 7;

export function getRecentlyViewedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(movieId: string): void {
  try {
    const existing = getRecentlyViewedIds().filter((id) => id !== movieId);
    const next = [movieId, ...existing].slice(0, MAX_ITEMS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
