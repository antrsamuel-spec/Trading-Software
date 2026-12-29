/** "BTC RISK SIZE": how large a position may be for the money one is prepared to lose (OBRIUM item 10). */
import { useState } from "react";

import { drawingsFor } from "../chart/drawings";
import { fromDrawing, sizePosition, type SizeInput } from "../options/sizing";

type Form = Record<"account" | "risk" | "entry" | "stop" | "target" | "leverage" | "entryFee" | "exitFee" | "targetFee" | "slippage" | "funding" | "maintenance", string>
  & { side: "long" | "short"; riskMode: "percent" | "money"; margin: "isolated" | "cross" };
const START: Form = { side: "long", riskMode: "percent", margin: "isolated", account: "10000", risk: "1", entry: "", stop: "", target: "", leverage: "5",
  entryFee: "0.05", exitFee: "0.05", targetFee: "0.02", slippage: "0.02", funding: "0", maintenance: "0.5" };
// Kept while the page is open, so moving between views loses nothing.
let kept: Form = START;

const number = (s: string) => (s.trim() === "" ? Number.NaN : Number(s.replace(",", ".")));
const show = (n: number, digits = 2) => n.toLocaleString("en-US", { maximumFractionDigits: digits });
const price = (n: number) => show(n, n >= 100 ? 2 : 6);

export function SizeScreen({ i, symbol }: { i: number; symbol: string }) {
  const [f, setForm] = useState<Form>(kept);
  const put = (p: Partial<Form>) => setForm((o) => (kept = { ...o, ...p }));
  const drawn = drawingsFor(symbol).map(fromDrawing).filter((d): d is NonNullable<ReturnType<typeof fromDrawing>> => !!d);
  const last = drawn[drawn.length - 1];
  const input: SizeInput = { side: f.side, riskMode: f.riskMode, margin: f.margin, account: number(f.account), risk: number(f.risk), entry: number(f.entry), stop: number(f.stop),
    target: f.target.trim() === "" ? null : number(f.target), leverage: number(f.leverage), entryFee: number(f.entryFee), exitFee: number(f.exitFee), targetFee: number(f.targetFee),
    slippage: number(f.slippage), funding: number(f.funding), maintenance: number(f.maintenance) };
  const r = f.entry && f.stop ? sizePosition(input) : "Type an entry and a stop, or fill them from a long or short drawn on the chart.";
  const field = (key: keyof Form, label: string, unit = "") => (
    <label>{label}<input type="text" inputMode="decimal" data-size={key} value={f[key]} onChange={(e) => put({ [key]: e.target.value } as Partial<Form>)} />{unit && <small>{unit}</small>}</label>
  );
  const row = (label: string, value: string, id: string) => <tr key={id}><td>{label}</td><td data-out={id}>{value}</td></tr>;
  return (
    <div className="term-scroll size-screen" id={`size-${i}`}>
      <form className="size-form" onSubmit={(e) => e.preventDefault()}>
        <label>Side<select data-size="side" value={f.side} onChange={(e) => put({ side: e.target.value as Form["side"] })}><option value="long">Long</option><option value="short">Short</option></select></label>
        {field("account", "Account", "USDT")}
        <label>Risk as<select data-size="riskMode" value={f.riskMode} onChange={(e) => put({ riskMode: e.target.value as Form["riskMode"] })}><option value="percent">percent of account</option><option value="money">money</option></select></label>
        {field("risk", "Risk", f.riskMode === "percent" ? "%" : "USDT")}
        {field("entry", "Entry")}{field("stop", "Stop")}{field("target", "Target")}
        {field("leverage", "Leverage", "×")}
        <label>Margin<select data-size="margin" value={f.margin} onChange={(e) => put({ margin: e.target.value as Form["margin"] })}><option value="isolated">isolated</option><option value="cross">cross, no other positions</option></select></label>
        {field("entryFee", "Fee to enter", "%")}{field("exitFee", "Fee at the stop", "%")}{field("targetFee", "Fee at the target", "%")}
        {field("slippage", "Slippage each way", "%")}{field("funding", "Funding while held", "%")}{field("maintenance", "Maintenance margin", "%")}
      </form>
      {last && <button type="button" className="btn ghost" data-size="draw" onClick={() => put({ side: last.side, entry: String(last.entry), stop: String(last.stop), target: String(last.target) })}>Fill from the {last.side} drawn on the {symbol} chart</button>}
      {typeof r === "string" ? <p className="muted term-note" data-out="problem">{r}</p> : (
        <>
          {r.warnings.map((w) => <div key={w} className="banner" role="alert">{w}</div>)}
          <table className="term-table"><tbody>
            {row("Position size", `${show(r.size, 6)} ${symbol}`, "size")}
            {row("Position value", `${show(r.notional)} USDT`, "notional")}
            {row("Margin needed", `${show(r.margin)} USDT`, "margin")}
            {row("Loss at the stop, costs included", `${show(r.lossAtStop)} USDT (${show(r.costsAtStop)} of it costs)`, "loss")}
            {row("Reward to risk", r.rewardRisk === null ? "no target" : `${show(r.rewardRisk)} to 1`, "rr")}
            {row("Break-even price", price(r.breakEven), "breakeven")}
            {row("Liquidation price (estimate)", r.liquidation === null ? "none while the account covers it" : price(r.liquidation), "liquidation")}
          </tbody></table>
        </>
      )}
      <p className="muted small">Arithmetic on your own numbers, not advice. The liquidation price is an estimate from the maintenance margin you type: the exchange's real tiers depend on the coin and the position value and are not read here, so check them in its contract rules. Fees shown at first are examples; use your own. No orders are sent.</p>
    </div>
  );
}
