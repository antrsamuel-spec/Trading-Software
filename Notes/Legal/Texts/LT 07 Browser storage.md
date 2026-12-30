---
tags: [legal, legal-text]
legal_text: storage
source: frontend/src/legal/docs/07-storage.legal
---

# Browser storage

> **In plain words:** The site uses no cookies. Your settings and the engine's data stay in your browser.

Up: [[Legal Texts Index]] · Previous: [[LT 06 Privacy policy|Privacy policy]] · Next: [[LT 08 Data sources|Data sources]]

*The exact text visitors see in the app's Legal tab. Values in «» come from `config/legal.toml`. Edit the source file, then run `node scripts/legal_texts.ts`.*

This site sets **no cookies**. Because the whole program runs in your browser, it keeps two kinds of data on your device. Both are strictly necessary for features you use, so no consent banner is needed (§ 25(2) TDDDG, Art. 5(3) ePrivacy Directive). Nothing here is used for tracking, analytics or advertising, and none of it is sent to anyone, except your sign-in to the sign-in service that issued it.

## Settings (local storage)

| Name | What it stores | Why |
|---|---|---|
| `appearance.v1` | Your layout, colour theme, custom colours and chart background, and the name you entered for the start page, if any | To keep the look you chose and greet you by name |
| `chart.workspace.v1` | The charts as they were arranged before charts and market pages shared one desktop. Read once to take them over; the app no longer changes it | So that nothing you had set up is lost |
| `chart.tabs.v1` | The chart tabs from before the one desktop, with their charts. Read once to take them over; the app no longer changes it | So that nothing you had set up is lost |
| `stage.v1` | How you set up the empty start screen: words, colours, background | To show it as you chose |
| `templates.v1` | Settings you saved under a name | To apply them again |
| `recorder.v1` | The address and token of your own recorder, if you connected one | To read its history. Left out of backups |
| `keys.v1` | Keyboard shortcuts you changed | So your keys work again on your next visit |
| `columns.v1` | Which table columns you hid | So they stay hidden on your next visit |
| `zone.v1` | The time zone you chose | So times stay in your zone on your next visit |
| `favourites.v1` | The pages you marked as favourites | So they stay at the top of the list |
| `symbols.favourite.v1` | The markets you starred in the search | So they stay at the top of it |
| `connections.v1` | The data sources you connected, in the build that comes without data | So they stay connected |
| `news.filter.v1` | Words you muted and the order of the headlines | So the news is shown your way next time |
| `academy.v1` | Lessons completed, quiz scores, best result of each final test, last step viewed, the learning path you chose | For the Academy's progress feature |
| `academy.guideSide` | Whether the lesson guide sits on the left or right | To keep your choice |
| `trials.v1` | The research log: which rules you tested or locked in the Research, Backtest, Optimize, Portfolio and Robustness windows, when, and the names of your research questions | To count your tries, which sets how strong a result must be, and to show if the log was changed |
| `research.trials` | Number of signals tested, kept by older versions of the app | Moved into the research log on the next visit, then deleted |
| `news.v1` | Whether news and price alerts pop up, and how the globe on the News window looks | To keep your choice |
| `chart.drawings.v1` | Everything you drew on the charts, per market: its position, colour and style, and any text you typed into it | To show your drawings again on every timeframe |
| `chart.drawbar.v1` | Where the drawing bar sits, whether it is folded or lies flat, and which tools it shows | To keep the bar as you arranged it |
| `chart.setups.v1` | Chart setups you saved (timeframe, style, indicators) | To apply them in one click |
| `alarms.v1` | Your price alarms and whether they play a sound | To check them against live prices while the page is open |
| `alerts.v1` | Your condition alerts and the last 50 times they fired | To check them against live data while the page is open and show what fired |
| `terminal.backup.v1` | A copy of what `terminal.v1` held before the desktop was rebuilt | So that nothing is lost |
| `terminal.v1` | Your desktops: for each the windows with their places, sizes, markets, functions and chart settings (the empty desktop called Main is not saved), your watchlists and their names, market screens you saved, and your last 20 commands | To show a saved desktop as you left it |
| `economy.v1` | The last US inflation figures with their parts, jobs figures, the newest weeks of US oil and gas and the euro yields you loaded, with the time | These offices allow few requests, answer slowly or show only the newest week, so the same figures are not loaded again each time |
| `options.v1` | The coins whose options you chose to keep recording on every screen | To go on recording on your next visit |
| `risk.v1` | The positions you typed into RISK or added from the calculator: coin, amount, price paid, and for options kind, strike and expiry | To test them again on your next visit |
| `notes.v1` | The notes you wrote: text, market, time, and the price at that moment | To show them on your next visit |
| `forward.v1` | The tests you locked in Research: the condition, its markets and settings, when you locked it, and what the last check showed | To check them again later |
| `journal.v1` | The trades you typed into JRNL or brought in from a file: market, side, prices, times, money results, fees, funding, tags and note | To show and count them on your next visit |
| `forwardrun.v1` | Forward tests you started: the frozen rule and settings, and the simulated trades since | To compare them with the backtest |
| `sync.v1` | When you last made a copy of your data, and which revision your recorder holds. Never the passphrase | To remind you and to avoid overwriting a newer copy |
| `prop.v1` | The prop firm rules you typed into JRNL | To check your trades against them |
| `errors.v1` | The last 200 errors the app ran into: where, the message, how often and when. Email addresses, keys, the queries of web addresses and your user folder are taken out | So a fault can be looked into. Nothing is sent; you export it yourself if you want to pass it on |
| `health.v1` | Whether a sound plays when a live feed stops | To keep your choice |
| `news.searches.v1` | News searches for which you pressed "Alert me" | To tell you when a new headline fits |
| `account.v1` | Your sign-in: your email address and the keys of the current session (never your password) | To keep you signed in. Deleted when you sign out |
| `legal.ack` | That you confirmed the first-visit notice, and its version | So the notice is not shown again, and market data may load |

## The engine's files (IndexedDB)

| What | Why |
|---|---|
| Downloaded prices, individual trades and positioning data | So the same day is not downloaded again |
| Saved strategies and portfolios, including the two included examples | So your work is kept between visits |
| Years of open interest and funding for the coins you chose to keep in HIST, with the dates already loaded | So you have values that Binance may no longer offer. Deleted when you press "Stop and delete" (funding stays, because the backtests use it) or delete everything below |
| A record of the options of a coin: once an hour the open interest and volatility of every option near the price, every five minutes the levels that follow from it. Written while an options screen is open, or on every screen if you press "Keep recording" | To show earlier days, which the exchange does not offer. The hourly part is deleted after 45 days, the five-minute part after 400 |
| Binance's list of markets (refreshed every six hours) | For the ticker search |
| Order-book snapshots recorded while a chart shows the Orderbook profile (averaged per minute), | To draw it. Recordings older than 7 days are deleted automatically |
| A picture or video you upload for the start screen. It stays in this browser and is never sent anywhere | To show it behind your start screen. Deleted when you press "Remove it" |

The browser also caches the program files (including the Python runtime) like any website, so later visits start quickly.

You can delete everything at any time with the button below, or through your browser's settings ("Clear site data"). Saved strategies and portfolios are deleted too, so keep a copy first: the function SAVE in the Terminal tab writes all of it into a file on your device.
