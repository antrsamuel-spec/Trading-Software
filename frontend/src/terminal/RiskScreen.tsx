/** RISK (D-127): your own positions, typed in, and what they would gain or lose in a changed market. */
import { useMemo, useState, useSyncExternalStore } from "react";

import type { SymbolInfo } from "../api";
import { NumberBox } from "../components/NumberBox";
import { priceBoard } from "../live/prices";
import { hasOptions, type Chain } from "../options/chain";
import { dvol, optionFeed } from "../options/feed";
import { dailyHistory } from "../options/history";
import { legName, quoteOf, writeLegs } from "../options/legs";
import { addPositions, betaOf, clearPositions, everyDay, exposure, gainOf, MOST_POSITIONS, positions, profitOf, removePosition, replay, subscribePositions, total, valueAtRisk, volFor, type Held, type Past } from "../options/risk";
import { coinName, exactTicker } from "../tickers";
import { palette, rgba } from "../theme";
import { FN } from "./functions";
import { Choice, digits, Foot, money, num, signed, strikeText } from "./optionParts";
import { side, useFeed, useLoad, usePrices, type ScreenProps } from "./parts";
import { SizeScreen } from "./SizeScreen";
import { runIn, setPage } from "./store";

const VIEWS: [string, string][] = [["", "Shocks"], ["PAST", "Past moves"], ["DAYS", "Ordinary days"], ["SIZE", "Position size"]];
const PRICES = [-0.5, -0.3, -0.2, -0.1, -0.05, 0, 0.05, 0.1, 0.2, 0.3], VOLS = [0.4, 0.2, 0, -0.2];
const dayText = (t: number): string => new Date(t * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Prices and option chains of every coin that a position needs. */
function useMarkets(i: number, list: readonly SymbolInfo[], withOptions: readonly string[], on: boolean): Map<string, Chain | null> {
  usePrices(`terminal-risk${i}`, list.map((s) => s.binance_symbol!), on);
  const key = withOptions.join();
  useFeed(on && key ? (fn) => { const off = key.split(",").map((c) => optionFeed(c).subscribe(fn)); return () => off.forEach((f) => f()); } : null, `risk:${key}:${on}`, 500);
  return new Map(withOptions.map((c) => [c, optionFeed(c).chain()]));
}

export function Risk({ i, page, meta, visible }: ScreenProps) {
  const list = useSyncExternalStore(subscribePositions, positions), word = page.arg.trim().toUpperCase(), view = VIEWS.find(([id]) => id && word.startsWith(id))?.[0] ?? "";
  const coins = [...new Set(list.map((p) => p.coin))], infos = coins.map((c) => meta.symbols.find((s) => s.symbol === c)).filter((s): s is SymbolInfo => !!s?.binance_symbol), optional = [...new Set(list.filter((p) => p.kind !== "perp").map((p) => p.coin))].filter(hasOptions);
  const chains = useMarkets(i, infos, optional, visible && list.length > 0), [days, setDays] = useState(0), [together, setTogether] = useState(false), [problem, setProblem] = useState<string | null>(null);
  const now = Date.now(), priceOf = (coin: string) => { const s = infos.find((x) => x.symbol === coin); return s ? priceBoard().quotes.get(s.binance_symbol!)?.price ?? null : null; };
  const rows = list.map((p) => ({ p, q: quoteOf(p, chains.get(p.coin) ?? null, priceOf(p.coin), now), ended: p.kind !== "perp" && p.expiry <= now }));
  // An option that has ended is worth nothing any more here; it is shown, but not counted.
  const held = rows.flatMap((r): Held[] => (r.q && !r.ended ? [{ p: r.p, q: r.q }] : [])), waiting = rows.some((r) => !r.q && !r.ended);
  // Bitcoin is always needed: it stands in where a coin has no past.
  const past = useLoad(visible && list.length && (view !== "" || !together) ? async (): Promise<Past> => {
    const btc = meta.symbols.find((s) => s.symbol === "BTC"), all = [...new Map([...(btc ? [btc] : []), ...infos].map((s) => [s.symbol, s])).values()];
    const [daily, btcVol, ethVol] = await Promise.all([Promise.all(all.map(async (s) => [s.symbol, await dailyHistory(s.binance_symbol!)] as const)), dvol("BTC"), dvol("ETH")]);
    return { daily: new Map(daily), vol: new Map([["BTC", btcVol], ["ETH", ethVol]]) };
  } : null, `risk-past:${coins.join()}`, 600_000);
  const all = total(held.map(exposure)), profit = held.reduce((a, h) => a + profitOf(h), 0);
  // The past is worked out again when prices move noticeably, not with every tick.
  const key = held.map((h) => `${h.p.id}:${h.p.qty}:${Number(h.q.forward.toPrecision(3))}:${h.q.vol.toFixed(2)}`).join();
  const story = useMemo(() => (past.data && held.length ? { replays: replay(held, past.data), year: everyDay(held, past.data, 365), betas: new Map(coins.map((c) => [c, betaOf(c, past.data!)])) } : null), [past.data, key]); // eslint-disable-line react-hooks/exhaustive-deps

  const share = (coin: string, move: number): number => (together ? move : Math.max(-0.99, move * (story?.betas.get(coin) ?? 1)));
  const grid = VOLS.map((v) => PRICES.map((m) => held.reduce((a, h) => a + gainOf(h, { price: share(h.p.coin, m), vol: volFor(v, h.q.years), days }), 0)));
  const most = Math.max(1e-9, ...grid.flat().map(Math.abs)), onlyPerps = held.every((h) => h.p.kind === "perp"), several = coins.some((c) => c !== "BTC");
  const tone = (v: number) => ({ background: rgba(v >= 0 ? palette.up : palette.down, 0.06 + 0.4 * Math.min(1, Math.abs(v) / most)) });
  const longest = Math.floor(Math.min(90, ...held.filter((h) => h.p.kind !== "perp").map((h) => h.q.years * 365)));
  const wait = (what: string) => <p className="muted term-note">{past.error ?? (waiting ? "Waiting for prices…" : what)}</p>;
  if (view === "SIZE") {
    return (
      <div className="term-screen">
        <div className="term-bar"><Choice label="View" value={view} options={VIEWS} onPick={(v) => setPage(i, { arg: v })} /></div>
        <SizeScreen i={i} symbol={page.symbol} />
      </div>
    );
  }
  return (
    <div className="term-screen">
      <AddPosition i={i} meta={meta.symbols} onProblem={setProblem} />
      {problem && <div className="banner" role="alert">{problem}</div>}
      <div className="term-scroll">
        {!list.length ? (
          <p className="muted term-note">No positions yet. Type a market and an amount above, or build an option in OVME and press "Add to RISK". Below zero means sold (short). Your positions stay in this browser; nothing is read from an exchange and no orders are sent. <button type="button" className="link" data-risk="size" onClick={() => setPage(i, { arg: "SIZE" })}>How large may a position be?</button></p>
        ) : (
          <>
            <table className="term-table" id={`risk-table-${i}`}>
              <thead><tr><th>Position</th><th>Amount</th><th>Paid</th><th>Now</th><th>Gain</th><th title="Gain when this market rises by 1 %">Per +1 %</th><th title="How much that number changes after the 1 %">Gamma</th><th title="Gain per point of volatility">Vega</th><th title="Per day">Theta</th><th /></tr></thead>
              <tbody>{rows.map(({ p, q, ended }) => {
                const h = q && !ended ? { p, q } : null, x = h ? exposure(h) : null, d = digits(q?.forward ?? p.entry), price = h ? (p.entry * p.qty + profitOf(h)) / p.qty : null;
                return (
                  <tr key={p.id} data-position={`${p.coin} ${legName(p)}`}>
                    <th scope="row"><button type="button" className="link" title={p.kind === "perp" ? "Open its chart" : "Open in the calculator"} onClick={() => runIn(i, p.kind === "perp" ? { symbol: p.coin, fn: FN("GP"), arg: "" } : { symbol: p.coin, fn: FN("OVME"), arg: writeLegs([p]) })}>{p.coin} {p.kind === "perp" ? "perpetual" : `${legName(p).split(" ")[0]} ${strikeText(p.strike)} ${p.kind}`}</button></th>
                    <td>{num(p.qty, Math.min(6, (String(p.qty).split(".")[1] ?? "").length))}</td><td>{num(p.entry, d)}</td><td title={ended ? "This option has ended and is no longer counted. Remove it with the cross." : undefined}>{price === null ? (ended ? "ended" : "…") : num(price, d)}</td><td className={h ? side(Math.round(profitOf(h) * 100)) : ""}>{h ? money(profitOf(h), "+") : "–"}</td>
                    <td>{x ? money(x.delta, "+") : "–"}</td><td>{x && x.gamma ? money(x.gamma, "+") : "–"}</td><td>{x && x.vega ? money(x.vega, "+") : "–"}</td><td>{x && x.theta ? money(x.theta, "+") : "–"}</td>
                    <td><button type="button" className="term-x" aria-label={`Remove ${p.coin} ${legName(p)}`} onClick={() => removePosition(p.id)}>×</button></td>
                  </tr>
                );
              })}
              {held.length > 1 && <tr className="whole"><th scope="row">Together</th><td /><td /><td /><td className={side(Math.round(profit * 100))}>{money(profit, "+")}</td><td title="If all coins rise by 1 % at once">{money(all.delta, "+")}</td><td>{all.gamma ? money(all.gamma, "+") : "–"}</td><td>{all.vega ? money(all.vega, "+") : "–"}</td><td>{all.theta ? money(all.theta, "+") : "–"}</td><td /></tr>}
              </tbody>
            </table>
            <div className="term-tools plain">
              <Choice label="Stress test" value={view} options={VIEWS} onPick={(v) => setPage(i, { arg: v })} />
              <button type="button" className="btn ghost" onClick={() => { if (window.confirm("Remove all positions from this page?")) clearPositions(); }}>Remove all</button>
            </div>
            {waiting && <p className="muted term-note">Some positions have no price yet and are not counted.</p>}
            {view === "" && held.length > 0 && (
              <>
                <div className="term-tools plain">
                  {several && <Choice label="Who moves" value={together ? "SAME" : ""} options={[["", "As usual with Bitcoin"], ["SAME", "All the same"]]} onPick={(v) => setTogether(v === "SAME")} />}
                  {!onlyPerps && longest > 0 && <label>Days pass <input type="range" id={`risk-days-${i}`} min={0} max={longest} value={Math.min(days, longest)} onChange={(e) => setDays(Number(e.target.value))} /> <NumberBox className="small-number" aria-label="Days that pass" min={0} max={longest} value={Math.min(days, longest)} onChange={setDays} /></label>}
                </div>
                {several && !together && !story ? wait("Loading how your markets moved with Bitcoin…") : (
                  <div className="wide-scroll"><table className="term-table shocks" id={`risk-grid-${i}`}>
                    <thead><tr><th>{several && !together ? "Bitcoin" : "Price"}</th>{PRICES.map((m) => <th key={m}>{signed(m * 100)} %</th>)}</tr></thead>
                    <tbody>{(onlyPerps ? [0] : VOLS).map((v) => <tr key={v}><th scope="row">{onlyPerps ? "Gain" : v ? `Volatility ${signed(v * 100)}` : "Volatility as now"}</th>
                      {grid[VOLS.indexOf(v)]!.map((g, k) => <td key={k} style={tone(g)} data-shock={`${PRICES[k]}:${v}`}>{most >= 100 ? `${signed(g)} $` : money(g, "+")}</td>)}</tr>)}</tbody>
                  </table></div>
                )}
                <p className="muted term-note">What your positions would gain or lose from now on.{several && !together && story ? ` When Bitcoin moved 1 %, over the past year on average ${coins.filter((c) => c !== "BTC").map((c) => `${c} moved ${story.betas.get(c)?.toFixed(2) ?? "1.00 (assumed)"} %`).join(", ")}.` : ""}
                  {onlyPerps ? "" : " Volatility is in points for options of up to 30 days; longer ones move less (square root of time)."}</p>
              </>
            )}
            {view === "PAST" && (!story || !held.length ? wait("Loading prices since 2019…") : (
              <>
                <table className="term-table" id={`risk-past-${i}`}>
                  <thead><tr><th>Episode</th><th>From close to close</th><th>Bitcoin</th><th title="Change of the 30-day volatility that Bitcoin options expected, in points">Volatility</th><th>Your positions</th></tr></thead>
                  <tbody>{story.replays.map((r) => (
                    <tr key={r.episode.id} data-episode={r.episode.id}><th scope="row">{r.episode.name}</th><td className="muted">{dayText(Date.parse(r.episode.from) / 1000)} – {dayText(Date.parse(r.episode.to) / 1000)}</td><td className={side(r.btc)}>{r.btc === null ? "–" : `${signed(r.btc * 100, 1)} %`}</td><td>{r.vol === null ? "not known" : signed(r.vol * 100, 0)}</td>
                      <td className={side(r.gain)}>{r.missing ? "–" : <>{r.guessed && <span title="A coin had no price then; its move is estimated from Bitcoin's">≈ </span>}<b>{money(r.gain, "+")}</b></>}</td></tr>
                  ))}</tbody>
                </table>
                <p className="muted term-note">Today's positions, if the same moves came again at once. "≈": a coin was not listed then, and its move is estimated from Bitcoin's. Before March 2021 nothing is known about volatility, so it stays the same: bought options would probably have done better, sold ones worse. During the day prices went further than at the close.</p>
              </>
            ))}
            {view === "DAYS" && (!story || !held.length ? wait("Loading prices of the past year…") : !story.year || story.year.days < 100 ? <p className="muted term-note">One of the coins has not been listed for 100 days. That is too short.</p> : (() => {
              const y = story.year, v95 = valueAtRisk(y, 0.95), v99 = valueAtRisk(y, 0.99), worst = y.results[0]!, best = y.results[y.results.length - 1]!;
              return (
                <>
                  <dl className="des-facts coun-facts" id={`risk-days-facts-${i}`}>
                    <div><dt title="Value at risk, 95 %">19 of 20 days, no worse than</dt><dd className={side(-v95.loss)}>{money(-v95.loss, "+")}</dd></div>
                    <div><dt title="Expected shortfall, 95 %">The other days, on average</dt><dd className={side(-v95.beyond)}>{money(-v95.beyond, "+")}</dd></div>
                    <div><dt title="Value at risk, 99 %">99 of 100 days, no worse than</dt><dd className={side(-v99.loss)}>{money(-v99.loss, "+")}</dd></div>
                    <div><dt>Worst day</dt><dd className={side(worst.gain)}>{money(worst.gain, "+")} <small>{dayText(worst.time)}</small></dd></div>
                    <div><dt>Best day</dt><dd className={side(best.gain)}>{money(best.gain, "+")} <small>{dayText(best.time)}</small></dd></div>
                    <div><dt>Days with a loss</dt><dd>{(y.results.filter((r) => r.gain < 0).length / y.days * 100).toFixed(0)} %</dd></div>
                  </dl>
                  <Histogram values={y.results.map((r) => r.gain)} mark={-v95.loss} />
                  <p className="muted term-note">Today's positions through each of the last {y.days} days (since {dayText(y.since)}), prices and volatility as they moved from close to close. A calm year makes these numbers small: they say nothing about a day worse than any in it. Look at the past moves too.</p>
                </>
              );
            })())}
            <Foot i={i}>Estimates. Margin, liquidation, funding and fees are left out: with leverage a position can be closed by the exchange long before these losses.</Foot>
          </>
        )}
      </div>
    </div>
  );
}

function AddPosition({ i, meta, onProblem }: { i: number; meta: SymbolInfo[]; onProblem: (t: string | null) => void }) {
  const [coin, setCoin] = useState("BTC"), [qty, setQty] = useState("1"), [entry, setEntry] = useState<string>("");
  const found = exactTicker(meta, coin) ?? meta.find((s) => coinName(s).toLowerCase() === coin.trim().toLowerCase());
  usePrices(`terminal-risk-add${i}`, found?.binance_symbol ? [found.binance_symbol] : [], true);
  const submit = () => {
    const live = found?.binance_symbol ? priceBoard().quotes.get(found.binance_symbol)?.price ?? null : null, n = Number(qty.replace(/,/g, "")), paid = entry.trim() ? Number(entry.replace(/,/g, "")) : live;
    if (!found?.binance_symbol) return onProblem(`No market is called "${coin}".`);
    if (!Number.isFinite(n) || n === 0 || Math.abs(n) > 1e12) return onProblem("The amount is a number of coins, for example 0.5, or -0.5 for a short position.");
    if (paid === null) return onProblem("No live price yet. Type the price you paid, or try again in a moment.");
    if (!Number.isFinite(paid) || paid <= 0) return onProblem("The price must be a number above zero.");
    onProblem(addPositions([{ coin: found.symbol, kind: "perp", qty: n, strike: 0, expiry: 0, entry: paid }]) ? null : `At most ${MOST_POSITIONS} positions.`);
    setEntry("");
  };
  return (
    <div className="term-tools">
      <form id={`risk-form-${i}`} onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <label>Perpetual <input id={`risk-coin-${i}`} value={coin} size={7} aria-label="Coin" onChange={(e) => setCoin(e.target.value)} /></label>
        <label>Amount <input id={`risk-qty-${i}`} value={qty} size={7} inputMode="decimal" title="Coins; below zero is short" onChange={(e) => setQty(e.target.value)} /></label>
        <label>Price paid <input id={`risk-entry-${i}`} value={entry} size={9} inputMode="decimal" placeholder="now" onChange={(e) => setEntry(e.target.value)} /></label>
        <button type="submit" className="btn ghost">Add</button>
      </form>
      <button type="button" className="btn ghost" onClick={() => runIn(i, { symbol: found && hasOptions(found.symbol) ? found.symbol : "BTC", fn: FN("OVME"), arg: "" })}>Build an option…</button>
    </div>
  );
}

/** How often each result came: one bar per range of results. */
function Histogram({ values, mark }: { values: number[]; mark: number }) {
  const low = Math.min(...values), high = Math.max(...values), BARS = 31, step = (high - low) / BARS || 1, count = new Array<number>(BARS).fill(0);
  for (const v of values) count[Math.min(BARS - 1, Math.floor((v - low) / step))]! += 1;
  const top = Math.max(...count), at = (v: number) => ((v - low) / (high - low || 1)) * 100;
  return (
    <figure className="series-chart">
      <figcaption>How often each result came</figcaption>
      <div className="day-bars" role="img" aria-label="Bars from the worst to the best day">
        {count.map((n, k) => { const middle = low + (k + 0.5) * step; return <span key={k} className={middle < 0 ? "loss" : "gain"} style={{ height: `${n ? Math.max(2, (n / top) * 100) : 0}%` }} title={`${money(low + k * step, "+")} to ${money(low + (k + 1) * step, "+")}: ${n} days`} />; })}
        <i style={{ left: `${at(mark)}%` }}><small>19 of 20 days are right of this line</small></i>
      </div>
      <div className="day-axis"><span>{money(low, "+")}</span><span>{money(high, "+")}</span></div>
    </figure>
  );
}
