# Decisions Log

Every non-obvious choice and why. Each decision is a short note in `Notes/Decisions/`; this page is the index. Newest at the bottom. The timing of the work itself is in [[Timeline]].

| ID | Decision | Why, in one line | Status |
|---|---|---|---|
| [[D-001 Data sources\|D-001]] | yfinance default, Databento only when chosen | Runs with no key; never spends money unasked | Active |
| [[D-002 Static page instead of React + Vite + TypeScript\|D-002]] | Plain HTML/JS page, no build step | node_modules would flood OneDrive and the vault | Superseded by D-028 |
| [[D-003 Lightweight Charts 5.2.1, vendored\|D-003]] | Chart library stored in `web/vendor/` | Pinned, offline, integrity-checked | Superseded by D-028 (npm, same version) |
| [[D-004 Working state lives outside OneDrive\|D-004]] | Cache and environment in `%LOCALAPPDATA%` | OneDrive churn and file locks | Active |
| [[D-005 Cache format and partitioning\|D-005]] | Parquet per source/symbol/interval/UTC day | Re-requests hit the cache; final days never refetched | Active |
| [[D-006 Only completed bars are stored or shown\|D-006]] | Drop forming bars and Yahoo's newest row | Yahoo's last row keeps changing | Active |
| [[D-007 Difference back-adjustment\|D-007]] | Shift older prices by the roll difference | Keeps every real point move | Active |
| [[D-008 Roll on the Monday before the third Friday\|D-008]] | Switch at Sunday 17:00 CT before that Monday | CME's published rule, per two sources | Active |
| [[D-009 Session definitions; holidays not modelled\|D-009]] | Sessions by bar open; holidays not modelled | Safe direction: extra warnings | Holidays part superseded by D-020 |
| [[D-010 Freshness is measured against the market\|D-010]] | Staleness vs last open-market moment | "Relative to the market" | Active |
| [[D-011 Yahoo limits enforced before requesting\|D-011]] | 1m 29d, 5m/15m 59d, 1h 729d | Over-limit returns empty, not an error | Active |
| [[D-012 Display time zones use formatters, not shifted timestamps\|D-012]] | Formatters, never shifted times | DST duplicates break the chart | Active |
| [[D-013 Dependencies\|D-013]] | Eight direct deps, all pins exact | Reproducibility | Active, updated 2026-11-09 |
| [[D-014 ES tick value and point value are separate\|D-014]] | tick $12.50, point $50 | Brief's "$12.50 point" would be 4x wrong | Active, owner confirmed 2026-11-10 |
| [[D-015 Databento cost guard\|D-015]] | Refuse requests over $1 | No accidental bills | Active |
| [[D-016 Invalid bars are dropped, never repaired\|D-016]] | Drop and log bad rows | Don't hide data problems | Active |
| [[D-017 Symbols limited to four equity index futures\|D-017]] | ES, NQ, YM, RTY | Shared session and roll rules | Active |
| [[D-018 Documentation system\|D-018]] | `notelog.py` measures every change | Can't forget a file | Active, see D-027 |
| [[D-019 No git repository yet\|D-019]] | No git yet | Not requested; OneDrive risk | Superseded by D-029 |
| [[D-020 Holiday calendar from secondary sources\|D-020]] | Holiday hours from 3 agreeing sites | CME page unreachable; fewer false warnings | Active, needs CME check |
| [[D-021 Provisional bars from completed 5m bars\|D-021]] | Forming 15m/1h bar shown, faded | 1h chart otherwise near the 60-min limit | Active |
| [[D-022 Yahoo per-contract source\|D-022]] | Back-adjusted series from Yahoo contracts | Free; checks the December roll on real data | Active |
| [[D-023 Yahoo's own rolls are recorded and marked\|D-023]] | Known Yahoo roll jumps marked on chart | 67.5-point fake move in default chart | Active |
| [[D-024 Gap report counts, never fills\|D-024]] | Missing bars reported, not invented | Verifiability | Active |
| [[D-025 Environment rebuilt from empty when pins change\|D-025]] | Clean rebuild on pin change | Removed packages can't linger | Active |
| [[D-026 Session shading drawn as a chart primitive\|D-026]] | Solid bands behind candles | Histogram hack drew stripes | Active |
| [[D-027 One note per item, indexes regenerated\|D-027]] | Short notes plus generated indexes | Owner: keep notes short and organized | Active |
| [[D-028 React frontend built outside the vault\|D-028]] | React + TypeScript, built outside the vault | Owner's request; keeps npm out of OneDrive | Active |
| [[D-029 Git database kept outside OneDrive\|D-029]] | Git database outside OneDrive; PR per phase | OneDrive corrupts git; PR is the review gate | Active |
| [[D-030 Fill rules\|D-030]] | Next-bar fills, through-the-limit, pessimistic order | Never flatter results | Active |
| [[D-031 Cost defaults - $2.50 commission, 1 tick slippage, $100,000 capital\|D-031]] | $2.50/side commission (placeholder), 1 tick, $100k | Realistic until the broker figure is known | Active |
| [[D-032 Metric definitions\|D-032]] | Exact metric formulas; Sharpe sqrt(252) on daily returns | Brief asks to state assumptions | Active |
| [[D-033 Look-ahead guard - copies, truncation and mirroring\|D-033]] | Copy-only views; truncate + mirror check | Closed a real leak; catches one-bar peeks | Active |
| [[D-034 Walk-forward and sweep design\|D-034]] | Split and rolling 3:1 walk-forward, 60-combo cap | In-sample beside out-of-sample, always | Active |
| [[D-035 Example strategy definitions\|D-035]] | SMA crossover and channel breakout + ATR stop | Simplest strategies that exercise the engine | Active |
| [[D-036 Reproducibility fingerprint and pinned re-runs\|D-036]] | Result fingerprint; re-run pinned to the same window | Prove reproducibility | Active |
| [[D-037 Open positions closed at the end of the data\|D-037]] | Close open positions at the end of data | Trade list adds up to the equity change | Active |
| [[D-038 Plain-English layer in the notes\|D-038]] | Plain-English layer; notelog requires --plain | Owner's request | Active |
| [[D-039 Crypto order flow from Binance's free data\|D-039]] | BTC and ETH via Binance's free data | Owner's choice; no free CME trade data | Active |
| [[D-040 24-7 session model\|D-040]] | 24/7 sessions: UTC day, 365-day year | Crypto never closes | Active |
| [[D-041 Volume stored as a decimal\|D-041]] | Volume stored as a decimal | Crypto trades in 0.001-coin steps | Active |
| [[D-042 Percentage commission for crypto\|D-042]] | Percentage commission for crypto (0.05% placeholder) | Exchanges charge % of value | Active |
| [[D-043 Trade data - exact daily files, approximate live feed\|D-043]] | Exact per-fill daily files; approximate live feed | Files match Binance bars exactly | Active |
| [[D-044 Footprint definitions\|D-044]] | Footprint rows, delta, POC tie rule, exact units | Deterministic and verifiable | Active |
| [[D-045 Footprint windows - live up to 30 minutes, or a past day\|D-045]] | Footprint: live <= 30 min or a past day | Live feed is slow | Active |
| [[D-046 Data sources chosen per instrument\|D-046]] | Data sources chosen per instrument | Never load the wrong market | Active |
| [[D-047 Fingerprints hash a fixed number type\|D-047]] | Fingerprints hash a fixed number type | Same numbers must give the same code | Active |
| [[D-048 Footprint candles drawn inside the chart\|D-048]] | Footprint candles drawn inside the chart | Owner request (2026-11-10): the table was hard to read and did not look like a chart | Active |
| [[D-049 Risk management is a layer around any strategy\|D-049]] | Risk management is a layer around any strategy | Owner request | Active |
| [[D-050 Backtest in numbered steps, hand-over to the optimizer\|D-050]] | Backtest in numbered steps, hand-over to the optimizer | Owner request: the optimizer should depend on the backtester, and the order of steps should be obvious | Active |
| [[D-051 Standard fees filled in, always editable\|D-051]] | Standard fees filled in, always editable | Owner request: standard automatically applied but customizable | Active |
| [[D-052 Gamma levels from Deribit's free options data, crypto only\|D-052]] | Gamma levels from Deribit's free options data, crypto only | Same reasoning as Phase 3: no money for paid data; Deribit carries most crypto options open interest | Active |
| [[D-053 Gamma model and its assumptions\|D-053]] | Gamma model and its assumptions | The common public method; dealer positioning is not observable, so the sign is an assumption and is stated as one | Active |
| [[D-054 Engine 1.2.0 - risk settings are part of the fingerprint\|D-054]] | Engine 1.2.0 - risk settings are part of the fingerprint | Reproducibility: the same code must mean the same result | Active |
| [[D-055 Commission estimate raised to $3.50 per side\|D-055]] | Commission estimate $3.50 per side | Owner asked for a higher, conservative estimate | Active |
| [[D-056 Strategies can read order-flow columns\|D-056]] | Strategies can read order-flow columns | Owner chose order-flow strategies as Phase 5 | Active |
| [[D-057 Order-flow backtests use whole past days, at most 14\|D-057]] | Order-flow backtests use whole past days, at most 14 | Exact data only, so results are repeatable | Active |
| [[D-058 Stacked imbalance definition\|D-058]] | Stacked imbalance definition | A fixed definition computed once per bar keeps features independent of strategy settings and makes results comparable | Active |
| [[D-059 Three example order-flow strategies\|D-059]] | Three example order-flow strategies | Each tests one classic order-flow idea in a few lines so it can be read and checked | Active |
| [[D-060 Gamma levels are not backtested\|D-060]] | Gamma levels are not backtested | A backtest on data that didn't exist at the time would be look-ahead by construction | Active |
| [[D-061 Record gamma snapshots hourly\|D-061]] | Record gamma snapshots hourly | Only honest route to gamma history | Active |
| [[D-062 Robustness tests and their formulas\|D-062]] | Robustness tests and their formulas | Owner chose the Robustness lab as Phase 6 | Active |
| [[D-063 Deflated Sharpe uses the settings actually tried\|D-063]] | Deflated Sharpe uses the settings actually tried | The deflation is only as honest as the trial count | Active |
| [[D-064 Robustness results are seeded and repeatable\|D-064]] | Robustness results are seeded and repeatable | Reproducibility rule from the original brief | Active |
| [[D-065 Stability map instead of a single best setting\|D-065]] | Stability map instead of a single best setting | A lone good cell among bad neighbours is the classic sign of overfitting | Active |
| [[D-066 Builder indicators are precomputed, guarded by two checks\|D-066]] | Builder indicators are precomputed, guarded by two checks | Computing indicators bar by bar inside the strategy would be O(n^2) and too slow for the optimizer | Active |
| [[D-067 Saved strategies live in the project's strategies folder\|D-067]] | Saved strategies live in the project's strategies folder | Reproducibility: a backtest's strategy must be recoverable | Active |
| [[D-068 Strategy definition format - stages, rules, operands\|D-068]] | Strategy definition format - stages, rules, operands | One explicit format that the UI, API, optimizer and fingerprint all share | Active |
| [[D-069 Optimizing a builder strategy starts with two settings varied\|D-069]] | Optimizing a builder strategy starts with two settings varied | Varying every setting of a builder strategy at x0 | Active |
| [[D-070 Indicator catalogue rules\|D-070]] | Indicator catalogue rules | Predictable, checkable definitions | Active |
| [[D-071 How portfolio legs are combined\|D-071]] | How portfolio legs are combined | CME and crypto trade on different calendars | Active |
| [[D-072 Builder strategies keep their own risk settings in a portfolio\|D-072]] | Builder strategies keep their own risk settings in a portfolio | Otherwise a portfolio would test a different strategy than the one you built | Superseded by D-074 |
| [[D-073 Portfolio robustness and saved portfolios\|D-073]] | Portfolio robustness and saved portfolios | Diversification can hide fragility | Active |
| [[D-074 One rule for builder risk settings in every tab\|D-074]] | One rule for builder risk settings in every tab | The audit found the same strategy giving different results depending on which button opened it | Active |
| [[D-075 Engine version 1.3.0\|D-075]] | Engine version 1.3.0 | Fingerprints from before and after Phase 7 differ for identical inputs | Active |
| [[D-076 Portfolio drawdown measured on every bar\|D-076]] | Portfolio drawdown measured on every bar | Daily closes hid most of the drawdown: $1,300 shown versus $4,103 real for the ES + BTC check portfolio | Active |
| [[D-077 Drawdowns are reported as positive amounts\|D-077]] | Drawdowns are reported as positive amounts | The same label had opposite signs in different tabs | Active |
| [[D-078 The command line runs the app's own code\|D-078]] | The command line runs the app's own code | It had its own data loading, so results differed from the app, and it did not know builder or order-flow strategies | Active |
| [[D-079 Free positioning and volatility data for BTC and ETH\|D-079]] | Free positioning and volatility data for BTC and ETH | Owner chose Phase 9 = signal lab + crypto positioning data | Active |
| [[D-080 Positioning data is used only once it was public\|D-080]] | Positioning data is used only once it was public | The decision is made at the close and filled at the next open | Active |
| [[D-081 Signal lab method\|D-081]] | Signal lab method | Testing a feature before wrapping it in a strategy separates 'is there information?' from 'are my entries and exits good?' | Active |
| [[D-082 Positioning indicators in the builder, loading only what is needed\|D-082]] | Positioning indicators in the builder, loading only what is needed | A three-year funding study would otherwise download ~1,100 unneeded metrics files | Active |
| [[D-083 From a signal to a draft strategy\|D-083]] | From a signal to a draft strategy | Keeps the research -> build -> backtest -> robustness path one click per step, without pretending the draft is finished | Active |
| [[D-084 Interface design - dark, Obsidian layout, Binance accents\|D-084]] | Interface design: dark, Obsidian layout, Binance accents | Owner request | Active |
| [[D-085 Longer timeframes built from shorter bars\|D-085]] | Longer timeframes built from shorter bars | Owner request | Active |
| [[D-086 24-hour live footprints, loaded in the background\|D-086]] | 24-hour live footprints, loaded in the background | Owner request | Active |
| [[D-087 Layout templates and colour customisation\|D-087]] | Layout templates and colour customisation | Owner request | Active |
| [[D-088 The app is called Trading Research\|D-088]] | The app is called Trading Research | Owner request | Active |
| [[D-089 Vercel hosts the interface, the engine stays on the PC\|D-089]] | Vercel hosts the interface, the engine stays on the PC | Owner request | Engine part superseded by D-092 |
| [[D-090 The Academy - lessons in the app and in the vault\|D-090]] | The Academy: lessons in the app and in the vault | Owner request | Active |
| [[D-091 Legal framework and public access\|D-091]] | Legal framework and public access | Owner request | Active |
| [[D-092 The engine runs in the visitor's browser\|D-092]] | The engine runs in the visitor's browser (Pyodide) | Owner request; site works without the PC | Active |
| [[D-093 Crypto only, markets from Binance's list\|D-093]] | Crypto only, every Binance perpetual | Only CORS-enabled, personal-use sources work in a browser | Active |
| [[D-094 Direct connections, consent first, new legal model\|D-094]] | Direct connections after consent; legal texts 2.0 | Operator handles no data; visitors are told first | Active |
| [[D-095 Ticker search instead of a drop-down\|D-095]] | Ticker search with related coins | Owner request; 520 markets | Active |
| [[D-096 Liquidity heatmap from the order book and Binance's depth archive\|D-096]] | Liquidity heatmap: recorded order book + daily depth archive | Owner request; no free book history (F-069) | Active |
| [[D-097 Multi-chart layouts, indicator panes and resizing\|D-097]] | Up to four charts, resizable; indicators in resizable panes | Owner request | Active |
| [[D-098 Live order-book heatmap\|D-098]] | Live order-book heatmap as its own chart type (WebSocket stream, half-second columns, memory only) | Owner request | Active |
| [[D-099 Live candles and the live screen\|D-099]] | Candles that follow every trade; live screen with ladder and trade list | Owner request | Active |
| [[D-100 Event calendar\|D-100]] | Calendar: official dates in the program, live data from Binance and Deribit | Owner request; no free news feed (F-072) | Active |
| [[D-101 News tab and alerts\|D-101]] | News tab, pop-up alerts for major news and sudden price moves | Owner request; free live source found (F-073) | Active |
| [[D-102 Order book in the chart menu\|D-102]] | Order book is a chart type; separate Heatmap menu and depth bands removed from the interface | Owner request | Active |
| [[D-103 Mastery track in the Academy\|D-103]] | 14 deep lessons on the order-flow and testing tools; guided stops open the chart they need | Owner request | Active |
| [[D-104 One course per topic\|D-104]] | Order flow as one course; practice tasks, final tests, lessons to learn first | Owner request | Active |
| [[D-105 Background loading in short slices\|D-105]] | Background downloads in short slices; no waiting in the browser engine | F-074 | Active |
| [[D-106 Seven phases\|D-106]] | One Academy path of seven phases with final tests | Owner request | Active |
| [[D-107 Chart style and live prices\|D-107]] | Candle styles, scales, Fit; live prices in the top bar | Owner request | Active |
| [[D-108 Drawings alarms shortcuts setups\|D-108]] | Drawings, alarms, shortcuts, setups, search prices | Owner request | Active |
| [[D-109 Live footprint\|D-109]] | Footprint fills in trade by trade from Binance's stream on top of the server's bars | Owner request | Active |
| [[D-110 Quant track with Python exercises\|D-110]] | Quant track: KaTeX formulas, Python exercises in a separate browser lab; Quant 1 built | Owner request | Active |
| [[D-111 Quant 2 statistics and inference\|D-111]] | Quant 2: statistics and inference, 10 lessons, numpy and standard-library exercises | Owner request | Active |
| [[D-112 Quant 3 time series\|D-112]] | Quant 3: time series, 10 lessons, look-ahead checked inside exercises | Owner request | Active |
| [[D-113 Quant 4 stochastic calculus and derivatives\|D-113]] | Quant 4: stochastic calculus and derivatives, 10 lessons, prices checked against textbook values | Owner request | Active |
| [[D-114 Quant 5 portfolios and risk\|D-114]] | Quant 5: portfolios and risk, deeper format with hand problems (F-077) | Owner request | Active |
| [[D-115 Quant 1 deeper format\|D-115]] | Quant 1 upgraded to the deeper format: worked steps, third exercise, hand problems (F-077) | Owner request | Active |
| [[D-116 Quant 2 deeper format\|D-116]] | Quant 2 upgraded to the deeper format (F-077) | Owner request | Active |
| [[D-117 Quant 3 deeper format\|D-117]] | Quant 3 upgraded to the deeper format (F-077) | Owner request | Active |
| [[D-118 Quant 4 deeper format\|D-118]] | Quant 4 upgraded to the deeper format; all of Quant 1-5 consistent (F-077) | Owner request | Active |
| [[D-119 Quant 6 machine learning\|D-119]] | Quant 6: machine learning, deeper format, discipline over model variety; app has no ML model | Owner request | Active |
| [[D-120 Quant 7 research craft and microstructure\|D-120]] | Quant 7: research craft and microstructure; completes the quant track | Owner request | Active |
| [[D-121 Chart names and one floating drawing bar\|D-121]] | Distinct chart-type names, a title on every chart, one floating editable drawing bar, four new tools | Owner request | Active |
| [[D-122 Clickable drawings and a tool catalogue\|D-122]] | Catalogue of 31 tools behind a customise button; drawings can be clicked, moved, styled, copied, locked, deleted and undone | Owner request | Active |
| [[D-123 Terminal with a command line\|D-123]] | Terminal tab with a command line on every tab, linked panels and saved views; live candles glide; crypto perpetuals only | Owner request | Active |
| [[D-124 Market monitor and fluid charts\|D-124]] | Market map and sectors; one sector per coin; named watchlists; live charts on a spring; nothing shown twice | Owner request | Active |
| [[D-125 Coin pages and comparisons\|D-125]] | Supply from CoinLore, matched by ticker and price; COMP and CORR; DES, FUND and OI extended | Owner request | Active |
| [[D-126 World economy from official sources\|D-126]] | Rates, inflation, yields and currencies from BIS, ECB, Frankfurter, BLS and the US Treasury; results in the calendar | Owner request | Active |
| [[D-127 Options and stress tests in the browser\|D-127]] | Live options, calculator, volatility surface and stress tests of typed positions, all in the browser, from Deribit and Binance | Owner request | Active |
| [[D-128 Screener, news search, notes and files\|D-128]] | Market screener, news search with older headlines and alerts, notes, files from every panel, one backup file | Owner request | Active |
| [[D-129 Every file in the catalogue, checked by the tests\|D-129]] | A script completes the file catalogue from each file's first comment; the tests fail if a file is missing | Owner question | Active |
| [[D-130 Panels and charts in a free arrangement\|D-130]] | Panels and charts are moved, added, closed and resized one by one; neighbours fill the space | Owner request | Active |
| [[D-131 One design, one chart\|D-131]] | One bar and one look for every chart; Candles, Footprint, Orderbook, Heatmap; live footprint on the candle chart; Orderbook profile as an indicator | Owner request | Active |
| [[D-132 A quieter, professional design\|D-132]] | Obsidian Purple default; fewer words and colours; data's age in the chart bar; drawing bar docked; one status bar | Owner request | Active |
| [[D-133 Documented edges before indicators\|D-133]] | Quant 8 (trend, carry, momentum, ranking, two legs, margin, locked rules) and lessons on exchange risk and taxes; own measurement with rules fixed first | Owner request | Active |
| [[D-134 One research log counts every try\|D-134]] | A research log counts different rules across all tabs, rules can be locked before the test, and every result shows the t it needs | Owner request | Active |
| [[D-135 Ranking backtest over the largest coins\|D-135]] | Backtest, Ranking of many coins: sort the largest perpetuals, buy one end, short the other, rebalance; delisted coins included | Owner request | Active |
| [[D-136 Spot and perpetual as one position\|D-136]] | Backtest, Spot + perpetual: buy the coin, short the contract, collect funding; margin and forced closing hour by hour | Owner request | Active |
| [[D-137 Your own long history\|D-137]] | Terminal function HIST keeps years of open interest and funding on the computer; saved values never change; one timing rule for positioning data | Owner request | Active |
| [[D-138 Accounts and a start page\|D-138]] | Email and password accounts with Supabase; after signing in a start page with Terminal, Charts and Academy | Owner request | Active |
| [[D-139 Footprint numbers from further out\|D-139]] | Footprint rows combine on screen when thin; numbers shrink, round, or become delta per row; imbalances in bold colour | Owner request | Active |
| [[D-140 A globe, depth and quiet skies\|D-140]] | News globe (own WebGL 2, Natural Earth), 3D start page, four quiet chart backgrounds; all still with reduced motion | Owner request | Active |
| [[D-141 A name on the start page\|D-141]] | Optional name in Appearance, shown in the start page's question; kept only in the browser | Owner request | Active |
| [[D-142 High volume nodes and heavy absorption\|D-142]] | HVN on every price chart (estimated from candles, exact with trades); heavy absorption on footprint charts, finished candles only; both in the Builder | Owner request | Active |
| [[D-143 Volume at every price and the numbers behind a mark\|D-143]] | HVN shows the volume at every price; absorption marks show their numbers and whether the price held; two lessons | Owner request | Active |
| [[D-144 Options desk, rates and the world\|D-144]] | Eleven terminal pages (options, rate path, energy, world, ships, files) and more on five old ones; free sources only; hedging and rate path are labelled estimates; two elective Academy tracks | Owner request, after a video | Active |
| [[D-145 Every market, and the exchange behind it\|D-145]] | All perpetual contracts of Binance: coins, stocks and funds, metals, energy, currencies, with the hours of the exchange behind them; own names and sectors; three new pages (PERF, NITE, GAPS); long lessons | Owner request |
| [[D-146 Splits and payments count everywhere\|D-146]] | Every test counts funding and dividends (engine 1.4.0); prices, sizes and trades before a share split are converted when they are read | [[F-110 The ordinary backtest left funding out\|F-110]], [[F-111 Prices before a share split were not converted\|F-111]] |
| [[D-147 One condition, every case\|D-147]] | Any condition can be tested on its own: every case, against any moment, after costs, with luck measured by sliding the pattern of cases along the prices, and an unseen part | Owner request |
| [[D-148 Many ideas at once and what luck shows\|D-148]] | 129 known ideas are tested at once, and the page shows what the best of as many useless ones would look like | [[F-115 What our own tests of known ideas say\|F-115]] |
| [[D-149 Hours, leaders, similar times and pairs\|D-149]] | Four pages (SEAS, LEAD, LIKE, PAIR) that first say how well their own method has worked | Owner request |
| [[D-150 Another market as a measure\|D-150]] | A rule can read a second market, at the close of the same candle | Edge programme |
| [[D-151 Futures positions count from their publication\|D-151]] | CFTC positions are used from the day they were published, delays listed by hand | Reading the future would be easy otherwise |
| [[D-152 The spot market next to the contract\|D-152]] | Spot candles from Binance's public market-data address: gap, share and buyers | Edge programme |
| [[D-153 Dollar liquidity counts late\|D-153]] | Net liquidity from the New York Fed and the Treasury, usable only days after its date | Edge programme |
| [[D-154 Fear and greed with its source beside it\|D-154]] | alternative.me's index, named right next to the figures | Condition of its licence |
| [[D-155 Attention is read from Wikipedia two days late\|D-155]] | Views of a fixed list of articles, usable two days after the day | Edge programme |
| [[D-156 A locked test counts only what came after it\|D-156]] | Only cases after the lock count, direction fixed | Edge programme |
| [[D-157 The trade journal counts in R and stays in the browser\|D-157]] | Journal in R, typed by hand, kept in the browser | Edge programme |
| [[D-158 A claim a lesson repeats is counted first\|D-158]] | Sayings that data can check are counted before a lesson repeats them | Edge programme |
| [[D-159 The imprint comes from the environment\|D-159]] | Name and address come from environment variables, not the public repository | OBRIUM brief | Active |
| [[D-160 The app is called OBRIUM\|D-160]] | The app is called OBRIUM | Owner request | Active |
| [[D-161 A volume profile indicator, and profiles on the side you choose\|D-161]] | A volume profile indicator, and profiles on the side you choose | Owner request | Active |
| [[D-162 Figures are checked against the exchange, and errors are logged here\|D-162]] | A number check against the exchange, and a local error log without an outside service | OBRIUM brief | Active |
| [[D-163 The hedging screens price options against Deribit's index\|D-163]] | The hedging screens use Deribit's index as the price; each expiry is priced on its own future | OBRIUM brief | Active |
| [[D-164 One indicator says whether the data is current\|D-164]] | One indicator in the top bar for the state of every live feed; the trade list judges itself by the trades | OBRIUM brief | Active |
| [[D-165 Missing trades are shown as missing\|D-165]] | Holes in the trade data are hatched and break the lines; the running total says from when it counts | OBRIUM brief | Active |
| [[D-166 When the BIS is down, a dated copy is shown\|D-166]] | The economy pages fall back to a dated copy of BIS statistics and offer Try again | OBRIUM brief | Active |
| [[D-167 Every data source has its rights written down\|D-167]] | A table of what each source allows; Binance's new terms stated; no Bybit storage before its terms are read | OBRIUM brief | Active |
| [[D-168 Every chart setting is declared once and opens in its own box\|D-168]] | Right-click opens small nested settings boxes made from one list; OBRIUM stands behind the candles | The user's request | Active |
| [[D-169 The recorder runs on the user's own machine and writes down its gaps\|D-169]] | A small private recorder keeps market data and lists what it missed | OBRIUM brief | Active |
| [[D-170 Each indicator has its own boxes for calculation and drawing\|D-170]] | A gear per indicator opens boxes for calculation, each line, histogram and levels | The user's request | Active |
| [[D-171 Footprint and heatmap have their own boxes\|D-171]] | Boxes for footprint cells and imbalances, the live heatmap and the book behind the price | The user's request | Active |
| [[D-172 A thin frame is the default and the interface size is adjustable\|D-172]] | A thinner default layout and a size slider for the bars | The user's request: the whole middle for the work | Active |
| [[D-173 Chart tabs and a movable rail\|D-173]] | Named chart tabs to add, drag, duplicate and bring back; rail icons in the user's order | The user's request | Active |
| [[D-174 How condition alerts decide\|D-174]] | Fires on becoming true, once per event; missing data neither fires nor re-arms | OBRIUM item 7 | Active |
| [[D-175 Condition alerts in the bell panel\|D-175]] | Set and watched in the bell's panel, eight kinds with live data | OBRIUM item 7 | Active |
| [[D-176 Alerts on funding, open interest and liquidations\|D-176]] | Three more kinds; the same event never fires twice after a feed drops | OBRIUM item 7 | Active |
| [[D-177 The empty start screen\|D-177]] | Charts and Terminal start empty; the screen is the user's to set up | Workspace W1 | Active |
| [[D-178 Floating windows\|D-178]] | Charts open as floating windows that snap to edges or dock into tiles | Workspace W2 | Active |
| [[D-179 Footprint cell shapes, candle profile and value area\|D-179]] | Three cell shapes, a side profile and a value area per candle | Workspace W4 | Active |
| [[D-180 A trade-list window\|D-180]] | A trade list as a window, set up in boxes | Workspace W3 | Active |
| [[D-181 Settings templates\|D-181]] | Settings boxes save and apply named templates | Workspace W4 | Active |
| [[D-182 Cumulative delta alerts\|D-182]] | Alerts on bought minus sold since midnight UTC | OBRIUM item 7 | Active |
| [[D-183 Quiet headlines are not a stopped feed\|D-183]] | An answered headline request keeps the feed current | Data health | Active |
| [[D-184 The browser check runs in parts\|D-184]] | The browser check runs as five parts side by side | Testing | Active |
| [[D-185 The heatmap reads the recorder on this computer\|D-185]] | The heatmap reads your own recorder on this computer | Data | Active |
| [[D-186 Alerts can watch your own Builder strategies\|D-186]] | Alerts can watch the entry rule of your own strategy | Alerts | Active |
| [[D-187 Position size lives in RISK\|D-187]] | Position size calculator in the RISK screen | Risk | Active |
| [[D-188 One desktop for charts and market pages\|D-188]] | Charts and market pages share one desktop | Workspace | Active |
| [[D-189 The tool tabs are desktop windows too\|D-189]] | The tool tabs are windows of the desktop | Workspace | Active |
| [[D-190 Cumulative volume delta has its own window\|D-190]] | Cumulative volume delta has a window of its own | Workspace | Active |
| [[D-191 Times start on the computer's own zone\|D-191]] | Times start on the computer's own zone; any zone can be searched | Display | Active |
| [[D-192 The list of everything shows the main pages first\|D-192]] | The list of everything shows favourites and the main pages first, the rest under Advanced | Workspace | Active |
| [[D-193 The terminal is an empty desktop with windows\|D-193]] | The Terminal is an empty desktop, and everything opens as a window | Workspace | Active |
| [[D-194 The Academy has learning paths\|D-194]] | The Academy has learning paths | Academy | Active |
| [[D-195 The shipped build has no data\|D-195]] | The build given to others comes without data; users connect their own | Data | Active |
| [[D-196 One shape for data providers\|D-196]] | Screens ask a data provider, not Binance; dated crypto futures listed | Data | Active |
| [[D-197 A page that presents OBRIUM, and a new mark\|D-197]] | A page that presents the app at /welcome; a new logo | Design | Active |
| [[D-198 The main address presents or opens the app\|D-198]] | Signed out, the main address presents the app; signed in, it opens it | Design | Active |
| [[D-199 The page can be tried, not only read\|D-199]] | The presenting page has demonstrations, each marked as made up | Design | Active |
| [[D-200 Profiles reach as far as chosen, grid lines stop at bars\|D-200]] | How far a profile reaches can be chosen; grid lines stop at bars and can be shaped | Charts | Active |
| [[D-201 A new year without its yield file\|D-201]] | In early January the yields reach one year further back | Data | Active |
