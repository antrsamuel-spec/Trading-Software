/**
 * Academy structure (D-090): required phases in the order to learn them, then optional
 * tracks sorted by how relevant they are to working with this app. No imports: also used
 * by the Obsidian note generator under Node.
 */

export interface Track {
  id: string;
  title: string;
  kind: "core" | "elective";
  /** Core: phase number (learn in this order). Electives: tie-breaker after relevance. */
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
    blurb: "The order book, the ladder, heatmaps, footprints and the trade list: how each works, every button, and how to read them together.",
    why: "Order flow is the app's focus. It shows who trades, how urgently, and what a candle hides." },
  { id: "p4", kind: "core", order: 4, relevance: 0, title: "Orders, costs and risk",
    blurb: "How orders fill, what trading costs, stops, targets, sizing and drawdowns.",
    why: "Costs and risk decide whether an idea survives. Most ideas die here, and that is useful to know early." },
  { id: "p5", kind: "core", order: 5, relevance: 0, title: "Testing ideas honestly",
    blurb: "Backtests, results, optimisation, robustness and the statistics behind them.",
    why: "A backtest can lie in many ways. This phase teaches you to catch it." },
  { id: "e-mastery", kind: "elective", order: 0, relevance: 5, title: "Master the edge tools",
    blurb: "Where an edge can come from, positioning data, and every setting of the testing tools.",
    why: "The same data is useful or misleading depending on how well you know how it is made." },
  { id: "e-builder", kind: "elective", order: 1, relevance: 5, title: "Strategy builder workshop",
    blurb: "Build, save, test and optimise your own strategies without code.",
    why: "The fastest way to turn an idea into a test in this app." },
  { id: "e-indicators", kind: "elective", order: 2, relevance: 5, title: "Technical indicators",
    blurb: "Moving averages, momentum, volatility bands and VWAP, drawn on real data.",
    why: "The builder offers 139 indicators; these few are the ones most strategies start from." },
  { id: "e-signal", kind: "elective", order: 3, relevance: 5, title: "Signal lab",
    blurb: "Check whether a number predicts anything before you build on it.",
    why: "Cheap, honest answers before you spend time on a strategy." },
  { id: "e-positioning", kind: "elective", order: 4, relevance: 4, title: "Crypto positioning data",
    blurb: "Funding, open interest, long/short ratios and DVOL: free data few people use well.",
    why: "Free information about how other traders are positioned, with the timing traps handled." },
  { id: "e-structure", kind: "elective", order: 5, relevance: 4, title: "Market structure",
    blurb: "Trends, ranges, swing points, support, resistance and key prior levels.",
    why: "The vocabulary most discretionary traders use, made precise enough to test." },
  { id: "e-portfolio", kind: "elective", order: 6, relevance: 3, title: "Portfolios",
    blurb: "Combining strategies and markets; correlation and diversification.",
    why: "Several modest, unrelated strategies are often steadier than one great-looking one." },
  { id: "e-gamma", kind: "elective", order: 7, relevance: 3, title: "Options gamma levels",
    blurb: "What dealer hedging is, how the estimates are made and their limits.",
    why: "A popular idea on crypto charts; useful context once you know what it assumes." },
  { id: "e-process", kind: "elective", order: 8, relevance: 2, title: "Process and psychology",
    blurb: "A research routine, a journal, and the mental side of trading.",
    why: "Good tools only help with a process that stops you fooling yourself." },
  { id: "e-workspace", kind: "elective", order: 9, relevance: 1, title: "Make the app yours",
    blurb: "Layouts, colour themes and how the Academy itself works.",
    why: "Comfort matters when you spend hours looking at charts." },
];

export const TAB_LABELS: Record<string, string> = {
  chart: "Chart", news: "News", research: "Research", builder: "Builder", backtest: "Backtest", optimize: "Optimize",
  robustness: "Robustness", portfolio: "Portfolio", appearance: "Appearance", academy: "Academy",
};

/** Core phases first (in phase order), then electives by relevance (highest first). */
export function orderedTracks(): Track[] {
  const core = TRACKS.filter((t) => t.kind === "core").sort((a, b) => a.order - b.order);
  const electives = TRACKS.filter((t) => t.kind === "elective").sort((a, b) => b.relevance - a.relevance || a.order - b.order);
  return [...core, ...electives];
}

export function trackLabel(track: Track): string {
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
