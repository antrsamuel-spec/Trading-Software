/** The markets the owner starred in the search (brief item 40). Kept in this browser. */
export const SYMBOL_FAVOURITES_KEY = "symbols.favourite.v1";

export function favouriteMarkets(): string[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(SYMBOL_FAVOURITES_KEY) ?? "[]");
    return Array.isArray(kept) ? kept.filter((c): c is string => typeof c === "string").slice(0, 100) : [];
  } catch { return []; }
}
export function toggleFavouriteMarket(symbol: string): string[] {
  const now = favouriteMarkets(), next = now.includes(symbol) ? now.filter((c) => c !== symbol) : [...now, symbol];
  try { localStorage.setItem(SYMBOL_FAVOURITES_KEY, JSON.stringify(next)); } catch { /* private window: kept for this visit */ }
  return next;
}

/** The starred markets, then the others that were going to be offered. */
export function favouritesFirst<T extends { symbol: string }>(favourites: readonly string[], all: readonly T[], offered: readonly T[]): { favourites: T[]; rest: T[] } {
  const by = new Map(all.map((s) => [s.symbol, s]));
  const starred = favourites.flatMap((c) => by.get(c) ?? []);
  return { favourites: starred, rest: offered.filter((s) => !favourites.includes(s.symbol)) };
}
