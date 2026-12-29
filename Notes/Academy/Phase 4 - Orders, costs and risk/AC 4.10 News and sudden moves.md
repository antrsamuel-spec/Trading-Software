---
tags: [academy, lesson]
lesson: news
path: required
minutes: 6
source: frontend/src/academy/lessons/p4-10-news.lesson
---

# 4.10 News and sudden moves

> **In plain words:** What the news alerts can do, why the price is usually faster, and what to check before reacting.

Up: [[Academy Index]] · Previous: [[AC 4.9 The event calendar|The event calendar]] · Next: [[AC 4.11 Stress tests for your positions|Stress tests for your positions]]

| | |
|---|---|
| Path | Phase 4 · Orders, costs and risk · required, in order |
| Kind | A tool of this app |
| Time | about 6 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 4.10 · about the News window tab |
| Demonstrations | 0 on the chart, 6 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 4.9 The event calendar|The event calendar]]

> [!abstract]- Words used here
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. Two kinds of alert
2. The globe
3. Who says it: newsrooms and officials
4. The price is usually first
5. Searching
6. Before you react
7. Limits
8. Check yourself (4 questions)

## Step 1: Two kinds of alert

When something big happens, a panel fills the right side of the screen on every tab.

- **News**: a newsroom marked a story about markets as breaking, or two newsrooms reported the same event. You see the headline, a short summary and a link.
- **Sudden price move**: a watched price moved sharply within 60 seconds. No reason is known yet.

| Watched | Alert from |
|---|---|
| 8 large coins | 2 % in 60 seconds |
| 14 stock contracts on Binance | 2.5 % in 60 seconds |
| 2 index-fund contracts (SPY, QQQ) | 1 % in 60 seconds |

> [!example] In the app: News window tab
> The *Show me* button opens the News window tab and outlines the part described here.
>
> The latest headlines, newest first. Choose "Major only" to see what counts as big.

> [!example] In the app: News window tab
> The *Show me* button opens the News window tab and outlines the part described here.
>
> Switch the news pop-ups on or off. The switch for price moves is next to it.

## Step 2: The globe

Above the headlines turns a globe. Countries in the latest headlines glow: the more headlines, the brighter.

> [!example] In the app: News window tab
> The *Show me* button opens the News window tab and outlines the part described here.
>
> Drag to turn it, scroll to zoom, click a country to see only its headlines. Click the sea to see all again.

> [!example] In the app: News window tab
> The *Show me* button opens the News window tab and outlines the part described here.
>
> The same choice as a list, with the number of headlines per country. It works with the keyboard.

A headline counts for a country when it names the country, its people, its capital or its central bank: "German", "Berlin" and "Bundesbank" all count for Germany. That is a rule, not understanding, so some headlines land on the wrong country ("Paris Hilton" counts for France). The newsrooms mostly write about a few large countries, so most countries have no headlines at a given moment.

**Surface** changes what the globe is painted with: the plain map, yesterday's picture from a satellite, the Earth without clouds, or its lights at night. **Day and night** darkens the half on which the sun is down.

> [!example] In the app: News window tab
> The *Show me* button opens the News window tab and outlines the part described here.
>
> The surface of the globe. The satellite takes its picture in strips over a day, so today's is still missing.

## Step 3: Who says it: newsrooms and officials

Six authorities post here themselves: the Federal Reserve, the New York Fed, the European Central Bank, the Bundesbank, the European Commission and the International Energy Agency.

> [!example] In the app: News window tab
> The *Show me* button opens the News window tab and outlines the part described here.
>
> "Official voices" leaves only those six. In the terminal, the button Official on the page N does the same.

| | Newsroom | Authority |
|---|---|---|
| Speed | Often minutes after the event | Exact on time for planned decisions |
| What it says | What happened, and what others think of it | What was decided, in careful words |
| What is missing | The full text | Doubts, and what went wrong |

For a rate decision, read the authority for the wording and the newsroom for the reaction. An official post alone does not open an alert: most of them are speeches and statistics. Together with a newsroom that reports the same event, it does.

## Step 4: The price is usually first

Professional traders pay for news that arrives in fractions of a second, and their computers react to it. Free headlines come later.

A real example: on 23 November 2026 Nvidia brought back its chief executive. All times are UTC.

| Time | What happened | NVDA contract on Binance |
|---|---|---|
| 13:55 | The price starts to jump | from 136 to 149 within a minute |
| 13:56 to 13:57 | Second and third minute | closes at about 154, then 155 |
| 14:02:30 | First post found among 17 accounts we checked | 159 to 162 |
| 14:03 to 14:10 | The price swings | between 158 and 165 |

The headline came about seven minutes after the jump began. The price alarm is built to notice the first minute.

## Step 5: Searching

`N` on the desktop opens a window with the headlines about the loaded market. Type words to search instead:

| You type | You get |
|---|---|
| `N ETF` | Headlines with "etf" in them |
| `N ETF OR SEC` | Either word |
| `N "RATE CUT" -JAPAN` | Exactly this phrase, but nothing about Japan |
| `N TARIFF FROM:REUTERS` | One newsroom only |
| `N RATE FROM:OFFICIAL` | Only what central banks and authorities post themselves |

The app starts with the latest few posts of each newsroom. **Look further back** loads 100 older ones from each; press it again for more. How far that reaches depends on how much a newsroom posts: hours for some, weeks for others.

**Alert me** keeps the search. As long as the page is open, a notice appears when a new headline fits.

## Step 6: Before you react

- **Has it moved already?** The alert shows the change over the last ten minutes for watched prices.
- **Is it true?** First reports are sometimes wrong, and accounts can be hacked.
- **What does it cost?** In fast markets the gap between buy and sell prices widens ([[AC 4.2 Trading costs|Trading costs]]).
- **Where are you wrong?** Prices often turn around after the first jump ([[AC 4.3 Stops, targets and R|Stops, targets and R]]).

> [!warning] Careful
> Looking back, the right trade always seems obvious. You remember the one big move and forget the many headlines that moved nothing or reversed.

## Step 7: Limits

- Only the listed newsrooms and watched prices are covered. Some stories are missed, and some alerts do not matter.
- The app must be open and connected. The panel cannot be seen while the window is minimised.
- The summary is the one the newsroom posted, not always the first paragraph of the article.

## Check yourself

**1. What did the Nvidia example show?**

- A. The headline came before the price moved
- B. The price jumped minutes before the first post
- C. Nothing moved

> [!success]- Answer
> **B. The price jumped minutes before the first post** Faster readers had already traded.

**2. A price alert says "no reason is known yet". What does it mean?**

- A. The price moved sharply, and the app does not know why
- B. The move will continue
- C. A headline is certain to follow

> [!success]- Answer
> **A. The price moved sharply, and the app does not know why** There may be no headline at all, and the move can reverse.

**3. The Fed has just decided. Where do you read the exact wording?**

- A. In the Fed's own post, under "Official voices"
- B. In the headline that arrived first
- C. On the globe

> [!success]- Answer
> **A. In the Fed's own post, under "Official voices"** A headline is somebody's summary. The careful words themselves are the news here.

**4. Why can a headline trade look easier afterwards than it was?**

- A. Headlines are always right
- B. You remember the winners and forget the headlines that did nothing
- C. Costs fall in fast markets

> [!success]- Answer
> **B. You remember the winners and forget the headlines that did nothing** This is called hindsight bias.

---

Up: [[Academy Index]] · Previous: [[AC 4.9 The event calendar|The event calendar]] · Next: [[AC 4.11 Stress tests for your positions|Stress tests for your positions]]
