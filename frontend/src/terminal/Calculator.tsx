/** OVME (D-127): price, Greeks and profit of one option or of several together, and what happens if the market changes. */
import { useEffect, useMemo, useState } from "react";

import { XYChart } from "../components/XYChart";
import { NumberBox as BesideSlider } from "../components/NumberBox";
import { priceBoard } from "../live/prices";
import { expiryLabel, expiryTime, hasOptions, nearest, optionAt, paidInCoin, usual, type Chain, type Option } from "../options/chain";
import { build, entryOf, legGreeks, legName, MOST_LEGS, NO_SHIFT, outcome, profit, quoteOf, readLegs, STRUCTURES, sumGreeks, writeLegs, type Leg, type Quote, type Shift } from "../options/legs";
import { addPositions, MOST_POSITIONS } from "../options/risk";
import { COMPARE_COLORS } from "../theme";
import { digits, Foot, money, NoOptions, num, NumberBox, signed, trim, useChain, useQuotes, Waiting } from "./optionParts";
import { LiveState, side, Tick, usePrices, type ScreenProps } from "./parts";
import { replaceArg, setPage } from "./store";

const listed = (c: Chain | null, l: Leg): Option | undefined => {
  const e = l.kind === "perp" ? undefined : c?.expiries.find((x) => x.time === l.expiry);
  return e && l.kind !== "perp" ? optionAt(e, l.strike, l.kind) : undefined;
};

