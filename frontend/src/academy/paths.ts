/**
 * Academy paths (D-194): for one kind of trading, the lessons that matter for it, in clear sections and in the order to
 * learn them. Lessons that will not matter on that path are left out. The basics (reading price and this app's charts)
 * are offered on top and can be skipped. No imports: also usable under Node.
 */

export interface PathSection { title: string; why: string; lessons: string[] }
export interface LearningPath { id: string; title: string; summary: string; sections: PathSection[] }

const words = (text: string): string[] => text.trim().split(/\s+/);
const section = (title: string, why: string, lessons: string): PathSection => ({ title, why, lessons: words(lessons) });

export const BASICS: PathSection = section("The basics: reading price and this app's charts",
  "What you are looking at, what a candle says and how the screen works. Skip this if you already read charts and know the app.",
  "markets ticks candles timeframes sessions volume terminal-commands chart-tour chart-layouts live-charts freshness data-quality rolls workspace");

const risk = section("Orders, costs and risk", "How orders fill, what they cost and how large a position may be. This keeps an account alive.",
  "orders costs stops-targets sizing leverage expectancy drawdown survival");
const orderFlow = section("Order flow", "Who is buying and selling right now, and how urgently.",
  "aggressor book-engine participants dom-buttons dom-reading heatmap-buttons heatmap-reading footprint-buttons footprint-reading delta imbalances poc hvn absorption footprint-playbook tape-mastery orderflow-session");
const setups = section("Trade setups", "What you see, turned into exact rules with a point where you are wrong.",
  "setup-anatomy setup-pullback setup-breakout setup-reversal");
const testing = section("Testing your ideas", "Find out whether a rule was more than luck before money is on it.",
  "backtest-basics backtest-buttons backtest-results statistics overfitting");
const working = (title: string, lessons: string) => section(title, "A plan you follow and a record you check.", lessons);
const WORK = "trading-plan trade-lifecycle trade-management journal psychology trader-routine practice-plan custody taxes going-live capstone";

