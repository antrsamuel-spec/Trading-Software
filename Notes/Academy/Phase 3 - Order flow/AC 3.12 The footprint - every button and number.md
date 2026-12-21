---
tags: [academy, lesson]
lesson: footprint-buttons
path: required
minutes: 12
source: frontend/src/academy/lessons/p3-12-footprint-buttons.lesson
---

# 3.12 The footprint: every button and number

> **In plain words:** How the live footprint chart works, what its settings change, and how every number is calculated.

Up: [[Academy Index]] · Previous: [[AC 3.11 Point of control and volume at price|Point of control and volume at price]] · Next: [[AC 3.13 Footprint patterns, and how to test each one|Footprint patterns, and how to test each one]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | A tool of this app |
| Time | about 12 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.12 · about the Chart tab |
| Demonstrations | 1 on the chart, 4 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.8 Reading a footprint chart|Reading a footprint chart]], [[AC 3.10 Imbalances and stacked imbalances|Imbalances and stacked imbalances]] and [[AC 3.11 Point of control and volume at price|Point of control and volume at price]]

> [!abstract]- Words used here
> - **Absorption**: Waiting orders take in heavy aggressive trading, and the price does not move on.
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Squeeze**: A very quiet stretch, or traders forced to buy back (the lesson says which).
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Imbalance**: One side is much bigger than the other. In a footprint: at least 3 times.
> - **Point of control (POC)**: The price row where the most was traded.

## What you will learn

1. Opening it
2. Which candles have rows
3. Row size
4. The panes below
5. Heavy absorption
6. What each cell shows
7. The readout
8. Check yourself (4 questions)

## Step 1: Opening it

Set the chart type to **Footprint**. It is the normal candle chart: the same coins, timeframes, drawings, alarms and indicators, and the newest candle moves with every trade. The difference is that each candle opens into price rows of bought and sold volume. The rows come from **every single trade**. Nothing is estimated from candles.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab (Chart: Footprint) and outlines the part described here.
>
> The guide has switched the first chart to footprint. Zoom in with the mouse wheel and candles open into rows; zoom out and they are ordinary candles again.

| Width of a candle on screen | What you see |
|---|---|
| Narrow | An ordinary candle |
| Medium | Coloured rows |
| From about 28 pixels | Each row's delta (bought − sold); the readout adds "Δ per row" |
| From about 38 pixels | Sold × bought in every row, rounded when space is short (`12` instead of `12.3`) |

All candles on the screen use one number size, as large as the space allows.

**Rows combine when they get thin.** When you zoom out or squeeze the price axis, a row would become too thin for a number. The chart then adds 2, 5, 10 ... neighbouring rows together on screen, so the numbers stay readable from further out. Professional order-flow platforms do the same. **Rows of** in the readout always says the row size you are looking at. Nothing is lost: combined rows hold exactly the trades of the rows inside them.

## Step 2: Which candles have rows

Binance's free list of trades is slow to load. So the chart loads only what you look at:

- The **newest trades** load first, up to 30 minutes of them at once. Older hours follow in the background, one hour at a time.
- A candle opens when **all** its trades are there. Until then it stays an ordinary candle, so a half-counted one can never fool you.
- **Scroll back** and the chart loads older trades, up to 24 hours. Candles before that stay ordinary.
- Each hour is saved in your browser, so the next visit is fast.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab (Chart: Footprint) and outlines the part described here.
>
> This line says how many trades are counted, since when, and whether new ones arrive live.

If it says "not streaming", the newest rows refresh only every 30 seconds. On the daily timeframe only today's candle opens, because yesterday's would need more than 24 hours of trades. A busy Bitcoin day takes a while to load.

The live list joins some fills that happened at the same moment. A few trades can therefore land in the neighbouring candle. That does not matter for watching. Strategy tests use Binance's exact daily files instead ([[AC 6.12 Order-flow strategies and their limits|Order-flow strategies and their limits]]).

## Step 3: Row size

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab (Chart: Footprint) and outlines the part described here.
>
> The price range of one row. Leave it empty and the app picks one that fits the timeframe.

This is the **most important setting**. It changes what you see without changing the trades.

| | Smaller rows | Larger rows |
|---|---|---|
| Detail | More | Less |
| Trades per row | Few, so numbers jump | Many, so numbers are calmer |
| Imbalances found | More, often by chance | Fewer |
| Busiest price (POC) | Jumps around | Steadier |

What **never** changes: volume, delta, open, high, low and close.

The setting is the smallest row. Zoomed out, the chart may show rows of 2, 5 or 10 times that size; the point of control and the imbalances are then found among the combined rows.

Automatic aims at about five rows for a usual candle, so rows are larger on longer timeframes. A useful check: try half and double the size. If your pattern disappears, it depended on the setting.

## Step 4: The panes below

**Delta** and **Cumulative delta** have a pane each. Switch them off or on under **Indicators**, like any other indicator. The **Orderbook profile** is there too: it draws the waiting orders behind the rows ([[AC 3.6 The heatmap and the Orderbook profile - every button and colour|The heatmap and the Orderbook profile: every button and colour]]).

