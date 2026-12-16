/**
 * Live prices in the top bar (D-107). Nothing is shown twice (D-124): on the Chart tab the charted markets are left
 * out, because their charts show the price; on the Terminal tab there is no strip, because its panels show prices.
 */
import { useEffect, useState } from "react";

import type { SymbolInfo } from "../api";
import { pricePrecision } from "../format";
import { priceBoard } from "../live/prices";

const LARGE = ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE", "ADA"], USUAL = 3;

export function PriceStrip({ charted, place, symbols, onPick, title }: { charted: string[]; place: "chart" | "terminal" | "other"; symbols: SymbolInfo[]; onPick: (symbol: string) => void; title: string }) {
  const [, redraw] = useState(0);
  const board = priceBoard();
  const infos = (list: string[]) => list.map((s) => symbols.find((x) => x.symbol === s)).filter((s): s is SymbolInfo => !!s?.binance_symbol);
  const charts = infos([...new Set(charted)]);
  const shown = place === "chart" ? infos(LARGE.filter((s) => !charted.includes(s))).slice(0, USUAL) : infos([...new Set([...charted, ...LARGE.slice(0, USUAL)])]).slice(0, 6);
  // The first chart's price is in the browser tab.
  const watched = [...new Set([...charts.slice(0, 1), ...shown].map((s) => s.binance_symbol!))];
  const key = watched.join();
  useEffect(() => {
    // Wait until the charts have settled: they open their own connections when the layout changes.
    const wait = window.setTimeout(() => board.watch(watched), 3000);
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

  const top = charts[0] ?? shown[0], first = top && board.quotes.get(top.binance_symbol!);
  useEffect(() => {
    document.title = first && top ? `${top.symbol} ${first.price.toFixed(pricePrecision(top.tick_size))} · ${title}` : title;
  });
  useEffect(() => () => { document.title = title; }, [title]);

  if (place === "terminal") return null;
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
