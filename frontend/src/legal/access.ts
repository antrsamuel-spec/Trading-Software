/**
 * Who the server thinks you are (local, owner, or public visitor) and the legal settings (D-091).
 * Loaded once at start and again after signing in or out.
 */
import { createContext, useContext } from "react";

import { ACCESS_KEY, api, type AccessInfo, type LegalInfo } from "../api";

export interface LegalState {
  access: AccessInfo | null;
  legal: LegalInfo | null;
  /** Re-read both from the server (after signing in or out). */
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

export function saveAccessCode(code: string): void {
  try { localStorage.setItem(ACCESS_KEY, code.trim()); } catch { /* not remembered in this window */ }
}

export function clearAccessCode(): void {
  try { localStorage.removeItem(ACCESS_KEY); } catch { /* nothing stored */ }
}

/** A public visitor who has not signed in as the owner. */
export function isRestricted(access: AccessInfo | null): boolean {
  return Boolean(access?.remote && !access.owner);
}

export const ACK_KEY = "legal.ack";

/** Every key this site keeps in the browser (listed in Legal → Browser storage). */
export const STORAGE_KEYS = ["appearance.v1", "academy.v1", "academy.guideSide", "research.trials", ACK_KEY, ACCESS_KEY];

export function clearSiteStorage(): void {
  for (const key of STORAGE_KEYS) {
    try { localStorage.removeItem(key); } catch { /* nothing stored */ }
  }
}