export function Calculator({ i, page, symbol, visible }: ScreenProps) {
  const coin = page.symbol, ok = hasOptions(coin), { feed, chain } = useChain(coin, visible && ok), market = symbol?.binance_symbol;
  const words = page.arg.trim().toUpperCase().split(/\s+/), preset = STRUCTURES.find((s) => words.includes(s.id)), { legs, bad } = useMemo(() => readLegs(page.arg), [page.arg]);
  const [cross, setCross] = useState(false), [shift, setShift] = useState<Shift>(NO_SHIFT), [note, setNote] = useState<string | null>(null);
  usePrices(`terminal-ovme${i}`, market ? [market] : [], visible && ok);
  const fresh = !!preset || !page.arg.trim(), day = words.map(expiryTime).find((t) => t !== null) ?? undefined;
  // A name such as STRADDLE becomes exact strikes once, so that they do not wander with the price.
  useEffect(() => {
    if (!fresh || !chain) return;
    replaceArg(i, writeLegs(build(preset?.id ?? "CALL", chain, day)));
    setNote((preset ?? STRUCTURES[0]!).about);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh, !chain, page.arg]);
  useEffect(() => setShift(NO_SHIFT), [coin]);
  useQuotes(feed, `ovme${i}`, legs.flatMap((l) => listed(chain, l)?.name ?? []), visible && ok);
  if (!ok) return <NoOptions i={i} coin={coin} />;
  if (!chain) return <Waiting feed={feed} />;
  if (fresh) return <div className="term-screen"><p className="muted term-note">Loading…</p></div>;

  const spot = chain.index, perp = (market && priceBoard().quotes.get(market)?.price) || spot, d = digits(spot), found = legs.map((l) => quoteOf(l, chain, perp, Date.now()));
  const complete = legs.every((_, k) => found[k] !== null) && legs.length > 0, used = legs.filter((_, k) => found[k] !== null), quotes = found.filter((q): q is Quote => q !== null);
  let thin = false;
  const priced = used.map((l, k): Leg => {
    if (l.entry !== undefined) return l;
    const o = cross && !l.vol ? listed(chain, l) : undefined, best = o ? (l.qty > 0 ? o.ask : o.bid) : null;
    if (o && best === null) thin = true;
    return { ...l, entry: best ?? entryOf(l, quotes[k]!) };
  });
  const write = (next: Leg[]) => { setNote(null); setPage(i, { arg: writeLegs(next) }); }, edit = (k: number, to: Partial<Leg>) => write(legs.map((l, n) => (n === k ? { ...l, ...to } : l)));
  const pick = (id: string) => { setPage(i, { arg: writeLegs(build(id, chain, legs.find((l) => l.expiry)?.expiry)) }); setShift(NO_SHIFT); setNote(STRUCTURES.find((s) => s.id === id)!.about); };
  const more = () => {
    const l = [...legs].reverse().find((x) => x.kind !== "perp"), e = chain.expiries.find((x) => x.time === l?.expiry) ?? usual(chain), next = l ? e.strikes.find((s) => s > l.strike) ?? l.strike : nearest(e.strikes, e.forward);
    write([...legs, { kind: l?.kind ?? "call", qty: 1, expiry: e.time, strike: next }]);
  };
  const change = (k: number, kind: Leg["kind"]) => {
    const l = legs[k]!, e = usual(chain);
    edit(k, kind === "perp" ? { kind, strike: 0, expiry: 0, vol: undefined, entry: undefined } : { kind, strike: l.strike || nearest(e.strikes, e.forward), expiry: l.expiry || e.time, entry: undefined });
  };

  const left = priced.flatMap((l, k) => (l.kind === "perp" ? [] : [quotes[k]!.years * 365])), first = left.length ? Math.min(...left) : 0, mixed = left.length > 0 && Math.max(...left) - first > 0.01;
  const most = Math.floor(first * 10) / 10, sh = { ...shift, days: Math.min(shift.days, most) }, changed = sh.price !== 0 || sh.vol !== 0 || sh.days !== 0;
  const g = sumGreeks(priced, quotes), cost = priced.reduce((a, l) => a + (l.kind === "perp" ? 0 : l.qty * l.entry!), 0), out = outcome(priced, quotes, chain), then = priced.length ? profit(priced, quotes, sh) : 0;
  // The chart covers about two and a half expected moves and every strike.
  const reach = Math.max(0.06, ...quotes.map((q) => 2.5 * q.vol * Math.sqrt(q.years))), strikes = priced.filter((l) => l.kind !== "perp").map((l) => l.strike), priceText = (v: number) => num(v, d > 3 ? 4 : d > 2 ? 2 : 0);
  const low = Math.max(spot * 0.02, Math.min(spot / Math.exp(reach), ...strikes.map((s) => s * 0.94))), high = Math.max(spot * Math.exp(Math.min(reach, 1.6)), ...strikes.map((s) => s * 1.06));
  const xs = [...new Set([...Array.from({ length: 141 }, (_, k) => low + (high - low) * k / 140), ...strikes])].sort((a, b) => a - b);
  const line = (days: number, v: number) => xs.map((x) => ({ x, y: profit(priced, quotes, { price: x / spot - 1, vol: v, days }) }));
  const add = () => setNote(addPositions(priced.map((l) => ({ coin, kind: l.kind, qty: l.qty, strike: l.strike, expiry: l.expiry, entry: l.entry! })))
    ? "Added to your positions. Type RISK to see them." : `RISK holds ${MOST_POSITIONS} positions at most.`);
  return (
    <div className="term-screen">
      <div className="term-tools">
        <label>Structure <select id={`ovme-${i}`} value="" onChange={(e) => pick(e.target.value)}><option value="" disabled>Choose…</option>{STRUCTURES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label title="Buys at the lowest offer and sells at the highest bid, as an order would that is filled at once"><input type="checkbox" checked={cross} onChange={(e) => setCross(e.target.checked)} /> At bid and ask</label>
        <span>{coin} index <b><Tick value={spot}>{num(spot, d)}</Tick></b></span>
        <LiveState live={!feed.silent()} what="options from Deribit" />
      </div>
      {feed.error && <div className="banner" role="alert">{feed.error}</div>}
      {bad.length > 0 && <div className="banner" role="alert">Not understood: {bad.join(" ")}. Write an expiry and then strikes, for example 29JAN27 +45000C -50000C.</div>}
      {!complete && legs.length > 0 && <div className="banner" role="alert">{coin} has no options for {[...new Set(legs.filter((_, k) => !found[k]).map((l) => expiryLabel(l.expiry)))].join(", ")}. Choose another expiry.</div>}
      {note && <p className="term-note" id={`ovme-note-${i}`}>{note}</p>}
      <div className="term-scroll">
        <table className="term-table legs">
          <thead><tr><th title="Coins. Below zero is sold.">Amount</th><th>What</th><th>Expiry</th><th>Strike</th><th title="Empty it to use the market's again">Volatility, %</th><th title="What you paid or got for one coin. Empty: the price of now.">Own price</th><th>Price now</th><th title="Gain when the coin rises by 1 $">Delta</th><th /></tr></thead>
          <tbody>{legs.map((l, k) => {
            const q = found[k], x = q ? legGreeks(l, q) : null;
            return (
              <tr key={k} data-leg={legName(l)}>
                <td><NumberBox label="Amount in coins; below zero is sold" width={5} value={trim(l.qty)} onValue={(v) => v && edit(k, { qty: v })} /></td>
                <td><select aria-label="Kind" value={l.kind} onChange={(ev) => change(k, ev.target.value as Leg["kind"])}><option value="call">Call</option><option value="put">Put</option><option value="perp">Perpetual</option></select></td>
                <td>{l.kind !== "perp" && <select aria-label="Expiry" value={l.expiry} onChange={(ev) => edit(k, { expiry: Number(ev.target.value) })}>
                  {!chain.expiries.some((e) => e.time === l.expiry) && <option value={l.expiry}>{expiryLabel(l.expiry)}</option>}{chain.expiries.map((e) => <option key={e.time} value={e.time}>{e.label}</option>)}</select>}</td>
                <td>{l.kind !== "perp" && <NumberBox label="Strike" width={7} value={trim(l.strike)} onValue={(v) => v && v > 0 && edit(k, { strike: v })} />}{q && !q.listed && <small title="This strike is not traded. Its volatility is read off between its neighbours."> not listed</small>}</td>
                <td className={l.vol ? "own" : ""}>{l.kind !== "perp" && <NumberBox empty label={l.vol ? "Your own volatility; empty it to use the market's" : "The market's volatility; type your own to replace it"} width={5} value={((l.vol ?? q?.vol ?? 0) * 100).toFixed(1)} onValue={(v) => edit(k, { vol: v && v > 0 && v <= 1000 ? v / 100 : undefined })} />}</td>
                <td><NumberBox empty label="Own price per coin, in dollars" hint="now" width={7} value={l.entry === undefined ? "" : trim(l.entry)} onValue={(v) => edit(k, { entry: v && v > 0 ? v : undefined })} /></td>
                <td>{x ? num(x.price, d) : "–"}</td><td>{x ? signed(l.qty * x.delta, 2) : "–"}</td>
                <td>{legs.length > 1 && <button type="button" className="term-x" aria-label={`Remove ${legName(l)}`} onClick={() => write(legs.filter((_, n) => n !== k))}>×</button>}</td>
              </tr>
            );
          })}</tbody>
        </table>
        <div className="term-tools plain">
          <button type="button" className="btn ghost" disabled={legs.length >= MOST_LEGS} onClick={more}>Add a leg</button>
          <button type="button" className="btn ghost" id={`ovme-add-${i}`} disabled={!complete} onClick={add}>Add to RISK</button>
          {thin && <span className="muted">One side has no offer at the moment; its mark price is used.</span>}
        </div>
        {complete && out && (
          <>
            <dl className="des-facts coun-facts" id={`ovme-facts-${i}`}>
              <div><dt>{cost >= 0 ? "You pay" : "You receive"}</dt><dd>{money(Math.abs(cost))}{paidInCoin(coin) && cost !== 0 && <small> {(Math.abs(cost) / spot).toFixed(4)} {coin}</small>}</dd></div>
              <div><dt title={mixed ? "At the first expiry, over a wide range of prices" : "At expiry"}>Largest gain</dt><dd className="up">{money(out.most)}</dd></div>
              <div><dt title={mixed ? "At the first expiry, over a wide range of prices" : "At expiry"}>Largest loss</dt><dd className="down">{money(Math.abs(Math.min(0, out.least)))}</dd></div>
              <div><dt title="Prices at which the result is zero in the end">Break-even</dt><dd>{out.even.length ? out.even.map(priceText).join(" · ") : "–"}</dd></div>
              <div><dt title="Read from the option prices of all strikes. It contains what buyers pay for safety, so it is no forecast.">Chance of a gain</dt><dd>{out.chance === null ? "–" : `${(out.chance * 100).toFixed(0)} %`}</dd></div>
              <div><dt title="The position moves like this many coins">Delta</dt><dd>{signed(g.delta, 3)} {coin}</dd></div>
              <div><dt title="How much delta changes when the coin rises by 1 %">Gamma, per 1 %</dt><dd>{signed(g.gamma * spot / 100, 4)} {coin}</dd></div>
              <div><dt title="Gain when volatility rises by one percentage point">Vega, per point</dt><dd>{money(g.vega, "+")}</dd></div>
              <div><dt title="What one day brings or costs when nothing else changes">Theta, per day</dt><dd className={side(g.theta)}>{money(g.theta, "+")}</dd></div>
              <div><dt title="How delta changes when the volatility rises by one point">Vanna</dt><dd>{signed(g.vanna, 4)}</dd></div>
              <div><dt title="How delta changes when one day passes">Charm, per day</dt><dd>{signed(g.charm, 4)}</dd></div>
            </dl>
            <XYChart id={`ovme-chart-${i}`} title="Gain and loss by price" profit xText={priceText} yText={(y) => `${Math.abs(y) >= 1e5 ? `${y < 0 ? "−" : ""}${compactAxis(Math.abs(y))}` : signed(y, axisDigits(out, spot), "")} $`}
              marks={[{ x: spot * (1 + sh.price), name: sh.price ? "what if" : "now" }, ...out.even.map((x) => ({ x, name: "break-even" }))]}
              lines={[{ name: mixed ? "At the first expiry" : "At expiry", color: COMPARE_COLORS[1]!, points: line(first, 0) }, { name: sh.days ? `In ${sh.days} days` : "Today", color: COMPARE_COLORS[0]!, points: line(sh.days, sh.vol), dashed: true }]} />
            <fieldset className="what-if"><legend>What if</legend>
              <label>Price <input type="range" id={`ovme-price-${i}`} min={-60} max={60} step={1} value={Math.round(sh.price * 100)} onChange={(e) => setShift({ ...sh, price: Number(e.target.value) / 100 })} /><BesideSlider className="small-number" aria-label="Price change in percent" min={-99} max={1000} value={Math.round(sh.price * 100)} onChange={(v) => setShift({ ...sh, price: v / 100 })} /><output>{signed(sh.price * 100)} % ({priceText(spot * (1 + sh.price))})</output></label>
              <label>Volatility <input type="range" id={`ovme-vol-${i}`} min={-40} max={80} step={1} value={Math.round(sh.vol * 100)} onChange={(e) => setShift({ ...sh, vol: Number(e.target.value) / 100 })} /><BesideSlider className="small-number" aria-label="Volatility change in points" min={-99} max={1000} value={Math.round(sh.vol * 100)} onChange={(v) => setShift({ ...sh, vol: v / 100 })} /><output>{signed(sh.vol * 100)} points</output></label>
              {most > 0 && <label>Days pass <input type="range" id={`ovme-days-${i}`} min={0} max={most} step={most > 20 ? 1 : 0.1} value={sh.days} onChange={(e) => setShift({ ...sh, days: Number(e.target.value) })} /><BesideSlider className="small-number" aria-label="Days that pass" min={0} max={most} step={most > 20 ? 1 : 0.1} value={sh.days} onChange={(days) => setShift({ ...sh, days })} /><output>{sh.days} of {most}</output></label>}
              <p id={`ovme-then-${i}`}>Result <b className={side(Math.round(then * 100))}>{money(then, "+")}</b>{changed && <button type="button" className="btn ghost" onClick={() => setShift(NO_SHIFT)}>Back to now</button>}</p>
            </fieldset>
          </>
        )}
        <Foot i={i}>Black's formula with the exchange's volatility and an interest rate of zero. Fees, funding and margin are left out. Back undoes a change.</Foot>
      </div>
    </div>
  );
}

const compactAxis = (v: number): string => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : `${Math.round(v / 1e3)}K`);
/** Decimals of the axis: small coins have small results. */
const axisDigits = (out: { least: number }, spot: number): number => { const size = Math.max(Math.abs(out.least) === Infinity ? 0 : Math.abs(out.least), spot * 0.05); return size > 50 ? 0 : size > 1 ? 1 : size > 0.05 ? 3 : 4; };
