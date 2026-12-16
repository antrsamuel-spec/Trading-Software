---
tags: [academy, lesson]
lesson: footprint-buttons
path: required
minutes: 13
source: frontend/src/academy/lessons/p3-12-footprint-buttons.lesson
---

# 3.12 The footprint: every button and number

> **In plain words:** Each control of the footprint chart, what its choices change, and how every number is calculated.

Up: [[Academy Index]] · Previous: [[AC 3.11 Point of control and volume at price|Point of control and volume at price]] · Next: [[AC 3.13 Footprint patterns, and how to test each one|Footprint patterns, and how to test each one]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | A tool of this app |
| Time | about 13 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.12 · about the Chart tab |
| Demonstrations | 1 on the chart, 5 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.8 Reading a footprint chart|Reading a footprint chart]], [[AC 3.10 Imbalances and stacked imbalances|Imbalances and stacked imbalances]] and [[AC 3.11 Point of control and volume at price|Point of control and volume at price]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Delta**: Coins bought aggressively minus coins sold aggressively.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Imbalance**: One side is much bigger than the other. In a footprint: at least 3 times.
> - **Point of control (POC)**: The price row where the most was traded.

## What you will learn

1. Opening it
2. Control 1: Data
3. Controls for a past day
4. Control for live
5. Control 2: Row size
6. Where the trades come from
7. The timeframe
8. What each cell shows
9. The readout
10. Check yourself (4 questions)

## Step 1: Opening it

Set **Chart** to **Footprint**. It works for every coin, on candles from 1 minute to 4 hours. It is built from **every single trade**. Nothing is estimated from candles.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab (Chart: Footprint) and outlines the part described here.
>
> The guide has switched the first chart to footprint.

## Step 2: Control 1: Data

| | Past day (exact, fast) | Live (approximate) |
|---|---|---|
| Source | Binance's full daily file | Binance's live list, which joins fills |
| Exact? | Yes | Almost. A few trades can land in the neighbouring candle |
| Newest data | Yesterday, once published | Now |
| Looks like | Solid columns | Dashed outline, and the sign ≈ |
| Use it for | Study, testing, measuring | Watching today |

Never mix the two when you measure something. Strategy tests always use the exact files.

## Step 3: Controls for a past day

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab (Chart: Footprint) and outlines the part described here.
>
> Pick the day, in UTC. The file of a day appears one or two mornings later (UTC).

- **Day (UTC)**: a UTC day starts at midnight in London in winter.
- **From hour** (0 to 23): where the window starts.
- **Hours** (1 to 24): how long it is. More hours means more columns and smaller text.

## Step 4: Control for live

**Last** goes from 5 minutes to 24 hours. The newest 30 minutes load at once. Older hours arrive in the background, one hour at a time, and a message shows the progress. The first full 24 hours take roughly 25 to 40 minutes, and longer on busy days. Each hour is saved, so the next visit is fast. While "Live" is shown, every trade from Binance is added to the newest candle as it happens; the green "● Live trades" badge says the stream is running. If it says "Not streaming", the picture only refreshes every 30 seconds. Live candles stay approximate: the live feed merges fills the same way.

## Step 5: Control 2: Row size

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab (Chart: Footprint) and outlines the part described here.
>
> The price range of one row. Type a number and press Load.

This is the **most important setting**. It changes what you see without changing the trades.

| | Smaller rows | Larger rows |
|---|---|---|
| Detail | More | Less |
| Trades per row | Few, so numbers jump | Many, so numbers are calmer |
| Imbalances found | More, often by chance | Fewer |
| Busiest price (POC) | Jumps around | Steadier |

What **never** changes: volume, delta, open, high, low and close.

The standard is $10 for Bitcoin and $1 for Ether. A useful check: try half and double the size. If your pattern disappears, it depended on the setting.

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab (Chart: Footprint) and outlines the part described here.
>
> Changes take effect when you press Load. The first time, a past day downloads a file of about 15 to 30 MB for Bitcoin.

## Step 6: Where the trades come from

Binance publishes every trade for free, with the side that was in a hurry. That is why this works here without paying. Strategy tests use the same calculation, on **whole past days only**, at most 14 per test.

## Step 7: The timeframe

Footprints work from 1 minute to 4 hours. Short candles show single fights. Long candles show where most business was done. The daily timeframe is not available.

## Step 8: What each cell shows

How to read `12 × 40` is taught in [[AC 3.8 Reading a footprint chart|Reading a footprint chart]]. These are the exact rules for the looks:

| Look | Rule |
|---|---|
| Green | More bought than sold |
| Red | More sold than bought |
| Grey | The two sides differ by less than 5 % of the row's volume |
| Stronger colour | More volume, compared with the biggest row of **everything loaded** |
| Outlined | Point of control: the row with the most volume |
| Faded column | The candle is still forming |

The numbers appear once a column is wide enough. Zoom in if you see only colours.

## Step 9: The readout

> [!example] In the app: Chart tab
> The *Show me* button opens the Chart tab (Chart: Footprint) and outlines the part described here.
>
> Press Load if the chart is empty. Then hover over a candle: its numbers appear at the top left. Hover over a row to add its own numbers.

| Sign | Meaning | Calculation |
|---|---|---|
| V | Volume in coins | all trades |
| Δ | Delta | bought − sold |
| Cum Δ | Running delta | sum since midnight UTC |
| POC | Point of control | lower edge of the busiest row |

Below the footprints, the bars show delta and the line shows the running delta.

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

**4. What does a dashed outline tell you?**

- A. The data comes from the live list and is approximate
- B. The candle has no volume
- C. It is an unfinished candle

> [!success]- Answer
> **A. The data comes from the live list and is approximate** Unfinished candles are faded. A dashed outline marks approximate live data.

---

Up: [[Academy Index]] · Previous: [[AC 3.11 Point of control and volume at price|Point of control and volume at price]] · Next: [[AC 3.13 Footprint patterns, and how to test each one|Footprint patterns, and how to test each one]]
