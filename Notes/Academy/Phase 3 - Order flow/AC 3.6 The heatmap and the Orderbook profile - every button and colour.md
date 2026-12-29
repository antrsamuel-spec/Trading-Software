---
tags: [academy, lesson]
lesson: heatmap-buttons
path: required
minutes: 13
source: frontend/src/academy/lessons/p3-06-heatmap-buttons.lesson
---

# 3.6 The heatmap and the Orderbook profile: every button and colour

> **In plain words:** Each control of the Heatmap chart and of the Orderbook profile indicator, and exactly how the pictures are made.

Up: [[Academy Index]] · Previous: [[AC 3.5 Reading the orderbook like a professional|Reading the orderbook like a professional]] · Next: [[AC 3.7 Reading the heatmap - what orders really did|Reading the heatmap: what orders really did]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | A tool of this app |
| Time | about 13 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.6 · about the Chart window tab |
| Demonstrations | 0 on the chart, 7 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.5 Reading the orderbook like a professional|Reading the orderbook like a professional]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Bid**: A waiting order to buy.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. What a heatmap is
2. The Heatmap chart and the Orderbook profile
3. The parts of the live heatmap
4. Control 1: Contrast
5. Control 2: Rows
6. Control 3: Trades
7. Back to live
8. The readout: the most useful part
9. The Orderbook profile
10. Check yourself (4 questions)

## Step 1: What a heatmap is

The orderbook shows waiting orders **now**. A heatmap keeps a picture of every moment and puts them side by side, so you see how waiting orders **changed**. The footprint shows something else: trades that **happened** ([[AC 3.8 Reading a footprint chart|Reading a footprint chart]]).

## Step 2: The Heatmap chart and the Orderbook profile

| | Heatmap | Orderbook profile |
|---|---|---|
| What it is | A chart type | An indicator for candles and footprints |
| Shows | The book, second by second | Candles with the book behind them |
| A new picture every | Half a second | 10 seconds, averaged per minute |
| Remembers | Up to 4 hours of this visit | 7 days, saved in your browser |
| Records while | It is open, and up to 2 minutes after you leave it | Only while a chart shows it and the browser tab is in front |
| Best for | How orders appear and vanish | Where large orders sat, over hours |

Neither can show the time before you opened it. Binance offers no free history of the full book. That is also why no backtest uses a heatmap: some candles would have the information and others would not.

## Step 3: The parts of the live heatmap

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Heatmap) and outlines the part described here.
>
> Time runs to the right and price runs upwards. Bright means many orders waiting there at that moment.

- **Colour**: dollars waiting at that price. Dark is little, bright is a lot.
- **Green line**: the highest bid. **Red line**: the lowest ask. The gap is the spread.
- **Circles**: trades.
- **Book now** on the right: the order book at this moment, as bars.
- **Fainter areas**: beyond the first 1,000 prices. There the app only knows orders that changed since.

Read a row like this: a bright line that goes on for minutes is an order, or a group of orders, that stayed.

## Step 4: Control 1: Contrast

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Heatmap) and outlines the part described here.
>
> Right makes smaller orders brighter. Left shows only the largest ones.

The app looks at everything on the screen. Cells in the **brightest 1 %** get full colour. The slider changes that limit, from a quarter to four times the normal brightness.

| Position | You see | Use it to |
|---|---|---|
| Left | Only the few largest orders | Find the big levels |
| Middle | The normal view | Start here |
| Right | Small orders too | See thin areas and gaps |

> [!warning] Careful
> Colours are compared with what is **on the screen**. Zooming or scrolling can make the same order look brighter or darker. Never compare brightness between two screenshots. Hover and read the dollars.

## Step 5: Control 2: Rows

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Heatmap) and outlines the part described here.
>
> Add neighbouring prices together into thicker rows.

The finest row is about 0.002 % of the price, for example $2 on Bitcoin. The choices are Finest, x2, x5, x10 and x25.

- **Finest**: exact prices. A trader who spreads an order over ten prices looks small.
- **x10 or x25**: zones. Spread-out orders add up and become visible, but the exact price is lost.

## Step 6: Control 3: Trades

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Heatmap) and outlines the part described here.
>
> Switch the circles on or off.

