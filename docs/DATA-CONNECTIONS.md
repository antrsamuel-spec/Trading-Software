# Connecting one's own data

> **In plain words:** there is now a second way to build the app, without any data in it. Its user chooses where the data comes from, and until then the app asks nobody for anything. The owner's own copy works as before.

Asked for on 30 December 2026. This is not legal advice: whether a source's terms allow its data in software given to others is a question for that source (D-195).

## Two builds from one code

| Build | How it is made | Data |
|---|---|---|
| Own (the default) | as always | every source is on; nothing changed |
| Empty | set `OBRIUM_EDITION=empty` before building | no source until the user connects it |

## Stage 1: built

- One list of sources with the addresses of each (`frontend/src/connections.ts`). A test holds it equal to the addresses the site's security headers allow.
- One gate for every request: the page's, the calculation engine's and live connections (`netGuard.ts`). An address that is not the app's own, this computer, sign-in, the user's recorder or a connected source is refused.
- A window to connect and disconnect sources, with a link to each one's terms. It opens after the first notice and from the data indicator in the top bar.
- The three data files that come with the own build are left out of the empty one, and no source is credited that is not connected.

## Still to do before the empty build can be given to anyone

| What | Why |
|---|---|
| Do not publish the files under `/feeds` with that build | The app no longer asks for them, but the server would still hand them out |
| Check each lesson figure and demo that quotes market numbers | They were calculated from Binance's data |
| Say "not connected" in each empty window | Today a window says the source could not be reached |
| Read the terms of every source in the list | Several are unread (`docs/DATA-RIGHTS.md`) |

## Stage 2: one shape for all providers (built)

The screens and live feeds ask a provider (`frontend/src/providers/`) for candles, trades, the order book, quotes and the figures of one market. Binance is the first and only adapter. It alone knows Binance's addresses and message formats; a test holds that.

A second provider is one new file with the same parts (`types.ts`) and one call to `setMarket`. It says in a sentence what it does not publish, and the screen that asked shows that sentence as it shows any failed load.

Dated futures of crypto coins (the quarterly contracts) are listed next to the perpetuals, with the day they end. They pay no funding, have no positioning data and no spot comparison.

What still speaks Binance: the calculation engine (Python) has its own adapters for candles and trades, and its backtests read Binance's archive; the request-limit counter (`live/budget.ts`) and the calendar's list of new and closing markets follow Binance's rules.

## Stage 3: traditional futures (needs access first)

A Rithmic adapter needs their developer kit and a conformance test. Still unknown: whether a browser may connect directly or a small program on the user's computer is needed. Futures also need trading hours, expiry and rolling from one contract to the next; the engine already has parts of this.
