/**
 * Academy structure (D-090): required phases in the order to learn them, then optional
 * tracks sorted by how relevant they are to working with this app. No imports: also used
 * by the Obsidian note generator under Node.
 */

export interface Track {
  id: string;
  title: string;
  kind: "core" | "quant" | "elective";
  /** Core and quant: number (learn in this order). Electives: tie-breaker after relevance. */
  order: number;
  /** Electives only: 5 = most relevant to this app. */
  relevance: number;
  blurb: string;
  /** Why this track matters, shown on the Academy home page. */
  why: string;
}

export const TRACKS: Track[] = [
  { id: "p1", kind: "core", order: 1, relevance: 0, title: "Market foundations",
    blurb: "What you are trading, how prices move and how to read a candle.",
    why: "Everything else in the app assumes you can read a chart and know what a move is worth." },
  { id: "p2", kind: "core", order: 2, relevance: 0, title: "Reading this app's chart",
    blurb: "Freshness, provisional bars, contract rolls and data checks.",
    why: "The chart tells you how old and how complete its data is. Misreading that misleads every later step." },
  { id: "p3", kind: "core", order: 3, relevance: 0, title: "Order flow",
    blurb: "The orderbook, heatmaps, footprints and the trade list: how each works, every button, and how to read them together.",
    why: "Order flow is the app's focus. It shows who trades, how urgently, and what a candle hides." },
  { id: "p4", kind: "core", order: 4, relevance: 0, title: "Orders, costs and risk",
    blurb: "How orders fill, what trading costs, position size, leverage, expectancy, losing streaks and news.",
    why: "Costs and risk decide whether an idea survives. This phase keeps your account alive." },
  { id: "p5", kind: "core", order: 5, relevance: 0, title: "Reading markets and trade setups",
    blurb: "Structure, levels, volatility, indicators and positioning, put together into three complete setups.",
    why: "Seeing is not enough: here what you see becomes exact rules with a point where you are wrong." },
  { id: "p6", kind: "core", order: 6, relevance: 0, title: "Testing ideas honestly",
    blurb: "Research, Builder, Backtest, Optimize, Robustness and Portfolio: every button, and the statistics behind them.",
    why: "A backtest can lie in many ways. This phase teaches you to catch it." },
  { id: "p7", kind: "core", order: 7, relevance: 0, title: "Working as a trader",
    blurb: "A trading plan, one trade from start to finish, managing trades, a journal, a routine, exchange risk and taxes, and the gates before real money.",
    why: "Knowledge becomes trading only through a plan you follow and a record you check." },
  { id: "q1", kind: "quant", order: 1, relevance: 0, title: "Mathematical foundations",
    blurb: "Returns and compounding, probability, distributions, moments, the laws of averages, calculus, optimisation, matrices and simulation, each with Python you run here.",
    why: "Every quant method rests on these tools. Without them a backtest, a volatility model or a position size is a number you cannot check." },
  { id: "q2", kind: "quant", order: 2, relevance: 0, title: "Statistics and inference",
    blurb: "Estimators, likelihood, hypothesis tests and power, the bootstrap, regression and its traps, multiple testing, Bayesian shrinkage, robust statistics and honest test design.",
    why: "A backtest is an estimate from one noisy sample. This part teaches you to measure how much of it is skill and how much is luck." },
  { id: "q3", kind: "quant", order: 3, relevance: 0, title: "Time series",
    blurb: "Stationarity, testing for dependence, ARMA models, honest forecasting, EWMA and GARCH volatility, structural breaks, cointegration, the Kalman filter and intraday data.",
    why: "Markets are sequences, not independent draws. Most of what can be forecast is volatility, and most false discoveries come from ignoring time order." },
  { id: "q4", kind: "quant", order: 4, relevance: 0, title: "Stochastic calculus and derivatives",
    blurb: "Brownian motion, Itô's lemma, options and no-arbitrage, binomial trees, Black–Scholes, the Greeks, delta hedging, implied volatility, Monte Carlo pricing, futures and perpetual funding.",
    why: "Options, futures and perpetuals are priced by replication, not by forecasting. Knowing how lets you read what their prices say and what their risks are." },
  { id: "q5", kind: "quant", order: 5, relevance: 0, title: "Portfolios and risk",
    blurb: "Mean–variance and its pitfalls, shrinkage, risk parity, factor models, VaR and expected shortfall, drawdowns, Kelly leverage, changing correlations, honest performance measurement and practical construction.",
    why: "Several modest, different edges combined and sized well beat one great-looking backtest. This part shows how, and how to survive the bad days." },
  { id: "q6", kind: "quant", order: 6, relevance: 0, title: "Machine learning",
    blurb: "The learning problem, ridge and lasso, cross-validation for time series, classification and calibration, trees and boosting, features and labels, from predictions to profits, overfitting the search, clustering and neural networks.",
    why: "Flexible models find patterns in anything, including noise. This part teaches the methods together with the discipline that separates a real signal from an overfitted one." },
  { id: "q7", kind: "quant", order: 7, relevance: 0, title: "Research craft and microstructure",
    blurb: "Spreads and their estimators, price impact, the statistics of order flow, optimal execution, market making, realistic backtests, research design, data pitfalls, capacity and decay, and taking a strategy live.",
    why: "An edge exists only after costs, at a size the market can absorb, in data that were really available. This part turns everything before it into a working research practice." },
  { id: "q8", kind: "quant", order: 8, relevance: 0, title: "Documented edges",
    blurb: "Trend, carry and momentum with their evidence and their decay, ranking many coins at once, hedged two-leg trades with funding and margin, and rules locked before the test.",
    why: "You do not have to guess with indicators. A few effects have been documented for decades; this part shows what is left of them, how to code them and how to test them without fooling yourself." },
  { id: "e-edge", kind: "elective", order: 1, relevance: 5, title: "Looking for an edge",
    blurb: "What followed a condition, how much of it is luck, 129 ideas at once, hours and months, who moves first, similar times, pairs, another market, futures positions, the spot market, dollar liquidity, mood and attention, locked tests, and one idea followed from the first look to the last test. With the results of our own runs, the bad ones included.",
    why: "Everybody can find a rule that worked. This track shows how to find out whether it was more than luck, whether it pays its costs, and whether it was still there afterwards. Most ideas end on the way, and you will see where." },
  { id: "e-options", kind: "elective", order: 1, relevance: 4, title: "Reading the options market",
    blurb: "Walls, expiries and the gamma field in two and three dimensions, vanna and charm, option flow, the gamma state and expected ranges, each on the page of the app that shows it.",
    why: "Those who sold options have to trade the coin itself to stay safe. Where they must do that, and how much, can be estimated, and tested against what the price did next." },
  { id: "e-macro", kind: "elective", order: 2, relevance: 4, title: "Reading the world economy",
    blurb: "US figures, inflation taken apart, yield curves, real yields, the path of the key rate, currencies, oil and gas, and the straits all of it has to pass.",
    why: "Interest rates and the dollar move every market, coins included. This track shows where the numbers come from, how they hang together, and where the chain breaks." },
  { id: "e-markets", kind: "elective", order: 3, relevance: 4, title: "Shares, gold and oil around the clock",
    blurb: "What a contract on a share really is, nights and weekends, who is strong, leveraged funds, what moves together, and payments inside a test, each with real numbers of the past year.",
    why: "About 260 markets here are not coins. They follow exchanges that close, pay dividends, split and multiply. Whoever knows how can use them and does not mistake their peculiarities for signals." },
  { id: "e-workspace", kind: "elective", order: 1, relevance: 1, title: "Make the app yours",
    blurb: "Layouts, colour themes and how the Academy itself works.",
    why: "Comfort matters when you spend hours looking at charts." },
];