- **Size**: the volume in that moment. Bigger circle, more traded.
- **Colour**: green part is buying at the ask, red part is selling at the bid.
- **Height**: the **average** price of those trades.
- When you zoom out, several half-seconds are joined into one circle. A big circle may then be many small trades.

Circle sizes are compared with the other circles on the screen, so zooming changes them as well.

## Step 7: Back to live

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Heatmap) and outlines the part described here.
>
> The heatmap follows the newest moment. When you drag it away, a button **Back to live** appears at its lower right. A double-click does the same.

| Action | Result |
|---|---|
| Mouse wheel | Zoom time |
| Shift or Ctrl + wheel | Zoom price |
| Drag the price axis | Zoom price |
| Drag the chart | Move around, which stops following live |
| Double-click | Back to live |
| Hover | Exact numbers for that price and moment |

## Step 8: The readout: the most useful part

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab (Chart: Heatmap) and outlines the part described here.
>
> Hover anywhere and read the exact numbers here.

It gives the time, the price range, the dollars and coins waiting, the side, and the coins bought and sold in that moment. The trades are for the **whole moment**, at all prices, not only for that row.

## Step 9: The Orderbook profile

Open **Indicators** on a candle or footprint chart and add **Orderbook profile**. The order book then appears behind the candles.

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab and outlines the part described here.
>
> The line below the chart says how many minutes were recorded.

- **Colour**: the average amount waiting in that price row during the candle.
- **Bars at the right edge**: the book now.
- **Best bid, best ask**: from the last picture, up to 10 seconds old.
- **Largest cell**: the biggest amount in the picture.
- Bitcoin rows are $10 here, Ether rows are $1.

Only candles that were recorded have colour. An empty background means "not recorded". It does not mean "no orders".

> [!info] Two different ways to colour
> - **Heatmap**: dollars waiting, scaled so that the brightest 1 % of what is on screen gets full colour, changed by Contrast.
> - **Orderbook profile**: dollars per unit of price, scaled so that the brightest 3 % of cells look equally bright. One huge order does not wash out the rest. The app asks for 1,000 prices a side every 10 seconds. In busy markets that covers only a few tenths of a percent around the price.

> [!info] What is averaged away
> In the live heatmap, columns older than 15 minutes are averaged into 5-second columns, and columns older than 4 hours are deleted. A row that was missing in one of the averaged pictures counts as zero there.
>
> So an order of 100 coins that existed for half of the 5 seconds shows up as about 50. Old parts of the picture look calmer than they really were.

## Check yourself

**1. You zoom out and a level looks darker than before. What happened?**

- A. The orders were cancelled
- B. The colours are now compared with more of the book, so the same order looks smaller
- C. The connection was lost

> [!success]- Answer
> **B. The colours are now compared with more of the book, so the same order looks smaller** Colour depends on what is on the screen. Hover to compare real dollars.

**2. A circle on the zoomed-out heatmap is very large. What do you know?**

- A. One trader made one huge trade
- B. Much was traded in that stretch of time, possibly in many small trades
- C. The price will reverse

> [!success]- Answer
> **B. Much was traded in that stretch of time, possibly in many small trades** Circles join all trades in their time window.

**3. The background behind yesterday's candles is empty. Why?**

- A. Nothing was recorded, because no chart showed it then
- B. Nobody had orders waiting
- C. Binance was closed

> [!success]- Answer
> **A. Nothing was recorded, because no chart showed it then** The app records only while a chart shows it. Empty means unknown.

**4. What does the fainter part of the live heatmap mean?**

- A. Older data
- B. Prices beyond the first 1,000 levels, where only changed orders are known
- C. Small orders

> [!success]- Answer
> **B. Prices beyond the first 1,000 levels, where only changed orders are known** The app's starting picture covers 1,000 prices per side. Beyond that its knowledge is incomplete.

---

Up: [[Academy Index]] · Previous: [[AC 3.5 Reading the orderbook like a professional|Reading the orderbook like a professional]] · Next: [[AC 3.7 Reading the heatmap - what orders really did|Reading the heatmap: what orders really did]]
