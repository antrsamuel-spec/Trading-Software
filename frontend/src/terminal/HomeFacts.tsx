/** The part of DES about a stock, fund, metal or currency (D-145): what the contract follows and whether that is open. */
import type { Meta, SymbolInfo } from "../api";
import { assetOf, classOf, isQuanto } from "../assets";
import { countdown } from "../calendar/events";
import { formatFull, type Zone } from "../format";
import { homeNow, homeOf, STATE_TEXT } from "../homeHours";
import { candles, dividends, dividendsFrom, perShare } from "../live/oneMarket";
import { splitsOf, splitText } from "../live/splits";
import { coinName } from "../tickers";
import { FactList, type Facts } from "./MarketScreens";
import { pct, side, useLoad } from "./parts";
import { groupName, sectorOf } from "./sectors";

const times = (n: number): string => `${Math.abs(n)} times ${n < 0 ? "the other way round" : ""}`.trim();
/** What kind of thing it is, in a few words. */
function kindOf(s: SymbolInfo): string {
  const a = assetOf(s), sector = sectorOf(s);
  if (a?.of && a.times) return `Fund: the daily move of ${a.of}, ${times(a.times)}`;
  if (sector === "ETF") return "Fund that is traded like a stock";
  if (sector === "PREIPO") return "Company that is not on an exchange yet";
  if (classOf(s) === "STOCKS") return "Stock of a company";
  return s.underlying === "FX" ? "Exchange rate" : sector === "METALS" ? "Metal, price per ounce or pound in dollars" : sector === "ENERGY" ? "Energy, price of the next futures in dollars" : "Raw material";
}

export function HomeFacts({ symbol, meta, zone, price, visible, onPick }: { symbol: SymbolInfo; meta: Meta; zone: Zone; price: number | null; visible: boolean; onPick: (symbol: string) => void }) {
  const home = homeOf(symbol), now = Date.now(), h = home ? homeNow(home, now) : null, asset = assetOf(symbol), me = symbol.base_asset ?? symbol.symbol;
  // The contract's own price at the moment the exchange closed last.
  const close = useLoad(h && visible ? async () => (await candles(symbol.binance_symbol!, "1m", 1, h.last.close - 60_000))[0]?.close ?? null : null, `close:${symbol.binance_symbol}:${h?.last.close}`);
  const since = price !== null && close.data ? price / close.data - 1 : null, share = classOf(symbol) === "STOCKS" && sectorOf(symbol) !== "PREIPO", binance = symbol.binance_symbol!;
  const paid = useLoad(share && visible ? () => dividends(binance, dividendsFrom(symbol.listed)) : null, `div:${binance}`, 3_600_000), last = paid.data?.at(-1), split = splitsOf(binance).at(-1);
  const near = meta.symbols.filter((s) => s.symbol !== symbol.symbol && s.underlying && s.underlying !== "COIN" && (assetOf(s)?.of === me || asset?.of === (s.base_asset ?? s.symbol) || (assetOf(s)?.of && assetOf(s)?.of === asset?.of)));
  const facts: Facts = [
    ["Follows", kindOf(symbol)], ["Sector", groupName(sectorOf(symbol))],
    ...(home && h ? [
      ["Its exchange", home.label.replace(/^the /, "")],
      ["Now", <><b className={h.state === "open" ? "up" : ""} data-home={h.state}>{STATE_TEXT[h.state]}</b></>, "Regular trading hours of the exchange behind this contract. The contract itself trades all the time"],
      h.state === "open" ? ["Closes in", countdown(h.session!.close - now), formatFull(h.session!.close / 1000, zone)] : ["Opens in", countdown(h.next.open - now), formatFull(h.next.open / 1000, zone)],
      ["Since its last close", since === null ? (close.ready ? "not known" : "…") : <span className={side(since)}>{pct(since)}</span>, `Price now against the contract's price when the exchange closed: ${formatFull(h.last.close / 1000, zone)}`],
    ] as Facts : [["Its exchange", "none yet"]] as Facts),
    ...(share && paid.data ? [["Last dividend", last ? <>{perShare(last) === null ? pct(-last.rate) : `$${perShare(last)!.toFixed(2)}`} <span className="muted">{formatFull(last.time, zone).slice(0, 10)}</span></> : "none so far", last ? `${paid.data.length} since the contract began. FUND lists all of them` : "Since the contract began"]] as Facts : []),
    ...(split ? [["Share split", <>{splitText(split)} <span className="muted">{formatFull(split.time, zone).slice(0, 10)}</span></>, `New shares for old ones${split.found ? ", recognised in the candles" : ""}. Prices before it are converted, so they differ from the exchange's own old numbers`]] as Facts : []),
    ["Paid in", isQuanto(symbol) ? "USDT, one for each Hong Kong dollar" : symbol.binance_symbol?.endsWith("USDC") ? "USDC" : "USDT"],
  ];
  const notes = [
    classOf(symbol) === "STOCKS" && sectorOf(symbol) !== "PREIPO" && "You would own a contract, not a share, and have no vote. When the company pays a dividend, holders of short positions pay its amount to holders of long ones.",
    sectorOf(symbol) === "PREIPO" && "There is no public price yet that this contract could follow, so its price is only what traders here agree on.",
    asset?.of && "This fund multiplies every single day. Over weeks the result is not the same multiple: in a market that goes up and down it loses value, even if the market ends where it began.",
    isQuanto(symbol) && "The price is in Hong Kong dollars, but one point counts as one USDT. The exchange rate has no effect.",
    home && home.id !== "currencies" && h?.state !== "open" && "While the exchange is closed there is no price from outside: the index is then made from this contract's own order book, and few people trade. Moves at this time can turn around at the opening.",
    "These contracts are not offered in every country; Binance's rules for your country apply.",
  ].filter((x): x is string => !!x);
  return (
    <>
      <h4>{h ? "What it follows, and when that is open" : "What it follows"}</h4>
      <FactList facts={facts} />
      {near.length > 0 && <p className="term-note des-near">Related: {near.slice(0, 6).map((s) => <button key={s.symbol} type="button" className="link" title={coinName(s)} onClick={() => onPick(s.symbol)}>{s.symbol}</button>)}</p>}
      {notes.map((n) => <p key={n} className="muted term-note">{n}</p>)}
    </>
  );
}
