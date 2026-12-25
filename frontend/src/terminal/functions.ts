/**
 * Every function of the terminal (D-123): one list for the command line, the panels, the help pages and the
 * Academy. A function is typed after a market ("BTC GP") and opens in the active panel; some open a tab instead.
 */
export type FnGroup = "Markets" | "One market" | "Charts" | "Live trading activity" | "Options and risk" | "Economy" | "News and events" | "Research tools" | "Terminal";
export const FN_GROUPS: FnGroup[] = ["Markets", "One market", "Charts", "Live trading activity", "Options and risk", "Economy", "News and events", "Research tools", "Terminal"];

export interface Fn {
  code: string;
  name: string;
  group: FnGroup;
  /** Other words that mean the same function. */
  also: string[];
  /** It shows one market and follows the loaded one. */
  market: boolean;
  /** Opens this tab of the app instead of a panel. */
  tab?: string;
  /** What it shows, in plain words (help page). */
  about: string;
  /** How to use it, one line each. */
  how: string[];
  /** What may follow the code. */
  arg?: string;
  /** Academy lesson that teaches it. */
  lesson?: string;
}

export const FUNCTIONS: Fn[] = [
  { code: "W", name: "Watchlist", group: "Markets", also: ["WATCH", "WATCHLIST", "MON", "MONITOR"], market: false, arg: "the name of one of your lists", lesson: "terminal-functions",
    about: "Your own lists of markets with live prices, the change over 24 hours, the day's range, volume and funding.",
    how: ["Click a market to load it into every panel with the same colour.", "Type a coin in the box to add it; the × removes it.",
      "Keep several lists: choose New list in the menu. W and a list's name opens that list.",
      "Click a column's title to sort by it; click again to turn the order around."] },
  { code: "MOST", name: "Biggest moves and most traded", group: "Markets", also: ["MOVERS", "GAINERS", "LOSERS"], market: false, lesson: "terminal-functions", arg: "UP, DOWN, VOL or FUND, and a sector such as DEFI",
    about: "Every perpetual on the exchange, ranked: biggest gains, biggest losses, most traded, highest and lowest funding.",
    how: ["Choose the ranking with the buttons, or type it: MOST DOWN.", "Very small markets jump easily. Set a smallest volume to leave them out.", "MOST UP AI ranks one sector only."] },
  { code: "EQS", name: "Market screener", group: "Markets", also: ["SCREEN", "SCREENER", "SCR"], market: false, arg: "conditions such as CHG7D>10 VOL>50M RSI<30, and SECTOR=AI", lesson: "screener",
    about: "Every market that fits all your conditions, live: change, volume, funding, RSI, distance from highs, lows and averages, volatility and the link to Bitcoin.",
    how: ["Choose a condition from the menu, or type it: EQS RSI<30 VOL>10M.", "Save this screen keeps the question; Make a watchlist keeps today's answer.", "Click a column's title to sort by it, a market to load it into the linked panels."] },
  { code: "MAP", name: "Market map", group: "Markets", also: ["TREEMAP", "IMAP"], market: false, arg: "FUND for funding instead of price", lesson: "market-monitor",
    about: "The whole market as one picture: each tile is a market, its size is the traded volume, its colour the change over 24 hours.",
    how: ["Click a tile to load that market into the linked panels.", "Click a sector's title to list its markets."] },
  { code: "SECT", name: "Sectors", group: "Markets", also: ["SECTOR", "SECTORS"], market: false, lesson: "market-monitor",
    about: "Which parts of the market rise and fall: change, how many coins take part, volume, and the best and worst coin of each.",
    how: ["Compare Change with Middle coin: far apart means that a few large coins make the move.", "Click a sector to list its markets."] },
  { code: "CORR", name: "Correlations", group: "Markets", also: ["CORRELATION", "MATRIX"], market: false, arg: "the name of one of your lists, and 7D, 30D, 90D or 1Y", lesson: "coin-pages",
    about: "How closely the coins of a watchlist move together, for every pair.",
    how: ["A number near 1 means that two coins rise and fall together: holding both spreads little risk.", "The average at the end of a line shows which coin moves most on its own.", "Click a number to compare the two."] },
  { code: "DES", name: "Description", group: "One market", also: ["DESCRIPTION", "INFO"], market: true, lesson: "terminal-functions",
    about: "One market on one page: live price, bid and ask, mark and index price, funding, open interest, performance over a year, and how many coins exist.",
    how: ["Open the line about the index price to see which exchanges it comes from, with their weights.", "The numbered list at the bottom opens other functions for the same market: click a line or type its number."] },
  { code: "HP", name: "Price history table", group: "One market", also: ["HISTORY", "PRICES"], market: true, arg: "a timeframe: 1D, 4H, 1H ...", lesson: "terminal-functions",
    about: "Finished candles as a table: open, high, low, close, change and volume. It can be saved as a file.",
    how: ["HP alone shows days; HP 1H shows hours.", "The ⤓ in the title bar saves exactly these rows, with times in UTC."] },
  { code: "FUND", name: "Funding history", group: "One market", also: ["FUNDING", "FRATE"], market: true, lesson: "terminal-functions",
    about: "What holders of long and short positions paid each other, what that would add up to over a year, and how far the contract was above or below the index price.",
    how: ["Above zero: longs paid shorts. Below zero: shorts paid longs.", "The yearly figure assumes that the average of the shown payments continues. It is not a forecast."] },
  { code: "OI", name: "Open interest", group: "One market", also: ["OPENINTEREST"], market: true, arg: "5M, 1H, 4H or 1D", lesson: "terminal-functions",
    about: "How many contracts are open, over time, who is long (all accounts and the largest ones), and whether buyers or sellers were in a hurry.",
    how: ["Rising open interest means new positions; falling means positions are being closed.", "The exchange keeps only about the last 30 days. HIST keeps years."] },
  { code: "COMP", name: "Compare", group: "One market", also: ["COMPARE", "RELATIVE"], market: true, arg: "other coins, and 7D, 30D, 90D or 1Y", lesson: "coin-pages",
    about: "Several coins on one scale, all starting at zero, with volatility, deepest fall and how closely each follows the first.",
    how: ["BTC COMP ETH SOL 1Y compares three coins over a year; up to six fit.", "The newest point moves with the live price."] },
  { code: "GP", name: "Price chart", group: "Charts", also: ["CHART", "GRAPH", "G", "GIP", "INTRADAY"], market: true, arg: "a timeframe: 1M, 5M, 1H, 1D ...", lesson: "chart-tour",
    about: "Candles with indicators and your drawings. The newest candle moves with every trade.",
    how: ["GP 5M sets the timeframe; GIP is short for GP 1M.", "Settings opens styles, scales and the range.", "To draw on it, open the Chart tab with CHARTS."] },
  { code: "FPC", name: "Footprint", group: "Charts", also: ["FOOTPRINT"], market: true, arg: "a timeframe: 1M, 5M, 15M ...", lesson: "footprint-reading",
    about: "The same live candles, opened into price rows of bought and sold volume.", how: ["Zoom in to read the numbers; drag to go back, up to 24 hours."] },
  { code: "HEAT", name: "Heatmap", group: "Charts", also: ["HEATMAP"], market: true, lesson: "heatmap-reading",
    about: "How the waiting orders change over time, live.", how: ["It records while it is open; nothing is stored."] },
  { code: "MDM", name: "Orderbook", group: "Live trading activity", also: ["DOM", "LADDER", "DEPTH", "BOOK", "ORDERBOOK"], market: true, lesson: "dom-reading",
    about: "The orders waiting at each price, candles of a few seconds and the list of trades, live.", how: ["View only: no orders can be sent from this app."] },
  { code: "QR", name: "Trade list", group: "Live trading activity", also: ["TAPE", "TRADES", "TS"], market: true, arg: "the smallest size in dollars", lesson: "tape-mastery",
    about: "Every trade as it happens: time, price and size, and how much was bought and sold in the last minute.",
    how: ["QR 100000 lists only trades from 100,000 dollars."] },
  { code: "OMON", name: "Option chain", group: "Options and risk", also: ["OPTIONS", "CHAIN"], market: true, arg: "an expiry such as 29JAN27, and ALL for every strike", lesson: "options-terminal",
    about: "Every option of a coin, live: bid, ask, fair price, volatility and delta, calls left and puts right. Without an expiry: all expiries with the move that options expect, and the most traded options.",
    how: ["Click an expiry for its options, and a mark price to open the calculator.", "BTC, ETH, SOL, XRP, HYPE, AVAX and TRX have options."] },
  { code: "OVME", name: "Option calculator", group: "Options and risk", also: ["PRICER", "CALC"], market: true, arg: "a structure such as STRADDLE, or legs: 29JAN27 +45000C -50000C", lesson: "options-terminal",
    about: "Price, Greeks, largest gain and loss and break-even of one option or of up to eight legs together, with a chart of gain and loss by price.",
    how: ["BTC OVME COLLAR builds a ready-made structure with listed strikes.", "Type legs yourself: an expiry, then strikes with C or P. -2x50000C sells two.", "What if: move price, volatility and time and watch the result.", "Add to RISK keeps the position for stress tests."] },
  { code: "OVDV", name: "Volatility surface", group: "Options and risk", also: ["SURFACE", "SKEW", "SMILE"], market: true, arg: "SMILE or TERM, and expiries", lesson: "options-terminal",
    about: "How much movement options pay for, at every strike and expiry: as a surface to turn, by strike, or by expiry.",
    how: ["Drag the surface to turn it, double-click to reset.", "Call − put below zero: protection against a fall costs more than the chance of a rise."] },
  { code: "GV", name: "Volatility, past and expected", group: "Options and risk", also: ["HVT", "HVG", "VOLATILITY"], market: true, arg: "LENGTH, and 1Y, 3Y or ALL", lesson: "options-terminal",
    about: "How much a coin really moved against what options expected, over time and for lengths of 10 to 180 days.",
    how: ["Calmer days says how unusual today is: 90 % means it was calmer on nine of ten days.", "Works for every coin; what options expected needs a coin with options."] },
  { code: "GEX", name: "Gamma by strike", group: "Options and risk", also: ["GAMMA", "WALLS"], market: true, arg: "NEXT, 7D, 30D or ALL, and SIZE, DELTA, VANNA, CHARM or THETA", lesson: "gamma",
    about: "What open options make hedging firms do, strike by strike: gamma, delta, vanna, charm and theta, the walls, the price at which the state changes, and in one row at the top what matters now. Estimated.",
    how: ["A long green bar above the price is a strike at which firms sell into a rise. A long red bar is a strike at which their hedging drives the price further.", "Pick how far ahead the options may end. Next shows only those that end soonest.", "The column 1 hour shows what changed. If the open options of an hour ago were written down it is exact, else it only knows price and time."] },
  { code: "GXM", name: "Gamma by expiry and coin", group: "Options and risk", also: ["EXPIRIES", "MAXPAIN"], market: true, arg: "3D or COINS, and SIZE, DELTA, VANNA, CHARM or THETA", lesson: "gamma",
    about: "The same numbers as a map: strikes against expiries, as a table or as a landscape in 3D, or seven coins side by side.",
    how: ["Read a column down: the framed cell is the strike that matters most on that day.", "Max pain is the price at which the options of one expiry together pay out least. It is a number to know, not a magnet that has to work.", "Coins: every coin is measured in percent from its own price, so they can be compared."] },
  { code: "GXF", name: "Gamma field", group: "Options and risk", also: ["FIELD", "REPLAY"], market: true, arg: "3D, 72H, 7D or a day such as 2026-11-24, and a measure such as CHARM", lesson: "gamma",
    about: "The price with the strength of every strike painted behind it, over time: walls that move, the price at which the state changes, a landscape in 3D, and a replay of any day that was written down.",
    how: ["Bright strips are strikes with much at stake. Green ones calm the price, red ones drive it.", "Move the slider or press Replay to see how a day came about.", "Nobody gives away the open options of the past. Press Keep recording, and the app writes them down every hour while it is open."] },
  { code: "GRK", name: "What-if map", group: "Options and risk", also: ["GREEKS", "WHATIF"], market: true, arg: "LAND, 3D or 7D, 10% or 20%, and a measure such as CHARM", lesson: "gamma",
    about: "What the open options would make firms do at every price from now until the next expiry: gamma, vanna, charm and the others as a map or a landscape in 3D.",
    how: ["Pick Charm to see what firms must buy or sell only because time passes, most of all in the last hours before an expiry.", "Go up or down from the dashed line of the price: that is what changes if the price goes there."] },
  { code: "FLOW", name: "Option buyers", group: "Options and risk", also: ["PREMIUM", "OPTIONFLOW"], market: true, arg: "1H or 4H, and NEXT or BLOCKS", lesson: "gamma",
    about: "Every option trade of the past day and live: who paid for a rise and who for a fall, on a dial from 0 to 100, over time, and the largest trades. Also what the other side must hedge, estimated.",
    how: ["Compare the rows of the table: 5 minutes against 24 hours shows whether the mood just turned.", "Calls bought and puts sold gain when the price rises. A large trade agreed privately is often one half of something bigger.", "Click a trade to open it in the calculator."] },
  { code: "RGM", name: "State of the options", group: "Options and risk", also: ["REGIME", "PIN"], market: true, lesson: "gamma",
    about: "The whole picture: gamma at other prices, now and a day ago, what today's trades change, volatility against gamma, what ends with the next expiries, and the history the app has written down.",
    how: ["Where the line crosses zero, hedging firms change from calming to driving the price.", "The dashed line is what is left after the next expiry. A large gap means that a lot ends with it.", "The list about being held at a strike is a list of conditions, not a forecast."] },
  { code: "RISK", name: "Positions and stress tests", group: "Options and risk", also: ["MARS", "STRESS", "POSITIONS"], market: false, arg: "PAST or DAYS", lesson: "stress-tests",
    about: "Positions you type in, and what they would gain or lose: after a shock, in the crashes and rallies of the past, and on each day of the last year.",
    how: ["Add perpetuals at the top and options from OVME. Below zero is short.", "It stays in this browser. Nothing is read from an exchange."] },
  { code: "ECON", name: "World economy", group: "Economy", also: ["WORLD", "WECO", "RATES", "CBRT"], market: false, arg: "ALL for every country", lesson: "world-economy",
    about: "Every large economy in one line: key interest rate and its last change, inflation, currency, and the next decision of the central bank.",
    how: ["Click a column's title to sort by it, a line to open the country.", "Rate − inflation shows what savings earn after inflation."] },
  { code: "COUN", name: "One country", group: "Economy", also: ["COUNTRY"], market: false, arg: "a country such as JAPAN, UK or EU, and 3Y, 10Y or 25Y", lesson: "world-economy",
    about: "One economy on one page: key rate and inflation over time, every rate change, debt, house prices and the strength of its currency.",
    how: ["JAPAN COUN and COUN JP both work."] },
  { code: "ECST", name: "US economic figures", group: "Economy", also: ["FIGURES", "CPI"], market: false, arg: "CPI, CPIM, CORE, PCE, PCEC, GDP, PPI, JOBS, UNEMP or WAGES", lesson: "world-economy",
    about: "US inflation and what it is made of, growth, jobs and pay: the newest figure, how unusual it is, the history, and when the next one comes.",
    how: ["Click a line to see its history and the last twelve figures.", "ECST CPI adds the parts of inflation: how much each weighs, how fast it rises and what it adds to the total.", "The calendar (ECO RESULTS) shows these results next to their dates."] },
  { code: "GC", name: "Yield curves", group: "Economy", also: ["CURVE", "YIELDS", "BONDS"], market: false, arg: "US, EU or BOTH, then REAL or INFLATION, 3D, 5Y", lesson: "world-economy",
    about: "What governments pay for loans of one month to thirty years: now, earlier, after inflation, and every day of the past years as a landscape in 3D.",
    how: ["A curve that slopes down often means that markets expect lower rates later.", "Choose the days to compare with; the bars show the change since the nearest of them.", "Click a length or a gap in the table to see its past."] },
  { code: "WIRP", name: "Where the Fed's rate may go", group: "Economy", also: ["RATEPATH", "FEDRATE", "HIKES", "CUTS"], market: false, lesson: "world-economy",
    about: "The Fed's key rate since 2020 and an estimate of where buyers of Treasury bills see it after each coming decision.",
    how: ["Read the steps of 0.25: −1.0 means that one cut is priced in by then, −0.5 that half of one is.", "The last table shows how far off the same estimate was in the past."] },
  { code: "FX", name: "Currencies", group: "Economy", also: ["FXC", "CURRENCIES", "FOREX"], market: false, arg: "one or two currencies such as EUR JPY, 5Y, or MATRIX with 1D, 1W, 1M or 3M", lesson: "world-economy",
    about: "Reference exchange rates of about 30 currencies, how they changed, and one pair over time.",
    how: ["FX EUR JPY shows how many yen a euro buys.", "FX MATRIX 1M ranks eight large currencies by how much they rose against the others."] },
  { code: "ENRG", name: "Oil and gas", group: "Economy", also: ["ENERGY", "OIL", "EIA"], market: false, arg: "CRUDE, CUSHING, PETROL, DIESEL, RESERVE, GAS, PRODUCTION, IMPORTS, EXPORTS, REFINERIES, USE, DEMAND or PRICE", lesson: "world-economy",
    about: "What the United States has in its oil and gas tanks, produces, imports and uses, week by week, against what is usual for the season.",
    how: ["Below the grey band means less than in any of the last five years at this time.", "Falling stocks mean that more is used than comes in; prices often react on Wednesday at 10:30 in New York."] },
  { code: "GLOB", name: "The world on one page", group: "Economy", also: ["GLOBE", "EARTH", "SATELLITE"], market: false, arg: "MAP, SATELLITE, CLEAR or NIGHT, a place such as GULF, REDSEA or BALTIC, and layers: SUN, LANES, STRAITS, STORMS, QUAKES, PORTS, SHIPS, NEWS (with a minus to hide one)", lesson: "world-economy",
    about: "A globe or a flat map with yesterday's satellite picture, day and night, sea lanes, straits, storms, earthquakes and ships in the Baltic Sea.",
    how: ["Click a ring, a storm or a country to read about it.", "GLOB MAP GULF opens the flat map at the Gulf.", "Scroll to zoom: on the flat map down to single ships."] },
  { code: "SHIP", name: "Ships and straits", group: "Economy", also: ["SHIPPING", "TANKERS", "CHOKE"], market: false, arg: "a strait such as HORMUZ or SUEZ, TANKERS; PORTS with a port such as SINGAPORE; NOW", lesson: "world-economy",
    about: "How many ships and tankers pass the world's straits against last week and last year, ports seen from space, and ships in the Baltic Sea right now.",
    how: ["A click on a strait shows two years of it.", "SHIP PORTS CUSHING shows the oil tanks where US crude is settled.", "Oil prices often react when a strait closes: compare with ENRG."] },
  { code: "N", name: "Market news", group: "News and events", also: ["NEWS", "CN"], market: true, arg: "words to search for, \"a phrase\", OR, -without, from:reuters, from:official", lesson: "news",
    about: "Headlines from the newsrooms, live: those that concern the loaded market or the whole market.",
    how: ["N ETF OR SEC searches for either word; N \"rate cut\" -japan for a phrase, without Japan.", "Look further back loads older headlines.", "Alert me keeps the search and tells you when a new headline fits.", "Click a headline to read it at the newsroom."] },
  { code: "TOP", name: "Top news", group: "News and events", also: ["TOPNEWS"], market: false, lesson: "news",
    about: "Only major headlines: marked as breaking, or reported by two newsrooms.", how: ["The rule is simple and misses some news."] },
  { code: "ECO", name: "Economic calendar", group: "News and events", also: ["CALENDAR", "CAL"], market: false, lesson: "calendar",
    about: "Dates that can move prices: interest-rate decisions, inflation, jobs, growth, option expiries and market openings, with a countdown, and what came out.",
    arg: "RESULTS for what came out", how: ["ECO RESULTS lists the past 45 days with their results.", "Importance is this app's own rough judgement.", "The News tab has filters and how prices reacted."] },
  { code: "ALRT", name: "Price alarms", group: "News and events", also: ["ALERT", "ALARM", "ALARMS"], market: true, arg: "a price, or a distance such as +5% or -3%", lesson: "terminal-functions",
    about: "All price alarms. Each sounds once when the live price reaches its level, while this page is open.",
    how: ["BTC ALRT 50000 fills in the price; press Set alarm to confirm.", "BTC ALRT -3% means: when it is 3 percent below the price of now."] },
  { code: "NOTE", name: "Notes", group: "Research tools", also: ["NOTES", "MEMO"], market: true, arg: "ALL for every note, and words to search for", lesson: "notes-and-files",
    about: "Your own notes about a market, each with the price of that moment and what the price has done since.",
    how: ["Ctrl+Enter saves the note.", "NOTE ALL lists every note; words after it search."] },
  { code: "HIST", name: "Your own data history", group: "Research tools", also: ["OWNDATA", "ARCHIVE"], market: true, lesson: "q-locked-rules",
    about: "Years of open interest and funding, kept on your computer, added to while the app is open and never overwritten.",
    how: ["Press Keep once for each coin. The first load takes a few minutes while this panel is open, and longer in the background.", "Tests with open interest on 1h candles or longer use it and can then go back to 2020.", "The CSV buttons save a copy outside the browser."] },
  { code: "CHARTS", name: "Chart tab", group: "Research tools", also: ["GRAPHS"], market: true, tab: "chart", about: "The full Chart tab with up to eight charts, the drawing bar and gamma levels.", how: [] },
  { code: "SIG", name: "Signal research", group: "Research tools", also: ["RESEARCH"], market: false, tab: "research", about: "Tests whether a signal predicts anything.", how: [] },
  { code: "BLD", name: "Strategy builder", group: "Research tools", also: ["BUILDER", "BUILD"], market: false, tab: "builder", about: "Build your own strategy without code.", how: [] },
  { code: "BTST", name: "Backtest", group: "Research tools", also: ["BACKTEST", "BT"], market: false, tab: "backtest", about: "Test a strategy on past data.", how: [] },
  { code: "OPT", name: "Optimize", group: "Research tools", also: ["OPTIMIZE"], market: false, tab: "optimize", about: "Compare settings, in-sample and unseen.", how: [] },
  { code: "ROB", name: "Robustness", group: "Research tools", also: ["ROBUSTNESS"], market: false, tab: "robustness", about: "Was a result skill, luck or fragile?", how: [] },
  { code: "PORT", name: "Portfolio", group: "Research tools", also: ["PORTFOLIO"], market: false, tab: "portfolio", about: "Several strategies together.", how: [] },
  { code: "HELP", name: "Help", group: "Terminal", also: ["FUNCTIONS", "?"], market: false, arg: "a function", lesson: "terminal-commands",
    about: "The list of every function, or the page of one function.", how: ["GP HELP explains GP. F1 explains what the active panel shows."] },
  { code: "SAVE", name: "Save everything to a file", group: "Terminal", also: ["BACKUP", "EXPORT", "RESTORE"], market: false, lesson: "notes-and-files",
    about: "A copy of everything you made in this app as one file, and putting it back here or on another computer.",
    how: ["To save only what one panel shows, use ⤓ in its title bar."] },
  { code: "ACAD", name: "Academy", group: "Terminal", also: ["ACADEMY", "LEARN"], market: false, tab: "academy", about: "Lessons on trading and every tool.", how: [] },
  { code: "PDF", name: "Appearance", group: "Terminal", also: ["APPEARANCE", "SETTINGS", "COLORS"], market: false, tab: "appearance", about: "Layout and colours of the app.", how: [] },
  { code: "LAW", name: "Legal", group: "Terminal", also: ["LEGAL"], market: false, tab: "legal", about: "Imprint, terms, privacy and data sources.", how: [] },
];

const BY_WORD = new Map<string, Fn>();
for (const f of FUNCTIONS) for (const w of [f.code, ...f.also]) BY_WORD.set(w, f);
export const findFn = (word: string): Fn | undefined => BY_WORD.get(word.toUpperCase());
export const FN = (code: string): Fn => BY_WORD.get(code)!;
