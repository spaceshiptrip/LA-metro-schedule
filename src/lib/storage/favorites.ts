const storageKey = "la-metro-schedule:favorites";

export function getFavorites(): string[] {
  const stored = window.localStorage.getItem(storageKey);
  return stored ? JSON.parse(stored) : [];
}
