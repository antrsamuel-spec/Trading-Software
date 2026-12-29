/** Position size from the money at risk (OBRIUM item 10): size = risk / (distance to the stop + costs per unit). */
export interface SizeInput {
  side: "long" | "short";
  account: number;
  riskMode: "percent" | "money";
  risk: number;
  entry: number;
  stop: number;
  target: number | null;
  leverage: number;
  margin: "isolated" | "cross";
  /** All of these are percent: the three fees of the position's value, slippage on entry and on the way out,
   *  funding over the whole holding time (positive: longs pay), and the maintenance margin rate. */
  entryFee: number;
  exitFee: number;
  targetFee: number;
  slippage: number;
  funding: number;
  maintenance: number;
}
export interface Sized {
  riskMoney: number; size: number; notional: number; margin: number; lossAtStop: number; costsAtStop: number;
  rewardRisk: number | null; breakEven: number; liquidation: number | null; warnings: string[];
}

/** The result, or one sentence saying which entry is wrong. */
export function sizePosition(x: SizeInput): Sized | string {
  const rates = [x.entryFee, x.exitFee, x.targetFee, x.slippage, x.maintenance];
  if (![x.account, x.risk, x.entry, x.stop, x.leverage].every((n) => Number.isFinite(n) && n > 0)) return "Fill in account, risk, entry, stop and leverage with numbers above zero.";
  if (!rates.every((n) => Number.isFinite(n) && n >= 0 && n < 50) || !Number.isFinite(x.funding) || Math.abs(x.funding) >= 50) return "Fees, slippage, funding and maintenance margin are percentages; one of them is missing or far too large.";
  if (x.leverage < 1) return "Leverage starts at 1.";
  const dir = x.side === "long" ? 1 : -1;
  if (dir * (x.entry - x.stop) <= 0) return `For a ${x.side}, the stop must be ${x.side === "long" ? "below" : "above"} the entry.`;
  if (x.target !== null && !(Number.isFinite(x.target) && dir * (x.target - x.entry) > 0)) return `For a ${x.side}, the target must be ${x.side === "long" ? "above" : "below"} the entry, or empty.`;
  const fe = x.entryFee / 100, fx = x.exitFee / 100, ft = x.targetFee / 100, s = x.slippage / 100, f = (x.funding / 100) * dir, m = x.maintenance / 100;
  const riskMoney = x.riskMode === "percent" ? (x.account * x.risk) / 100 : x.risk;
  const distance = Math.abs(x.entry - x.stop);
  const costs = x.entry * (fe + s + f) + x.stop * (fx + s);
  const unit = distance + costs;
  if (!(unit > 0)) return "The expected funding pays more than the whole distance to the stop: check it.";
  const size = riskMoney / unit, notional = size * x.entry, margin = notional / x.leverage;
  const reward = x.target === null ? null : Math.abs(x.target - x.entry) - x.entry * (fe + s + f) - x.target * ft;
  const breakEven = (x.entry * (1 + dir * (fe + s + f))) / (1 - dir * (fx + s));
  // Isolated: only the position's own margin stands behind it. Cross: the whole account, with no other positions.
  const behind = x.margin === "isolated" ? margin : x.account;
  const liq = (x.entry * size - dir * behind) / (size * (1 - dir * m));
  const liquidation = liq > 0 ? liq : null;
  const warnings: string[] = [];
  if (liquidation !== null && dir * (liquidation - x.stop) >= 0) warnings.push("The estimated liquidation price is reached before the stop: the stop would never be used. Lower the leverage or move the stop.");
  if (margin > x.account) warnings.push("The margin needed is more than the account: this size cannot be opened.");
  return { riskMoney, size, notional, margin, lossAtStop: size * unit, costsAtStop: size * costs, rewardRisk: reward === null ? null : reward / unit, breakEven, liquidation, warnings };
}

/** Entry, target and stop of a long or short drawn on the chart. */
export function fromDrawing(d: { kind: string; a: { price: number }; b?: { price: number }; more?: { price: number }[] }): { side: "long" | "short"; entry: number; target: number; stop: number } | null {
  if ((d.kind !== "long" && d.kind !== "short") || !d.b || !d.more?.[0]) return null;
  return { side: d.kind, entry: d.a.price, target: d.b.price, stop: d.more[0].price };
}