## Step 5: Heavy absorption

**Absorption** means that waiting orders take in heavy aggressive trading and the price does not move on ([[AC 3.1 Bid, ask and the aggressor|Bid, ask and the aggressor]]). Add **Heavy absorption** under **Indicators** and the chart marks finished candles where that happened:

| Mark | Meaning |
|---|---|
| Green circle under a candle | Heavy selling at its low was absorbed by waiting buyers |
| Red circle above a candle | Heavy buying at its high was absorbed by waiting sellers |

A bigger circle means more, compared with what is usual. Point at the candle and the line at the top says how much was traded, at which price, and how many times the usual amount.

All of these must be true for a mark at the low (the high is the mirror image):

1. The sold volume in the lowest quarter of the candle's rows is at least **× usual** times (2.5 at first) the average of the candles before it. **Compared with** sets how many candles that is (20 at first; at least 10 must be there).
2. At least 1.5 times as much was sold as bought there.
3. The candle closed in the upper half of its range, above those rows.

Only finished candles are marked, using only trades up to their end. So a mark never disappears later, unless you change a setting or the row size. If there are no marks, nothing was that heavy; lower **× usual** to see more.

> [!warning] Careful
> A mark describes one candle. The price can still go on in the same direction afterwards. This app has not tested whether these marks predict anything.

## Step 6: What each cell shows

How to read `12 × 40` is taught in [[AC 3.8 Reading a footprint chart|Reading a footprint chart]]. These are the exact rules for the looks:

| Look | Rule |
|---|---|
| Green | More bought than sold |
| Red | More sold than bought |
| Grey | The two sides differ by less than 5 % of the row's volume |
| Stronger colour | More volume, compared with the biggest row of **everything loaded** |
| Outlined | Point of control: the row with the most volume |
| Bold green number | Bought volume at least 3 × the sold volume one row lower: a buying imbalance ([[AC 3.10 Imbalances and stacked imbalances\|Imbalances and stacked imbalances]]) |
| Bold red number | Sold volume at least 3 × the bought volume one row higher: a selling imbalance |

When numbers are written in, the colours are paler so the numbers stay easy to read.

## Step 7: The readout

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab (Chart: Footprint) and outlines the part described here.
>
> Hover over a candle: its numbers appear here. Hover over a row to add its own numbers.

| Sign | Meaning | Calculation |
|---|---|---|
| V | Volume in coins | all trades |
| Δ | Delta | bought − sold |
| POC | Point of control | lower edge of the busiest row as drawn |
| Rows of | Row size on screen | your row size, or a multiple of it when zoomed out |
| Row | The row under the mouse | sold × bought |
| Cumulative delta | Running delta, beside its pane | sum since midnight UTC, or since the first loaded trade |

> [!example] On the chart: One footprint bar
> **In the app:** this step's *Show on the chart* button opens **BTC** on **5-minute footprint chart** and marks the newest complete footprint bar, with its point of control, delta, volume and the busiest row explained. A card beside the chart reads out the actual numbers.
>
> A real candle, explained number by number.
>
> **Without the Academy:** Chart tab → Chart: Footprint, then Load → Symbol BTC → timeframe 5m.

> [!info] Who decides who was aggressive?
> The exchange marks each trade with the side that was **waiting**. If the buyer was waiting, the seller was in a hurry, so it counts as sold. There is no guessing.
>
> Every trade has a buyer and a seller for the same amount. "More bought than sold" always means more **aggressive** buying.
>
> If two rows have the same volume, the point of control is the one closer to the middle of the candle, and then the lower one. That makes results repeatable.

## Check yourself

**1. You make the rows half as big and find three times as many imbalances. What is most likely?**

- A. You discovered hidden information
- B. Small rows hold few trades, so one-sided rows appear by chance
- C. The data changed

> [!success]- Answer
> **B. Small rows hold few trades, so one-sided rows appear by chance** The trades are the same. Thin rows are one-sided more often.

**2. Why is a row grey?**

- A. Nothing traded there
- B. Buying and selling were almost equal there
- C. The data is missing

> [!success]- Answer
> **B. Buying and selling were almost equal there** Grey means the difference is under 5 % of the row's volume.

**3. Which numbers change with the row size?**

- A. Volume and delta
- B. The point of control and the imbalances
- C. Open and close

> [!success]- Answer
> **B. The point of control and the imbalances** Totals use all trades, so grouping does not matter. Anything that compares rows does.

**4. An older candle has no rows although you are zoomed in. What does that tell you?**

- A. Its trades are not completely loaded, or it is more than 24 hours old
- B. Nobody traded in that candle
- C. The rows are too small to see

> [!success]- Answer
> **A. Its trades are not completely loaded, or it is more than 24 hours old** A candle opens only when all its trades are there. The line under the chart says what is loaded.

---

Up: [[Academy Index]] · Previous: [[AC 3.11 Point of control and volume at price|Point of control and volume at price]] · Next: [[AC 3.13 Footprint patterns, and how to test each one|Footprint patterns, and how to test each one]]