export const PATHS: LearningPath[] = [
  { id: "day", title: "Day trader", summary: "Trades opened and closed the same day, with order flow to time them.", sections: [
    risk,
    section("Reading the market", "Where price is in its day, and which levels others watch.", "structure levels volatility vwap context positioning gamma"),
    orderFlow,
    setups,
    section("The day around you", "What is scheduled, what is moving and where to look.", "calendar news time-quarters terminal-functions market-monitor screener coin-pages"),
    testing,
    working("Working as a day trader", WORK),
  ] },
  { id: "scalp", title: "Scalper", summary: "Many short trades, read from the order book and the footprint.", sections: [
    section("Costs and risk first", "With many small trades, fees and slippage decide the result.", "orders costs stops-targets sizing leverage expectancy drawdown survival"),
    orderFlow,
    section("Levels and timing", "Where short moves start and stop.", "structure levels vwap volatility sessions time-quarters calendar news"),
    section("Testing what you see", "Order flow patterns can be tested too.", "backtest-basics backtest-buttons backtest-results statistics overfitting orderflow-strategies"),
    working("Working as a scalper", "trading-plan trade-management journal psychology trader-routine practice-plan custody going-live"),
  ] },
  { id: "prop", title: "Prop firm trader", summary: "Passing and keeping a funded account: the loss limits come first.", sections: [
    section("Not breaking the limits", "A funded account ends at its loss limit. Size and drawdown are the first subject.",
      "orders costs stops-targets sizing leverage expectancy drawdown survival stress-tests"),
    section("Reading the market", "Levels and volatility for entries with a clear stop.", "structure levels volatility vwap context positioning"),
    orderFlow,
    setups,
    section("Days to be careful", "Scheduled news can move through a stop.", "calendar news"),
    section("Proving an edge", "A rule should hold in a test before it is traded against a limit.", "backtest-basics backtest-buttons backtest-results statistics overfitting robustness process"),
    working("Working towards funding", "trading-plan trade-lifecycle trade-management journal psychology trader-routine practice-plan notes-and-files taxes going-live capstone"),
  ] },
  { id: "swing", title: "Swing trader", summary: "Trades held for days or weeks, with the bigger picture in view.", sections: [
    section("Orders, costs and risk", "Held positions pay funding and can gap: size them for it.", "orders costs stops-targets sizing leverage expectancy drawdown survival stress-tests"),
    section("Reading the market", "Trends, levels and what positioning says.", "structure levels moving-averages momentum volatility context positioning"),
    setups,
    section("The bigger picture", "Rates, the dollar and liquidity move every market over weeks.",
      "world-economy us-figures inflation-parts yield-curve real-yields rate-path currency-strength oil-gas edge-liquidity edge-cot calendar news"),
    section("Finding markets", "What is strong, what moves together, and markets beyond coins.",
      "market-monitor screener coin-pages home-market closed-exchange strength daily-multiple one-bet-or-ten"),
    section("Testing your ideas", "Including what holding costs.", "backtest-basics backtest-buttons backtest-results statistics overfitting robustness portfolios test-payments"),
    working("Working as a swing trader", "trading-plan trade-lifecycle trade-management journal psychology practice-plan custody taxes going-live capstone"),
  ] },
  { id: "options", title: "Options and gamma", summary: "Reading the options market and what it forces others to do.", sections: [
    risk,
    section("Reading the market", "The levels and ranges the options picture is laid over.", "structure levels volatility positioning"),
    section("Options on the screen", "Gamma, expiries, flow and expected ranges, each on its page.",
      "options-terminal gamma strike-map expiry-map gamma-field vanna-charm option-flow gamma-state expected-range"),
    section("How options are priced", "Payoffs, the Greeks and implied volatility, with Python you run here.",
      "q-options q-binomial q-black-scholes q-greeks q-delta-hedging q-implied-vol"),
    testing,
    working("Working as a trader", "trading-plan trade-management journal psychology going-live"),
  ] },
  { id: "system", title: "Systematic and quant", summary: "Rules in code, tested with statistics, run without opinion.", sections: [
    section("Costs and risk", "What a rule must earn before it earns anything.", "orders costs stops-targets sizing leverage expectancy drawdown survival"),
    section("Testing ideas honestly", "Builder, Backtest, Optimize and Robustness.",
      "edge-map signal-lab builder-basics builder-buttons builder-recipes backtest-basics backtest-buttons backtest-results statistics overfitting robustness orderflow-strategies portfolios process time-quarters data-files"),
    section("Looking for an edge", "Conditions, luck, seasons, pairs and locked tests.",
      "edge-events edge-luck edge-scan edge-seasons edge-lead edge-like edge-pairs edge-journey edge-other edge-cot edge-spot edge-liquidity edge-mood edge-forward"),
    section("Mathematical foundations", "The tools every method rests on.",
      "q-returns q-probability q-distributions q-moments q-averages q-calculus q-optimisation q-vectors q-matrices q-simulation"),
    section("Statistics and time series", "Estimates, tests and forecasts.",
      "q-estimators q-likelihood q-hypothesis q-bootstrap q-regression q-regression-traps q-multiple-testing q-bayesian q-robust q-test-design q-stationarity q-dependence q-arma q-forecasting q-ewma q-garch q-regimes q-cointegration q-kalman q-high-frequency"),
    section("Derivatives, portfolios and machine learning", "Pricing, sizing many edges together, and flexible models with their traps.",
      "q-brownian q-ito q-options q-binomial q-black-scholes q-greeks q-delta-hedging q-implied-vol q-mc-pricing q-futures-perps q-mean-variance q-estimation-error q-risk-parity q-factor-models q-var-es q-drawdowns q-leverage-growth q-correlation-regimes q-performance q-construction q-ml-problem q-regularisation q-cv-time q-classification q-trees q-features-labels q-ml-evaluation q-ml-overfitting q-unsupervised q-neural-nets"),
    section("Research craft and documented edges", "Turning all of it into a working practice.",
      "q-spreads q-impact q-order-flow q-execution q-market-making q-realism q-research-design q-data-pitfalls q-capacity q-deployment q-trend q-carry q-xs-momentum q-breadth q-two-legs q-margin-sim q-locked-rules"),
    working("Working as a trader", "trading-plan journal custody taxes going-live capstone"),
  ] },
  { id: "macro", title: "Longer term and macro", summary: "Positions held for months, led by the economy more than by the chart.", sections: [
    section("Costs and risk", "Size and survival matter at every speed.", "orders costs sizing leverage drawdown survival stress-tests"),
    section("The long view on a chart", "Trends and levels on the daily and weekly chart.", "structure levels moving-averages context"),
    section("The world economy", "Figures, rates, currencies and raw materials.",
      "world-economy us-figures inflation-parts yield-curve real-yields rate-path currency-strength oil-gas straits one-year-chain edge-liquidity calendar news"),
    section("Shares, gold and oil", "Contracts on markets that close, and what moves together.",
      "home-market closed-exchange strength daily-multiple one-bet-or-ten test-payments"),
    section("Holding several things", "A portfolio instead of a single bet.", "portfolios q-mean-variance q-risk-parity q-drawdowns q-correlation-regimes"),
    working("Working over months", "trading-plan journal psychology notes-and-files custody taxes going-live"),
  ] },
];

export const PATH_BY_ID = new Map(PATHS.map((p) => [p.id, p]));

/** The sections of a path as they are shown: the basics on top where wanted, and no lesson twice. */
export function pathSections(path: LearningPath, basics: boolean): PathSection[] {
  const seen = new Set<string>(basics ? [] : BASICS.lessons);
  return (basics ? [BASICS, ...path.sections] : path.sections).flatMap((s) => {
    const lessons = s.lessons.filter((id) => !seen.has(id));
    for (const id of lessons) seen.add(id);
    return lessons.length ? [{ ...s, lessons }] : [];
  });
}
