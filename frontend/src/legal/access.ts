/**
 * The legal settings (D-091). Since D-092 the engine runs in this browser, so there is no server to sign in to.
 * Loaded from the engine once it has started.
 */
import { createContext, useContext } from "react";

import { api, type AccessInfo, type LegalInfo } from "../api";
import { ACCOUNT_KEY } from "../account/auth";
import { stopEngine } from "../engine/client";

export interface LegalState {
  access: AccessInfo | null;
  legal: LegalInfo | null;
  /** Re-read both from the engine. */
  refresh: () => Promise<void>;
  /** Open a legal text in the Legal tab. */
  openLegal: (id: string) => void;
}

export const LegalContext = createContext<LegalState>({ access: null, legal: null, refresh: async () => {}, openLegal: () => {} });

export function useLegal(): LegalState {
  return useContext(LegalContext);
}

export async function loadLegalState(): Promise<{ access: AccessInfo | null; legal: LegalInfo | null }> {
  const [access, legal] = await Promise.all([api.access().catch(() => null), api.legal().catch(() => null)]);
  return { access, legal };
}

export const ACK_KEY = "legal.ack";

/** Every key this site keeps in the browser (listed in Legal → Browser storage). */
export const STORAGE_KEYS = ["appearance.v1", "chart.workspace.v1", "chart.tabs.v1", "stage.v1", "templates.v1", "recorder.v1", "keys.v1", "columns.v1", "zone.v1", "favourites.v1", "news.filter.v1", "symbols.favourite.v1", "connections.v1", "academy.v1", "academy.guideSide", "research.trials", "trials.v1", "news.v1", "chart.drawings.v1", "chart.drawbar.v1", "chart.setups.v1", "alarms.v1", "alerts.v1", "terminal.v1", "terminal.backup.v1", "economy.v1", "options.v1", "risk.v1", "notes.v1", "news.searches.v1", "forward.v1", "forwardrun.v1", "journal.v1", "prop.v1", "errors.v1", "health.v1", "sync.v1", ACK_KEY, ACCOUNT_KEY];

/** Settings, and the engine's database (prices, trades, saved strategies and portfolios, D-092). */
/**
 * Delete everything this site keeps in the browser: settings and the engine's IndexedDB database.
 * The engine is stopped first; while its worker holds the database open the delete would only be
 * "blocked", and the worker could write its files back (F-067). Resolves false if a database could not
 * be deleted within 10 seconds.
 */
export async function clearSiteStorage(): Promise<boolean> {
  stopEngine("Site data cleared. Reload the page to start again.");
  for (const key of STORAGE_KEYS) {
    try { localStorage.removeItem(key); } catch { /* nothing stored */ }
  }
  try {
    const dbs = await indexedDB.databases();
    const results = await Promise.all(dbs.filter((d) => d.name).map((d) => new Promise<boolean>((resolve) => {
      const req = indexedDB.deleteDatabase(d.name!);
      const timer = window.setTimeout(() => resolve(false), 10000);
      req.onsuccess = () => { window.clearTimeout(timer); resolve(true); };
      req.onerror = () => { window.clearTimeout(timer); resolve(false); };
      // onblocked: keep waiting; the stopped worker's connection closes shortly.
    })));
    return results.every(Boolean);
  } catch {
    return true; // this browser cannot list databases: nothing more to delete from here
  }
}
