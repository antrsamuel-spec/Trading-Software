/**
 * LIQ: dollar liquidity (D-153). The Fed's securities, the Treasury's cash account and the reverse repo, loaded and
 * stamped by the engine with the moment each could be used, so that this page and a test read the same numbers.
 */
import { api, type LiquidityRow } from "../api";
import { LinesChart } from "../components/LinesChart";
import { openCondition } from "../lab";
import { COMPARE_COLORS, palette } from "../theme";
import { useLoad, type ScreenProps } from "./parts";
import { signed } from "./CotScreen";

const DAY = 86_400;
const bn = (v: number) => `$${Math.round(v).toLocaleString("en-US")} bn`;

/** The row that was in use `days` before the newest one; null when the figures do not reach back that far. */
export function before<T extends { at: number }>(rows: T[], days: number): T | null {
  const last = rows[rows.length - 1];
  if (!last) return null;
  for (let k = rows.length - 1; k >= 0; k--) if (rows[k]!.at <= last.at - days * DAY) return rows[k]!;
  return null;
}

/** What the figures say now, in words. */
export function inLiquidity(rows: LiquidityRow[]): string {
  const last = rows[rows.length - 1];
  if (!last) return "No figures.";
  const over = (days: number, words: string) => {
    const old = before(rows, days);
    return old ? `${signed((last.net / old.net - 1) * 100)}% over ${words} (${signed(last.net - old.net, 0)} bn)` : null;
  };
  const changes = [over(28, "four weeks"), over(91, "thirteen weeks")].filter(Boolean).join(", ");
  return `Dollar liquidity is ${bn(last.net)}: ${changes}. The Fed holds securities for ${bn(last.soma)}, the Treasury keeps ${bn(last.tga)} in its account and ${bn(last.rrp)} is parked in reverse repo.`;
}

export function LiqScreen({ i, meta, symbol, zone, visible }: ScreenProps) {
  const { data, error } = useLoad(visible ? () => api.liquidity() : null, "money:liquidity", 3_600_000);
  const rows = data?.rows ?? [], coin = meta.symbols.find((s) => s.symbol === (symbol?.symbol ?? "BTC") && s.binance_symbol)?.symbol ?? "BTC";
  const line = (key: "net" | "soma" | "tga" | "rrp", name: string, color: string) => ({ name, color, points: rows.map((r) => ({ time: r.at, value: r[key] })) });
  const test = (op: "gt" | "lt") => openCondition({
    section: { mode: "all", rules: [{ left: { kind: "indicator", id: "liq_net_change", output: "value", params: { days: 28 } }, op, right: { kind: "value", value: op === "gt" ? 1 : -1 } }] },
    hold: 5, selection: { symbol: coin, interval: "1d", source: "binance", days: 1095 },
  });
  return (
    <div className="term-screen">
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="term-scroll">
        {!data && !error && <p className="muted term-note">Loading the figures of the New York Fed and the Treasury…</p>}
        {rows.length > 0 && <>
          <p className="term-note" id={`liq-verdict-${i}`} data-net={rows[rows.length - 1]!.net}>{inLiquidity(rows)}</p>
          <LinesChart id={`liq-net-${i}`} title="Dollar liquidity, $ billions (this app's calculation)" zone={zone} dates precision={0} lines={[line("net", "Fed securities − Treasury cash − reverse repo", COMPARE_COLORS[0]!)]} />
          <LinesChart id={`liq-soma-${i}`} title="Securities held by the Federal Reserve, $ billions" zone={zone} dates precision={0} lines={[line("soma", "Held", palette.accent)]} />
          <LinesChart id={`liq-parts-${i}`} title="What takes money away, $ billions" zone={zone} dates precision={0} lines={[line("tga", "Treasury's cash account", COMPARE_COLORS[1]!), line("rrp", "Reverse repo", COMPARE_COLORS[2]!)]} />
          <div className="term-tools" id={`liq-test-${i}`}><span className="muted">What did {coin} do afterwards?</span>
            <button type="button" className="btn ghost" data-test="up" onClick={() => test("gt")}>Test “liquidity rose over 1% in four weeks”</button>
            <button type="button" className="btn ghost" data-test="down" onClick={() => test("lt")}>Test “it fell over 1%”</button></div>
          <p className="muted small term-note">Sources: Federal Reserve Bank of New York and US Department of the Treasury. The data of the New York Fed are subject to the Terms of Use posted at newyorkfed.org; the New York Fed is not responsible for their publication by this app and does not endorse it. The difference shown is this app's calculation. Each figure is drawn from the day it could be used, days after the day it describes.</p>
        </>}
      </div>
    </div>
  );
}
