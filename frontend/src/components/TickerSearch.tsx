/**
 * Type-to-search market picker (D-095). Typing shows matching coins and, below them, related coins
 * from the same categories; with an empty box it shows the most followed coins and category chips.
 * Keyboard: ↑ ↓ to move, Enter to pick, Esc to close. The input keeps the old element id.
 */
import { useEffect, useMemo, useRef, useState } from "react";

import type { SymbolInfo } from "../api";
import { grouped, pricePrecision } from "../format";
import { loadTickers, type Ticker24h } from "../live/tickers24h";
import { favouriteMarkets, favouritesFirst, toggleFavouriteMarket } from "../symbolFavourites";
import { categories, coinName, exactTicker, groupsOf, suggest } from "../tickers";

interface Props {
  id: string;
  symbols: SymbolInfo[];
  value: string;
  onChange: (symbol: string) => void;
}

export function TickerSearch({ id, symbols, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const result = useMemo(() => suggest(symbols, query), [symbols, query]);
  const [starred, setStarred] = useState(favouriteMarkets);
  // With an empty box the starred markets come first; a search shows what it finds.
  const top = useMemo(() => (query ? { favourites: [], rest: result.matches } : favouritesFirst(starred, symbols, result.matches)), [query, result, starred, symbols]);
  const list = useMemo(() => [...top.favourites, ...top.rest, ...result.related], [top, result]);
  const cats = useMemo(() => categories(symbols), [symbols]), groups = useMemo(() => groupsOf(symbols), [symbols]);
  const selected = symbols.find((s) => s.symbol === value);

  const [tickers, setTickers] = useState<Map<string, Ticker24h>>(new Map());
  useEffect(() => {
    if (!open) return;
    let live = true;
    const load = () => { loadTickers().then((t) => { if (live && t.size) setTickers(t); }); };
    load();
    const timer = window.setInterval(load, 30_000);
    return () => { live = false; window.clearInterval(timer); };
  }, [open]);
  useEffect(() => setActive(0), [query]);
  useEffect(() => { if (open) setStarred(favouriteMarkets()); }, [open]);
  useEffect(() => {
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) close(); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  });

  function close() {
    setOpen(false);
    setQuery("");
  }

  function pick(s: SymbolInfo | undefined) {
    if (s) onChange(s.symbol);
    close();
    input.current?.blur();
  }

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(list.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); pick(exactTicker(symbols, query) ?? list[active]); }
    else if (e.key === "Escape") { close(); input.current?.blur(); }
  };

  const row = (s: SymbolInfo, i: number) => (
    <li key={s.symbol} role="option" aria-selected={i === active} data-ticker={s.symbol}
      className={`tk-opt${i === active ? " active" : ""}${s.symbol === value ? " current" : ""}`}
      onMouseEnter={() => setActive(i)} onMouseDown={(e) => { e.preventDefault(); pick(s); }}>
      <button type="button" className="tk-star" tabIndex={-1} data-star={s.symbol} aria-pressed={starred.includes(s.symbol)} aria-label={`Favourite: ${s.symbol}`} title={starred.includes(s.symbol) ? "Remove from favourites" : "Keep on top of this list"}
        onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); setStarred(toggleFavouriteMarket(s.symbol)); }}>{starred.includes(s.symbol) ? "★" : "☆"}</button>
      <b>{s.symbol}</b>
      <span className="tk-name">{coinName(s)}</span>
      {(() => {
        const t = s.binance_symbol ? tickers.get(s.binance_symbol) : undefined;
        if (!t) return <span className="tk-quote" />;
        const d = pricePrecision(s.tick_size);
        return (
          <span className="tk-quote" title="Last price and change over 24 hours (Binance)">
            <span className="price">{grouped(t.price, d)}</span>
            <span className={t.change >= 0 ? "up" : "down"}>{t.change >= 0 ? "+" : ""}{(t.change * 100).toFixed(2)}%</span>
          </span>
        );
      })()}
      <span className="tk-tags">
        {s.has_options_data && <i title="Options data (gamma levels, DVOL)">options</i>}
        {s.tags.filter((t) => t !== "Alpha").slice(0, 2).map((t) => <i key={t}>{t}</i>)}
      </span>
    </li>
  );

  return (
    <div className="tk" ref={box}>
      <input
        ref={input}
        id={id}
        data-symbol={value}
        className="tk-input"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        autoComplete="off"
        spellCheck={false}
        placeholder="Type a market: sol, tesla, gold"
        value={open ? query : value}
        title={selected ? `${selected.symbol} · ${coinName(selected)}${selected.expires ? " (dated future, Binance)" : " perpetual (Binance)"}` : value}
        onFocus={() => { setOpen(true); setQuery(""); }}
        onChange={(e) => { setOpen(true); setQuery(e.target.value); }}
        onKeyDown={onKey}
        onBlur={() => { const exact = exactTicker(symbols, query); if (exact && query) onChange(exact.symbol); setTimeout(close, 120); }}
      />
      {selected && !open && <span className="tk-current muted small">{coinName(selected)}</span>}
      {open && (
        <div className="tk-panel" id={`${id}-list`}>
          {!query && cats.length > 0 && (
            <div className="tk-cats" aria-label="Categories">
              {[...groups, ...cats.slice(0, 12)].map((c) => (
                <button key={c} type="button" onMouseDown={(e) => { e.preventDefault(); setQuery(`cat:${c}`); input.current?.focus(); }}>{c}</button>
              ))}
            </div>
          )}
          {top.favourites.length > 0 && (<>
            <div className="tk-head">Favourites</div>
            <ul role="listbox">{top.favourites.map((s, i) => row(s, i))}</ul>
          </>)}
          <div className="tk-head">{!query ? "Most followed" : query.startsWith("cat:") ? query.slice(4) : "Matches"}</div>
          <ul role="listbox">
            {top.rest.map((s, i) => row(s, top.favourites.length + i))}
            {result.matches.length === 0 && <li className="tk-empty muted">No market matches "{query}". Try a ticker (sol, tsla) or a name (solana, tesla, gold).</li>}
          </ul>
          {result.related.length > 0 && (
            <>
              <div className="tk-head">Related · {result.relatedBy.slice(0, 3).join(", ")}</div>
              <ul role="listbox">{result.related.map((s, i) => row(s, top.favourites.length + top.rest.length + i))}</ul>
            </>
          )}
          <div className="tk-foot muted">{symbols.length} {symbols.some((s) => s.expires) ? "perpetual and dated" : "perpetual"} futures on Binance · ↑ ↓ Enter</div>
        </div>
      )}
    </div>
  );
}
