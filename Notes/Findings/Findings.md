---
tags: [findings, index]
---

# Findings

Important things discovered while building, one short note each. Up: [[Index]].

> **In plain words:** surprises and mistakes we ran into, so that nobody runs into them twice.

| ID | Area | Finding |
|---|---|---|
| [[F-001 Yahoo's newest row is provisional\|F-001]] | data | Yahoo's newest row is provisional |
| [[F-002 Yahoo over-limit requests return empty\|F-002]] | data | Yahoo over-limit requests return empty |
| [[F-003 ES $12.50 is the tick value, not the point value\|F-003]] | contracts | ES $12.50 is the tick value, not the point value |
| [[F-004 CME roll rule is the Monday before the third Friday\|F-004]] | contracts | CME roll rule is the Monday before the third Friday |
| [[F-005 Yahoo deletes expired contracts\|F-005]] | data | Yahoo deletes expired contracts |
| [[F-006 Yahoo rolled ES=F and NQ=F on 2026-09-14\|F-006]] | data | Yahoo rolled ES=F and NQ=F on 2026-09-14 |
| [[F-007 Yahoo has a 100-minute hole on 2026-11-05\|F-007]] | data | Yahoo has a 100-minute hole on 2026-11-05 |
| [[F-008 logicalToCoordinate returns 0 for fractional positions\|F-008]] | ui | logicalToCoordinate returns 0 for fractional positions |
| [[F-009 Parquet read with a schema drops file metadata\|F-009]] | data | Parquet read with a schema drops file metadata |
| [[F-010 Holiday hour sources disagree\|F-010]] | sessions | Holiday hour sources disagree |
| [[F-011 Yahoo has no bars for the Labor Day 2026 session\|F-011]] | data | Yahoo has no bars for the Labor Day 2026 session |
| [[F-012 Shifting timestamps for time zones breaks charts\|F-012]] | ui | Shifting timestamps for time zones breaks charts |
| [[F-013 Yahoo hourly bars align to half past on holiday sessions\|F-013]] | data | Yahoo hourly bars align to half past on holiday sessions |
| [[F-014 June 2026 ES expiry date conflict\|F-014]] | contracts | June 2026 ES expiry date conflict |
| [[F-015 NumPy slices expose the full array through base\|F-015]] | backtest | NumPy slices expose the full array through base |
| [[F-016 Truncating the future misses one-bar peeks\|F-016]] | backtest | Truncating the future misses one-bar peeks |
| [[F-017 Windows can serve js files as plain text\|F-017]] | ui | Windows can serve js files as plain text |
| [[F-018 Readout showed the previous symbol's prices\|F-018]] | ui | Readout showed the previous symbol's prices |
| [[F-019 A Phase 1 browser check passed for the wrong reason\|F-019]] | verification | A Phase 1 browser check passed for the wrong reason |
| [[F-020 Stops at entry plus or minus ATR produced impossible prices\|F-020]] | backtest | Stops at entry plus or minus ATR produced impossible prices |
| [[F-021 Vite 8 needs only 45 npm packages\|F-021]] | ui | Vite 8 needs only 45 npm packages |
| [[F-022 Python on Windows writes Windows line endings\|F-022]] | tooling | Python on Windows writes Windows line endings |
| [[F-023 Same numbers, different types, different fingerprint\|F-023]] | backtest | Same numbers, different types, different fingerprint |
| [[F-024 Binance's live trade feed is slow\|F-024]] | data | Binance's live trade feed is slow |
| [[F-025 Merged trades don't match bars - per-fill files do\|F-025]] | data | Merged trades don't match bars - per-fill files do |
| [[F-026 A browser check read Bitcoin's close as 5\|F-026]] | verification | A browser check read Bitcoin's close as 5 |
| [[F-027 Crypto fees are a percentage of value\|F-027]] | backtest | Crypto fees are a percentage of value |
| [[F-028 No free CME trade data, but free crypto trade data\|F-028]] | data | No free CME trade data, but free crypto trade data |
| [[F-029 Deribit rounds the gamma it publishes\|F-029]] | verification | Deribit rounds the gamma it publishes |
| [[F-030 Bitcoin chart footer mentioned Yahoo\|F-030]] | ui | Bitcoin chart footer mentioned Yahoo |
| [[F-031 Footprint hover read old data\|F-031]] | ui | Footprint hover read old data |
| [[F-032 Footprint cells were too faint to read\|F-032]] | ui | Footprint cells were too faint to read |
| [[F-033 The look-ahead check had to mirror order flow too\|F-033]] | backtest | The look-ahead check had to mirror order flow too |
| [[F-034 Re-run ignored the pinned window for order flow\|F-034]] | api | Re-run ignored the pinned window for order flow |
| [[F-035 The commission warning still said placeholder\|F-035]] | backtest | The commission warning still said placeholder |
| [[F-036 Order-flow tests failed before Binance published yesterday\|F-036]] | orderflow | Order-flow tests failed before Binance published yesterday |
| [[F-037 Supertrend could read the last bar at the start\|F-037]] | backtest | Supertrend could read the last bar at the start |
| [[F-038 RSI counted the first bar as no change\|F-038]] | backtest | RSI counted the first bar as no change |
| [[F-039 Pandas returned read-only arrays\|F-039]] | backtest | Pandas returned read-only arrays |
| [[F-040 A test read the real strategies folder\|F-040]] | verification | A test read the real strategies folder |
| [[F-041 Second Add to portfolio replaced the first leg\|F-041]] | ui | Second Add to portfolio replaced the first leg |
| [[F-042 Builder risk settings depended on the button used\|F-042]] | integration | Builder risk settings depended on the button used |
| [[F-043 Fingerprints changed without a version bump\|F-043]] | reproducibility | Fingerprints changed without a version bump |
| [[F-044 Portfolio drawdown was understated\|F-044]] | portfolio | Portfolio drawdown was understated |
| [[F-045 Drawdown sign differed between tabs\|F-045]] | integration | Drawdown sign differed between tabs |
| [[F-046 Command line differed from the app\|F-046]] | integration | Command line differed from the app |
| [[F-047 Notes named CL and GC, which are not configured\|F-047]] | docs | Notes named CL and GC, which are not configured |
| [[F-048 File Catalog missed everything since Phase 4\|F-048]] | docs | File Catalog missed everything since Phase 4 |
| [[F-049 System check crashed when the app was not running\|F-049]] | tooling | System check crashed when the app was not running |
| [[F-050 Binance metrics are stamped 5 minutes early\|F-050]] | look-ahead | Binance metrics are stamped 5 minutes early |
| [[F-051 Crypto results showed a roll-jump warning\|F-051]] | integration | Crypto results showed a roll-jump warning |
| [[F-052 Long-horizon t-values could contradict their IC\|F-052]] | research | Long-horizon t-values could contradict their IC |
| [[F-053 Today's positioning arrived only the next morning\|F-053]] | data | Today's positioning arrived only the next morning |
| [[F-054 Two requests writing the same file could crash on Windows\|F-054]] | reliability | Two requests writing the same file could crash on Windows |
| [[F-055 Chart colours were scattered through the code\|F-055]] | ui | Chart colours were scattered through the code |
| [[F-056 One missing bar crashed the chart request\|F-056]] | data quality | One missing bar crashed the chart request |
| [[F-057 A bar ending at the CME reopening looked unfinished\|F-057]] | timeframes | A bar ending at the CME reopening looked unfinished |
| [[F-058 Equity charts went blank after a colour change\|F-058]] | ui | Equity charts went blank after a colour change |
| [[F-059 Reading a file while it was being replaced could fail\|F-059]] | reliability | Reading a file while it was being replaced could fail |
| [[F-060 Market data licences do not allow showing the data to the public\|F-060]] | legal | Market data licences do not allow showing the data to the public |
| [[F-061 Public API answers showed a local folder path\|F-061]] | privacy | Public API answers showed a local folder path |
| [[F-062 The app's branding resembled Binance's\|F-062]] | legal | The app's branding resembled Binance's |
| [[F-063 Public visitors could save and delete files on the owner's PC\|F-063]] | security | Public visitors could save and delete files on the owner's PC |
| [[F-064 One Parquet file read gained columns from its folder names\|F-064]] | data | One Parquet file read gained columns from its folder names |
| [[F-065 Tabs defaulted to ES and to a source the browser does not have\|F-065]] | interface | Tabs defaulted to ES and to a source the browser does not have |
| [[F-066 A slow load left the previous coin's prices under the new coin's name\|F-066]] | interface | A slow load left the previous coin's prices under the new coin's name |
| [[F-067 Clearing site data could not delete the engine's database\|F-067]] | privacy | Clearing site data could not delete the engine's database |
| [[F-068 Crypto daily bars were a day early and the forming day counted as complete\|F-068]] | data | Crypto daily bars were a day early and the forming day counted as complete |
| [[F-069 There is no free history of the full order book\|F-069]] | data | There is no free history of the full order book |
| [[F-070 Binance futures streams moved to separate paths\|F-070]] | data | Binance futures streams moved to separate paths |
| [[F-071 Binance REST candles settle seconds after the close\|F-071]] | data | Binance REST candles settle seconds after the close |
| [[F-072 No free news feed can be used from the browser\|F-072]] | data | No free news feed can be used from the browser |
| [[F-073 Newsroom posts are live and free but later than the price\|F-073]] | data | Newsroom posts are live and free, but later than the price |
| [[F-074 Live chart checks fail on main too\|F-074]] | Charts froze behind background downloads; fixed (D-105) |
| [[F-075 Chart library drops quick second clicks\|F-075]] | chart | Quick second clicks were lost when drawing; the app reads clicks itself (D-108) |
| [[F-076 Black screen when adding indicators\|F-076]] | chart | Adding an indicator with live candles on blanked the page; guarded updates and error boundaries |
| [[F-077 Quant lessons too thin for mastery\|F-077]] | academy | Quant lessons of about 22 minutes are summaries, not mastery; Quant 5 deeper, resolved: Quant 1-5 all in the deeper format (D-114 to D-118) |
| [[F-078 Chart types hard to tell apart\|F-078]] | chart | Two chart types both said "order book" and layouts hid the type; resolved with distinct names, chart titles and one drawing bar (D-121) |
| [[F-079 Binance publishes exact trade files later than before\|F-079]] | orderflow | Exact trade files now appear two mornings later, so the footprint's default day and the order-flow backtest failed until about 08:30 UTC; resolved: both use the newest published day |
| [[F-080 Month labels were one month off in American time zones\|F-080]] | chart | Charts named the old month at a month's start in Chicago and New York time; resolved |
| [[F-081 October 2025 US prices were never published\|F-081]] | data | One month is missing in the US price index; comparisons name the month they use; resolved |
| [[F-082 Chance of a gain missed the falling side\|F-082]] | options | Rounding hid half of the range in the option calculator; found by looking at the screen; resolved |
| [[F-083 A live trade could be stored twice\|F-083]] | live screen | A trade arriving while the newest trades were loading counted twice; found by a browser check; resolved |
| [[F-084 The command line dropped words of a search\|F-084]] | terminal | "crypto" was thrown away in a news search; found by looking at the screen; resolved |
| [[F-085 Coins with tiny prices showed zero\|F-085]] | prices | About 30 coins with a price step of 0.0000001 showed 0; found by an independent calculation; resolved |
| [[F-086 A half-loaded footprint candle looked complete\|F-086]] | orderflow | Candles with part of their trades were drawn as finished; now they stay plain until complete; resolved |
| [[F-087 The footprint was empty late in the hour\|F-087]] | orderflow | After the half hour the newest candles loaded last; resolved |
| [[F-088 Tables cut links in half\|F-088]] | interface | The Legal overview showed link code; resolved |
| [[F-089 A live footprint candle once lacked a tenth of its volume\|F-089]] | orderflow | Once, a just-finished live footprint candle had ~10% less volume than Binance's; the candle was marked incomplete, the check ignored it; resolved |
| [[F-090 Trend, momentum and carry on Binance perpetuals\|F-090]] | research | One locked test each: trend t = 2.55 (passes 2.39), momentum 2.34 (misses), ranked carry 1.63 (fails); noted |
| [[F-091 Binance stamped its statistics early for six weeks\|F-091]] | look-ahead | Files of 1 Oct to 15 Nov 2026 carry the time 5 minutes early; one timing rule for files and live values; resolved |
| [[F-092 Footprint candles stayed incomplete after the full hour\|F-092]] | orderflow | In the first half hour after a full hour, finished live candles could stay marked incomplete; resolved |
| [[F-093 The saved file held the sign-in\|F-093]] | security | The file written by SAVE held the sign-in tokens since phase 52; left out now; delete older files; resolved |
| [[F-094 The quarter of the day explains little\|F-094]] | research | Lows and highs by quarter of the day look almost like coin tosses; the time quarters indicator says nothing about direction |
| [[F-095 Bitcoin stayed inside the expected range more often than a bell curve\|F-095]] | research | 77.9 % of 1,000 days closed inside one usual move, 5.2 % outside two |
| [[F-096 Short yields move before the Fed does\|F-096]] | research | The two-year yield moved with the Fed's step 13 of 19 times before it, 7 of 19 on the day; no simple rule for real yields and Bitcoin |
| [[F-097 Ships in five straits from 2022 to 2026\|F-097]] | data | Suez lost almost half of its ships in 2024, Hormuz four fifths in 2026 |
| [[F-098 Chrome refuses the second part of a file it is still caching\|F-098]] | browser | Pictures of ports failed at times; these requests now bypass the cache; resolved |
| [[F-099 Delta of an option was explained as delta of the order flow\|F-099]] | academy | Words with two meanings are now explained by lesson; resolved |
| [[F-100 One address of Binance was missing in the privacy policy\|F-100]] | legal | data.binance.vision is named now, and a test compares code, header and policy; resolved |
| [[F-101 The weights of US inflation follow from its index numbers\|F-101]] | data | Calculated to about 0.05 points; a split that does not fit is refused |
| [[F-102 Days on the charts began at midnight world time\|F-102]] | charts | Dates on the time axis now stand at midnight of the chosen zone, and daily candles carry their own date; resolved |
| [[F-103 A page waited up to an hour after a source failed\|F-103]] | data | Pages of the terminal ask again after 1, 3, 9 and 27 minutes; resolved |
| [[F-104 Pages with options stood still for moments\|F-104]] | browser | Formatters are built once, options are prepared once for all prices, refreshes run in small pieces; resolved |
| [[F-105 Deribit has only about half of the Bitcoin options\|F-105]] | data | Options on a US fund are about as large; the pages say that only Deribit is counted |
| [[F-106 Option trades of a break could be missing\|F-106]] | data | Every gap is filled from the last certain moment, and until then the pages say that they are loading; resolved |
| [[F-107 Zero gamma was not always the nearest one\|F-107]] | options | With two changes of sign near the price, the farther one could be shown; now the nearest counts and GEX names the other; resolved |
| [[F-108 The gamma field forgot what had ended\|F-108]] | options | After an expiry, past hours without a record lost the options that had just ended; they now keep the last known ones; resolved |
| [[F-109 Small errors that only showed at full size\|F-109]] | charts | Whole numbers were cut off instead of rounded, zero gamma drew a line across the chart when it jumped, sliders stopped early; resolved |
| [[F-110 The ordinary backtest left funding out\|F-110]] | backtest | A perpetual makes its holders pay each other; ordinary tests ignored it; now every test counts it; resolved |
| [[F-111 Prices before a share split were not converted\|F-111]] | data | Binance leaves candles before a split unconverted, so a split looked like a crash; converted everywhere; resolved |
| [[F-112 What a year of stock contracts says about nights, strength and leverage\|F-112]] | research | A year of 261 contracts: nights say nothing about sessions, weekends are not taken back, strength is undecided, leveraged funds keep their promise only for a day |
| [[F-113 The draft of the signal lab held one candle too long\|F-113]] | builder | The strategy drafted from a measured signal lasted one candle longer than the measurement; resolved |
| [[F-114 A quiet market was called not live\|F-114]] | ui | A share nobody trades at night was shown as not live; every connection now carries a heartbeat; resolved |
| [[F-115 What our own tests of known ideas say\|F-115]] | research | Famous ideas put through the laboratory: most do nothing, a few earn less than they cost; the size of moves repeats, the direction does not |
| [[F-116 No second try after a missed start\|F-116]] | ui | Without internet at the start the list of markets stayed at two coins until a reload; the app now keeps trying; resolved |
| [[F-117 Too many requests and no brake\|F-117]] | data | Quick clicking could lock the app out at Binance for minutes; page and engine now share one meter and keep silent during a ban; resolved |
| [[F-118 What our tests of outside numbers say\|F-118]] | research | Futures positions, the spot market and Bitcoin as a second market: none predicted prices by itself; informational |
| [[F-119 A missing spot market looked like a broken connection\|F-119]] | data | A market without spot would have shown a connection error; found before publishing; resolved |
| [[F-120 What our tests of money, mood and attention say\|F-120]] | research | Liquidity, fear and greed and Wikipedia attention: none predicted prices by itself; informational |
| [[F-121 The strongest ideas kept little of their advantage\|F-121]] | research | The ten best ideas of 2022 to 2025 kept a quarter of their advantage in 2026, or less |
| [[F-122 What the tests of lesson claims showed\|F-122]] | research | Round prices, expiries, volatility, releases, yields, the dollar and the rate path, counted |
| [[F-123 A refused request was blamed on the connection\|F-123]] | data | Deribit refused its volatility index for a while; the app said to check the internet connection |
| [[F-124 Two saves could run at once in the browser\|F-124]] | web-app | A save could begin while the last one was still writing |
