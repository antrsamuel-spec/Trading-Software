import { nextStart, secondsOf, startOf } from "../chart/intervals";
import { useEffect, useState } from "react";

import type { BarsResponse } from "../api";
import { candleFeed, continuing, type CandleFeed } from "../live/candleFeed";

/** The shared live feed of a market and timeframe, or null when live candles are off (D-099). */
export function useCandleFeed(binance: string | null | undefined, interval: string): CandleFeed | null {
  const [feed, setFeed] = useState<CandleFeed | null>(null);
  const wanted = binance && secondsOf(interval) ? `${binance}:${interval}` : null;
  useEffect(() => {
    if (!wanted || !binance) { setFeed(null); return; }
    const f = candleFeed(binance, interval);
    setFeed(f);
    const off = f.subscribe(() => { /* the chart draws; this keeps the connection open */ });
    return () => { off(); setFeed(null); };
  }, [wanted, binance, interval]);
  return feed && wanted === `${feed.symbol}:${feed.interval}` ? feed : null;
}

/** "02:31" or "1:02:31". */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0"), ss = String(s % 60).padStart(2, "0");
  return s >= 3600 ? `${Math.floor(s / 3600)}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** LIVE and the time left in the forming bar; says NOT LIVE as soon as messages stop. */
export function LiveBadge({ id, feed, loaded }: { id: string; feed: CandleFeed; loaded: BarsResponse | null }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => tick((n) => n + 1), 500);
    return () => window.clearInterval(t);
  }, []);
  const last = loaded?.bars[loaded.bars.length - 1];
  const joined = !!last && feed.seeded && continuing(feed.bars, last.time, (t) => nextStart(t, feed.interval)).length > 0;
  const state = feed.silent() ? "down" : joined ? "live" : "joining";
  const exchangeNow = (Date.now() - feed.delay) / 1000;
  const label = state === "live" ? `LIVE · closes in ${clock(nextStart(startOf(exchangeNow, feed.interval), feed.interval) - exchangeNow)}`
    : state === "joining" ? "Going live…" : feed.state === "connecting" ? "Connecting…" : "NOT LIVE: reconnecting";
  const title = state === "live" ? "The newest candle moves with every trade on Binance. The time is how long until it closes."
    : state === "joining" ? "Connected; waiting for the bars between the loaded history and now."
    : "No live messages from Binance: the newest candle is not current.";
  return <span id={id} className={`live-badge ${state}`} data-state={state} title={title}>{label}</span>;
}
