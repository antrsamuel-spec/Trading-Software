/** Live prices in the top bar (D-107): the markets of the open charts first, then a few large coins. Click one to chart it. */
import { useEffect, useState } from "react";

import type { SymbolInfo } from "../api";
import { pricePrecision } from "../format";
import { priceBoard } from "../live/prices";

const ALWAYS = ["BTC", "ETH", "SOL"];

export function PriceStrip({ charted, symbols, onPick, title }: { charted: string[]; symbols: SymbolInfo[]; onPick: (symbol: string) => void; title: string }) {
  const [, redraw] = useState(0);
  const board = priceBoard();
  const shown = [...new Set([...charted, ...ALWAYS])].map((s) => symbols.find((x) => x.symbol === s)).filter((s): s is SymbolInfo => !!s?.binance_symbol).slice(0, 6);
  const key = shown.map((s) => s.binance_symbol).join();
  useEffect(() => {
    // Wait until the charts have settled: they open their own connections when the layout changes.
    const wait = window.setTimeout(() => board.watch(shown.map((s) => s.binance_symbol!)), 3000);
    let pending = false;
    const off = board.subscribe(() => {
      if (pending) return;
      pending = true;
      window.setTimeout(() => { pending = false; redraw((n) => n + 1); }, 100);
    });
    const tick = window.setInterval(() => redraw((n) => n + 1), 5000);   // shows "not live" when messages stop
    return () => { off(); window.clearInterval(tick); window.clearTimeout(wait); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => board.stop("strip"), [board]);

  // The browser tab shows the first chart's price.
  const first = shown[0] && board.quotes.get(shown[0].binance_symbol!);
  useEffect(() => {
    document.title = first && shown[0] ? `${shown[0].symbol} ${first.price.toFixed(pricePrecision(shown[0].tick_size))} · ${title}` : title;
  });
  useEffect(() => () => { document.title = title; }, [title]);

  const silent = board.silent();
  return (
    <div className={`price-strip${silent ? " silent" : ""}`} id="price-strip" title={silent ? "No live prices at the moment" : "Live from Binance · change over 24 hours"}>
      {shown.map((s) => {
        const q = board.quotes.get(s.binance_symbol!);
        const change = q ? q.price / q.open24h - 1 : null;
        return (
          <button type="button" key={s.symbol} className="price-chip" data-symbol={s.symbol} onClick={() => onPick(s.symbol)}>
            <b>{s.symbol}</b>
            <span className="price">{q ? q.price.toLocaleString("en-US", { minimumFractionDigits: pricePrecision(s.tick_size), maximumFractionDigits: pricePrecision(s.tick_size) }) : "…"}</span>
            {change !== null && <span className={change >= 0 ? "up" : "down"}>{change >= 0 ? "+" : ""}{(change * 100).toFixed(2)}%</span>}
          </button>
        );
      })}
    </div>
  );
}
