---
tags: [academy, lesson]
lesson: market-monitor
path: required
minutes: 7
source: frontend/src/academy/lessons/p2-9-market-monitor.lesson
---

# 2.9 The whole market at a glance

> **In plain words:** Read the market map and the sector table, and find out whether one coin moves or everything does.

Up: [[Academy Index]] · Previous: [[AC 2.8 The terminal's functions|The terminal's functions]] · Next: [[AC 2.10 Know the coin, and compare it|Know the coin, and compare it]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 7 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.9 · about the Terminal tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 2.8 The terminal's functions|The terminal's functions]]

## What you will learn

1. The first question
2. The market map: MAP
3. Sectors: SECT
4. Your own lists: W
5. Alarms at a distance
6. Check yourself (3 questions)

## Step 1: The first question

Your coin rises 4 %. Before you look for a reason in that coin, ask: **is it the coin, or the whole market?** Most coins follow Bitcoin most of the time. A coin that rises 4 % while everything else rises 5 % is weak, not strong.

Two functions answer this in seconds: **MAP** and **SECT**.

## Step 2: The market map: MAP

> [!example] In the app: Terminal tab
> The *Show me* button opens the Terminal tab and outlines the part described here.
>
> Type MAP and press Enter. The map opens in the active panel.

The map opens with coins. The buttons above it switch to **Stocks**, to **Metals, oil, FX** or to everything at once.

Each tile is one market:

- **Size**: how much was traded in 24 hours. Twice the area means twice the volume.
- **Colour**: green rose, red fell, and the stronger the colour, the bigger the move. From 8 % on, the colour no longer gets stronger.
- **Place**: markets of one sector lie together. Tiles move to new places only every 20 seconds, so that you can follow them.

Click a tile and the linked panels show that market. Click a sector's title to list its markets.

| What you see | What it suggests |
|---|---|
| Nearly everything is green or red | The whole market moves; your coin's own news matters less |
| One sector stands out | Money moves into or out of one theme |
| One bright tile among pale ones | Something about that coin; look at its news |
| Large tiles pale, small ones bright | Little money moves small coins; be careful with those prices |

**MAP FUND** colours the tiles by funding. Strong green means that longs pay a lot to keep their positions, so many traders are positioned the same way.

## Step 3: Sectors: SECT

**SECT** puts the same market into a table, one line per sector, with the whole market on top.

| Column | What it means |
|---|---|
| **Change** | Average of the sector, where markets with more traded volume count more |
| **Middle one** | Half of the markets did better than this, half worse |
| **Rising** | How many are higher than 24 hours ago |
| **Best, Worst** | The two ends of the list; click one to load it |

The two averages are most useful together:

> **Change** +6 %, **Middle one** −1 %: a few large coins rise and most of the sector does not. The headline "sector up 6 %" would be misleading.

> [!info] Where the sectors come from
> For coins the exchange has categories, and many coins are in several. Here every coin is counted once, in the category that describes it best, so that no volume is counted twice. The order is fixed: a coin that is both a meme coin and a layer 1 counts as a meme coin. Coins without a telling category are under "Other". Reasonable people would sort some coins differently. Shares, funds and raw materials are sorted by the app's own table.

## Step 4: Your own lists: W

You can keep several watchlists. In the watchlist's first menu, choose **New list…**, give it a name and add coins. `W` and the name opens it: `W MAJORS`. Two panels can show two different lists.

## Step 5: Alarms at a distance

`BTC ALRT -3%` fills in an alarm 3 % below the price of now; `+5%` is 5 % above. The exact level appears next to the box before you set it.

> [!warning] Careful
> All changes here compare the price with the one 24 hours ago. A coin that jumped 20 hours ago and has fallen since still shows as strongly green. Open its chart before you conclude anything. None of these screens says what happens next.

## Check yourself

**1. Your coin is up 4 %. SECT shows the whole market at +5 %, and 480 of 520 markets rising. What is the better description?**

- A. The coin is strong today
- B. The coin rises with the market, and a little less than it
- C. The coin has good news

> [!success]- Answer
> **B. The coin rises with the market, and a little less than it** With nearly everything rising, the market explains the move. The coin even lags behind it.

**2. A sector shows Change +6 % and Middle one −1 %. What happened?**

- A. A few large coins rose; most of the sector did not
- B. Every coin rose about 6 %
- C. The numbers contradict each other, so one is wrong

> [!success]- Answer
> **A. A few large coins rose; most of the sector did not** The first average is weighted by volume, so large coins dominate it. The middle one shows what the typical coin did.

**3. A tile on the map is bright green. Is the coin rising now?**

- A. Yes, green means rising at this moment
- B. Not necessarily: it is higher than 24 hours ago, and may have been falling for hours
- C. Yes, if the tile is also large

> [!success]- Answer
> **B. Not necessarily: it is higher than 24 hours ago, and may have been falling for hours** The colour compares with 24 hours ago. The chart shows when the move happened.

---

Up: [[Academy Index]] · Previous: [[AC 2.8 The terminal's functions|The terminal's functions]] · Next: [[AC 2.10 Know the coin, and compare it|Know the coin, and compare it]]
