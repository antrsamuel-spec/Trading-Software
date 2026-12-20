import { describe, expect, it } from "vitest";

import type { LoadStep } from "./api";
import { modeOf } from "./components/BacktestModes";
import { loadInSteps, RANKING_START, rankingRequest, rankingRule, rankingWords } from "./components/RankingBacktest";
import { TWO_LEG_START, twoLegRequest, twoLegRule, twoLegWords } from "./components/TwoLegBacktest";
import { fingerprint } from "./trials";

describe("ranking backtest form", () => {
  it("turns the form into a request and explains mistakes", () => {
    const r = rankingRequest(RANKING_START);
    expect(r).toMatchObject({ score: "return", lookback: 21, hold: 7, universe: 30, picks: 6, days: 365 });
    expect(r.cost).toBeCloseTo(0.0008, 10);
    expect(() => rankingRequest({ ...RANKING_START, picks: "16" })).toThrow("Coins per side: enter a whole number from 1 to 15.");
    expect(() => rankingRequest({ ...RANKING_START, lookback: "x" })).toThrow("Lookback");
    expect(() => rankingRequest({ ...RANKING_START, hold: "1.5" })).toThrow("whole number");
    expect(rankingRequest({ ...RANKING_START, score: "funding", skip: "5" }).skip).toBe(0); // hidden then, so not used
  });

  it("counts another setting as another rule, but not a longer history or other costs", () => {
    const id = (p: object) => fingerprint(rankingRule(rankingRequest({ ...RANKING_START, ...p })));
    expect(id({ days: 1095, fee: "0.02", capital: "5000" })).toBe(id({}));
    for (const p of [{ lookback: "28" }, { picks: "5" }, { reverse: true }, { side: "long" }, { weighting: "inverse_vol" }]) expect(id(p)).not.toBe(id({}));
  });

  it("says in words what is bought and shorted", () => {
    expect(rankingWords(rankingRequest(RANKING_START))).toBe("30 largest coins by past return over 21 days: buy the 6 highest, short the 6 lowest, every 7 days");
    expect(rankingWords(rankingRequest({ ...RANKING_START, score: "funding", reverse: true, side: "short", hold: "1" }))).toContain("short the 6 highest, every 1 day");
  });

  it("loads step by step, waits when told to, and can be stopped", async () => {
    const step = (p: Partial<LoadStep>): LoadStep => ({ stage: "candles", done: 1, total: 4, wait: 0, ready: false, ...p });
    const answers = [step({}), step({ stage: "funding", wait: 20 }), step({ ready: true })], said: string[] = [], rests: number[] = [];
    const rest = async (ms: number) => { rests.push(ms); };
    expect(await loadInSteps(async () => answers.shift()!, (t) => said.push(t), () => false, rest)).toBe(true);
    expect(said).toEqual(["Daily candles: 1 of 4", "Funding payments: 1 of 4. Binance allows no more requests for now; going on in 20 s"]);
    expect(rests).toEqual([150, 20000]);
    let calls = 0;
    expect(await loadInSteps(async () => { calls += 1; return step({}); }, () => {}, () => calls >= 2, rest)).toBe(false);
    expect(calls).toBe(2);
  });

  it("knows which part of the tab a tour points at", () => {
    expect([modeOf("rk-run"), modeOf("bt-lock"), modeOf("tl-run")]).toEqual(["ranking", "one", "two-legs"]);
  });
});

describe("two-leg backtest form", () => {
  const start = { ...TWO_LEG_START, symbol: "BTC" };
  it("turns percentages into shares and explains mistakes", () => {
    const r = twoLegRequest(start);
    expect(r).toMatchObject({ symbol: "BTC", mode: "always", leverage: 2, refill: 0.5, maintenance: 0.01 });
    expect(r.spot_cost).toBeCloseTo(0.0012, 10);
    expect(r.perp_cost).toBeCloseTo(0.0007, 10);
    expect(() => twoLegRequest({ ...start, leverage: "50" })).toThrow("Leverage: enter a number from 1 to 20.");
    expect(() => twoLegRequest({ ...start, mode: "signal", enter: "5", leave: "6" })).toThrow("Close below");
  });
  it("hidden settings do not make another rule, visible ones do", () => {
    const id = (p: object) => fingerprint(twoLegRule(twoLegRequest({ ...start, ...p })));
    expect(id({ enter: "20", days: 90, spotFee: "0" })).toBe(id({}));
    expect(id({ mode: "signal", enter: "20" })).not.toBe(id({ mode: "signal" }));
    for (const p of [{ leverage: "3" }, { refill: "0" }, { symbol: "ETH" }, { mode: "signal" }]) expect(id(p)).not.toBe(id({}));
    expect(twoLegWords(twoLegRequest({ ...start, mode: "signal" }))).toBe("BTC: spot against the perpetual, 2x, open when 7 days of funding average above 10 % a year, close below 0 %, margin refilled at 50 % of its start");
  });
});
