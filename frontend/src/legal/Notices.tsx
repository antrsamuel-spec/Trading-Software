/**
 * Legal notices around the app (D-091): first-visit notice, public-view banner, the
 * hypothetical-results line under results, data credits under charts, and footer links.
 */
import { useState } from "react";

import { ACK_KEY, isRestricted, useLegal } from "./access";

/** Shown once per terms version: the three things every visitor must know. */
export function FirstVisitNotice() {
  const { legal, openLegal } = useLegal();
  const version = legal?.versions.terms ?? "1.0";
  const [ack, setAck] = useState(() => { try { return localStorage.getItem(ACK_KEY); } catch { return null; } });
  if (!legal || ack === version) return null;
  const accept = () => {
    try { localStorage.setItem(ACK_KEY, version); } catch { /* shown again next time */ }
    setAck(version);
  };
  const open = (id: string) => { accept(); openLegal(id); };
  return (
    <div className="lg-modal-backdrop" role="presentation">
      <div className="lg-modal" id="first-visit" role="dialog" aria-modal="true" aria-labelledby="first-visit-title">
        <h2 id="first-visit-title">Before you start</h2>
        <ul>
          <li><b>Research and education only.</b> Nothing here is investment advice or a recommendation to buy or sell anything.</li>
          <li><b>High risk.</b> Futures and crypto can lose more money than you put in; most traders lose money.</li>
          <li><b>Simulated results.</b> Backtests and similar results are hypothetical and made with hindsight. They do not predict anything.</li>
        </ul>
        <p className="muted small">
          No accounts, no cookies, no tracking. By continuing you accept the{" "}
          <button type="button" className="ac-link" onClick={() => open("terms")}>terms of use</button> and confirm you have read the{" "}
          <button type="button" className="ac-link" onClick={() => open("risk")}>risk warning</button> and the{" "}
          <button type="button" className="ac-link" onClick={() => open("privacy")}>privacy policy</button>.
        </p>
        <button type="button" className="primary" id="first-visit-ok" onClick={accept}>I understand</button>
      </div>
    </div>
  );
}

/** A slim line on the public site for visitors who are not the owner. */
export function PublicBanner() {
  const { access, openLegal } = useLegal();
  if (!isRestricted(access)) return null;
  return (
    <div className="lg-public" id="public-banner" role="status">
      <b>Public view.</b> Read-only, and market data licensed for the owner's personal use is not shown.{" "}
      <button type="button" className="ac-link" onClick={() => openLegal("data-sources")}>Why?</button>{" · "}
      <button type="button" className="ac-link" onClick={() => openLegal("owner")}>Owner access</button>
    </div>
  );
}

/** Under every set of simulated results. */
export function HypotheticalNotice() {
  const { openLegal } = useLegal();
  return (
    <p className="lg-hypo" data-notice="hypothetical">
      Hypothetical results: simulated on past data with the benefit of hindsight. No real money was traded. Not a forecast and
      not advice.{" "}
      <button type="button" className="ac-link" onClick={() => openLegal("hypothetical")}>Read more</button>
    </p>
  );
}

const CREDITS: Record<string, string> = {
  yfinance: "Prices: Yahoo Finance, for the site owner's personal use",
  "yfinance-contracts": "Prices: Yahoo Finance, for the site owner's personal use",
  databento: "Prices: Databento, licensed to the site owner",
  binance: "Market data: Binance Vision / Binance, CC BY-NC-SA 4.0, non-commercial use",
  deribit: "Options data: Deribit, for the site owner's personal use",
};

/** The credit line a data source requires (LG-22). */
export function DataCredit({ source, id }: { source: string; id?: string }) {
  const { openLegal } = useLegal();
  const text = CREDITS[source];
  if (!text) return null;
  return (
    <span className="lg-credit" id={id}>
      {text} ·{" "}
      <button type="button" className="ac-link" onClick={() => openLegal("data-sources")}>sources</button>
    </span>
  );
}

/** Footer links on every page. */
export function LegalFooter() {
  const { openLegal, legal } = useLegal();
  const name = legal?.operator.name;
  return (
    <footer className="disclaimer muted" id="legal-footer">
      <span>Research and education only · Not trading advice</span>
      <span className="lg-links">
        {[["imprint", "Imprint"], ["terms", "Terms"], ["risk", "Risk"], ["privacy", "Privacy"], ["licences", "Licences"]].map(([id, label]) => (
          <button key={id} type="button" id={`footer-${id}`} onClick={() => openLegal(id!)}>{label}</button>
        ))}
      </span>
      <span>© {new Date().getFullYear()}{name ? ` ${name}` : ""}</span>
    </footer>
  );
}
