/**
 * Legal notices around the app (D-091): first-visit notice, public-view banner, the
 * hypothetical-results line under results, data credits under charts, and footer links.
 */
import { useEffect, useState } from "react";

import { EDITION, isConnected } from "../connections";
import { ACK_KEY, useLegal } from "./access";

/**
 * Shown once per terms version: the essentials, including that this browser will contact Binance,
 * Deribit, Bluesky, CoinLore, public offices, and services for maps, satellite pictures and ships directly (D-094, D-101, D-125, D-126, D-144).
 * Market data loads only after "I understand".
 */
export function FirstVisitNotice({ onAccepted }: { onAccepted: () => void }) {
  const { legal, openLegal } = useLegal();
  const version = legal?.versions.terms ?? null;
  const [ack, setAck] = useState(() => { try { return localStorage.getItem(ACK_KEY); } catch { return null; } });
  const accepted = version !== null && ack === version;
  useEffect(() => { if (accepted) onAccepted(); }, [accepted, onAccepted]);
  if (!legal || accepted) return null;
  const accept = () => {
    try { localStorage.setItem(ACK_KEY, version!); } catch { /* shown again next time */ }
    setAck(version);
  };
  const open = (id: string) => { accept(); openLegal(id); };
  return (
    <div className="lg-modal-backdrop" role="presentation">
      <div className="lg-modal" id="first-visit" role="dialog" aria-modal="true" aria-labelledby="first-visit-title">
        <h2 id="first-visit-title">Before you start</h2>
        <ul>
          <li><b>Research and education only.</b> Nothing here is investment advice or a recommendation to buy or sell anything.</li>
          <li><b>High risk.</b> Leveraged perpetual futures, on coins as well as on stocks and raw materials, can lose more money than you put in; most traders lose money.</li>
          <li><b>Simulated results.</b> Backtests and similar results are hypothetical and made with hindsight. They do not predict anything.</li>
          <li><b>Runs in your browser.</b> All calculations happen on your device. To get prices, your browser connects directly to
            Binance and Deribit, for the number of coins in circulation to CoinLore, for economic figures to the BIS, the European Central Bank, Frankfurter, the New York Fed, DBnomics and the US Bureau of Labor Statistics,
            for headlines to the Bluesky network, and when you open the world map to NASA, the US Geological Survey, the IMF, Fintraffic, Element 84 and Amazon's storage. They receive your IP address. The site's operator stores only your account: email address and password.</li>
        </ul>
        <p className="muted small">
          No cookies, no tracking. By continuing you accept the{" "}
          <button type="button" className="ac-link" onClick={() => open("terms")}>terms of use</button> and confirm you have read the{" "}
          <button type="button" className="ac-link" onClick={() => open("risk")}>risk warning</button> and the{" "}
          <button type="button" className="ac-link" onClick={() => open("privacy")}>privacy policy</button>.
        </p>
        {EDITION === "empty" && <p><b>This app comes without data.</b> Nothing is asked of any data source until you connect it in the next step.</p>}
        <button type="button" className="primary" id="first-visit-ok" onClick={accept}>{EDITION === "empty" ? "I understand" : "I understand, load market data"}</button>
      </div>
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

export const CREDITS: Record<string, string> = {
  binance: "Market data: Binance Vision / Binance, CC BY-NC-SA 4.0, loaded by your browser for your own use",
  deribit: "Options data: Deribit, loaded by your browser for your own use",
};

/** The credit line a data source requires (LG-22). */
export function DataCredit({ source, id }: { source: string; id?: string }) {
  const { openLegal } = useLegal();
  const text = CREDITS[source];
  // The empty build credits nothing that is not connected (D-195).
  if (!text || (EDITION === "empty" && !isConnected(source))) return null;
  // Small charts drop the words around the source's name and licence (styles.css); other places show the whole line.
  const [, lead, name, tail] = /^(.*?: )(.*?)(, loaded.*)$/.exec(text) ?? ["", "", text, ""];
  return (
    <span className="lg-credit" id={id}>
      <span className="lead">{lead}</span>{name}<span className="tail">{tail}</span> ·{" "}
      <button type="button" className="ac-link" onClick={() => openLegal("data-sources")}>sources</button>
    </span>
  );
}

/** The one status bar at the bottom of every page (D-132): notice, legal links, the data credit. */
export function LegalFooter() {
  const { openLegal, legal } = useLegal();
  const name = legal?.operator.name;
  return (
    <footer className="disclaimer muted" id="legal-footer">
      <span className="lg-notice">Research and education only · Not trading advice · No orders can be sent</span>
      <span className="lg-links">
        {[["imprint", "Imprint"], ["terms", "Terms"], ["risk", "Risk"], ["privacy", "Privacy"], ["licences", "Licences"]].map(([id, label]) => (
          <button key={id} type="button" id={`footer-${id}`} onClick={() => openLegal(id!)}>{label}</button>
        ))}
      </span>
      <DataCredit source="binance" id="data-credit" />
      <span>© {new Date().getFullYear()}{name ? ` ${name}` : ""}</span>
    </footer>
  );
}