export const TAB_LABELS: Record<string, string> = {
  terminal: "Terminal", chart: "Chart window", news: "News window", research: "Research window", builder: "Builder window", backtest: "Backtest window", optimize: "Optimize window",
  robustness: "Robustness window", portfolio: "Portfolio window", appearance: "Appearance page", academy: "Academy page",
};
/** The tab of the app a tour stop is seen on: charts and tools are windows of the desktop. */
export const shownOn = (tab: string): string => (tab === "appearance" || tab === "academy" ? tab : "terminal");

/** Core phases first (in phase order), then the quant track (D-110), then electives by relevance (highest first). */
export function orderedTracks(): Track[] {
  const core = TRACKS.filter((t) => t.kind === "core").sort((a, b) => a.order - b.order);
  const quant = TRACKS.filter((t) => t.kind === "quant").sort((a, b) => a.order - b.order);
  const electives = TRACKS.filter((t) => t.kind === "elective").sort((a, b) => b.relevance - a.relevance || a.order - b.order);
  return [...core, ...quant, ...electives];
}

export function trackLabel(track: Track): string {
  if (track.kind === "quant") return `Quant ${track.order} · ${track.title}`;
  return track.kind === "core" ? `Phase ${track.order} · ${track.title}` : track.title;
}

export function relevanceLabel(relevance: number): string {
  return ["", "Nice to have", "Useful", "Relevant", "Highly relevant", "Essential for this app"][relevance] ?? "";
}

/** Lessons in learning order: tracks as above, then each lesson's order inside its track. */
export function sortLessons<L extends { track: string; order: number }>(lessons: L[]): L[] {
  const rank = new Map(orderedTracks().map((t, i) => [t.id, i]));
  return [...lessons].sort((a, b) => (rank.get(a.track) ?? 99) - (rank.get(b.track) ?? 99) || a.order - b.order);
}
