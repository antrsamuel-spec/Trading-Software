/** Which data sources this build may talk to. The sold build ships empty: nothing is asked of a source until its user connects it (D-195). */

export const CONNECTIONS_KEY = "connections.v1";
/** "own": every source is on, as it always was. "empty": the build that is shipped to others, with no source on. */
export const EDITION: "own" | "empty" = typeof __EDITION__ === "string" && __EDITION__ === "empty" ? "empty" : "own";

export interface Provider { id: string; name: string; gives: string; terms: string; hosts: string[] }

export const PROVIDERS: Provider[] = [
  { id: "binance", name: "Binance", gives: "Prices, trades, the order book, funding and open interest of perpetual and dated futures",
    terms: "https://www.binance.com/en/terms", hosts: ["fapi.binance.com", "fstream.binance.com", "data.binance.vision", "data-api.binance.vision"] },
  { id: "deribit", name: "Deribit", gives: "Options: chains, volatility and dealer positioning", terms: "https://www.deribit.com/pages/docs/terms", hosts: ["www.deribit.com"] },
  { id: "coinlore", name: "CoinLore", gives: "Coins in circulation and market value", terms: "https://www.coinlore.com/terms-of-use", hosts: ["api.coinlore.net"] },
  { id: "bluesky", name: "Bluesky", gives: "Headlines", terms: "https://bsky.social/about/support/tos",
    hosts: ["public.api.bsky.app", "jetstream.us-east.bsky.network", "jetstream.us-west.bsky.network"] },
  { id: "public", name: "Public offices", gives: "Economic figures, rates, currencies and positioning reports (BIS, ECB, Frankfurter, BLS, DBnomics, New York Fed, US Treasury, CFTC)",
    terms: "https://data.bis.org/help/legal", hosts: ["stats.bis.org", "data-api.ecb.europa.eu", "api.frankfurter.dev", "api.bls.gov", "api.db.nomics.world", "markets.newyorkfed.org", "api.fiscaldata.treasury.gov", "publicreporting.cftc.gov"] },
  { id: "mood", name: "Mood and attention", gives: "The fear and greed figure and page views", terms: "https://alternative.me/crypto/fear-and-greed-index/", hosts: ["api.alternative.me", "wikimedia.org"] },
  { id: "maps", name: "Maps and ships", gives: "Satellite pictures, earthquakes, straits and ships", terms: "https://nasa-gibs.github.io/gibs-api-docs/",
    hosts: ["gibs.earthdata.nasa.gov", "eonet.gsfc.nasa.gov", "earthquake.usgs.gov", "services9.arcgis.com", "meri.digitraffic.fi", "earth-search.aws.element84.com", "sentinel-cogs.s3.us-west-2.amazonaws.com"] },
];

/** The user's connected sources; anything unreadable counts as none. */
export function cleanConnections(raw: unknown): string[] {
  return Array.isArray(raw) ? PROVIDERS.map((p) => p.id).filter((id) => raw.includes(id)) : [];
}

export function connected(): string[] {
  if (EDITION === "own") return PROVIDERS.map((p) => p.id);
  try { return cleanConnections(JSON.parse(localStorage.getItem(CONNECTIONS_KEY) ?? "null")); } catch { return []; }
}

export const isConnected = (id: string): boolean => connected().includes(id);

export function saveConnections(ids: string[]): void {
  try { localStorage.setItem(CONNECTIONS_KEY, JSON.stringify(cleanConnections(ids))); } catch { /* private window: asked again */ }
}

/** The hosts that may be asked, or null for no restriction. */
export function allowedHosts(ids: readonly string[] = connected()): string[] | null {
  return EDITION === "own" ? null : PROVIDERS.filter((p) => ids.includes(p.id)).flatMap((p) => p.hosts);
}

/**
 * May this address be asked? Refused unless it is the page's own site, this computer, the sign-in service, a connected
 * source or one of the user's own servers. The stored data files the site serves are not handed out by the empty build.
 */
export function mayAsk(address: string, base: string, hosts: readonly string[]): boolean {
  let url: URL;
  try { url = new URL(address, base); } catch { return false; }
  if (url.protocol === "data:" || url.protocol === "blob:") return true;
  if (url.host === new URL(base).host) return !url.pathname.startsWith("/feeds/");
  const name = url.hostname;
  return name === "localhost" || name === "127.0.0.1" || name.endsWith(".supabase.co") || hosts.includes(name);
}
