---
tags: [academy, lesson]
lesson: hvn
path: required
minutes: 18
source: frontend/src/academy/lessons/p3-12-hvn.lesson
---

# 3.12 HVN and the volume profile

> **In plain words:** The Volume profile and HVN indicators: how much was traded at every price, which prices were busy or empty, and how to judge a level by its numbers.

Up: [[Academy Index]] · Previous: [[AC 3.11 Point of control and volume at price|Point of control and volume at price]] · Next: [[AC 3.13 The footprint - every button and number|The footprint: every button and number]]

| | |
|---|---|
| Path | Phase 3 · Order flow · required, in order |
| Kind | General trading knowledge |
| Time | about 18 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 3.12 · about the Chart window and Builder window tabs |
| Demonstrations | 1 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 3.11 Point of control and volume at price|Point of control and volume at price]]

> [!abstract]- Words used here
> - **ATR**: The average size of recent candles, gaps included.
> - **Edge**: A reason why your trades should earn money on average, after costs.
> - **Footprint**: A candle that shows what was bought and sold at each price.
> - **Point of control (POC)**: The price row where the most was traded.
> - **Spread**: The gap between the highest bid and the lowest ask.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. One question: at which price?
2. Two indicators, one count
3. The Volume profile
4. Turn on HVN
5. Which levels matter?
6. What traders expect there
7. How it is calculated
8. Test it instead of believing it
9. Check yourself (6 questions)

## Step 1: One question: at which price?

The bars at the bottom of a chart show **when** much was traded. A **volume profile** turns that around. It shows **at which price** much was traded, over many candles together.

![[fig-volume-profile.svg]]
*Figure: Left: the profile. Each bar is one price row, and its length is the volume traded there. Right: the candles it was counted from.*

A profile has hills and valleys:

- **High volume node (HVN)**: a hill. The market did much business here, because buyers and sellers both found the price acceptable.
- **Low volume node (LVN)**: a valley. The price passed through quickly and few trades happened.

> [!info] Is this a market profile?
> Nearly. They look alike, but count different things:
>
> | | Counts | A long bar means |
> |---|---|---|
> | **Market profile** (also "TPO") | Time: how many half-hours touched the price | The price **stayed** here long |
> | **Volume profile** | Coins or contracts traded | Much was **traded** here |
>
> Both often agree, because more is traded where the price stays longer. They differ at a price that was touched briefly with enormous volume. This app shows the volume profile: it says how much business was done, and that is the question here.

## Step 2: Two indicators, one count

| Indicator | What it answers |
|---|---|
| **Volume profile** | Where was trading, over the range I choose? Point of control and value area |
| **HVN** | Which price areas were unusually busy? The nodes, shaded across the chart |

Both count in the same way. Use **Volume profile** to look at a range, and **HVN** to pick out levels.

## Step 3: The Volume profile

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab and outlines the part described here.
>
> Open **Indicators** and add **Volume profile**.

First choose the **Range**. It decides which candles are counted, so it decides everything else.

| Range | Counts | Good for |
|---|---|---|
| **On screen** | The candles you can see; scroll or zoom and it counts again | Asking about exactly the move in front of you |
| **Last candles** | The newest candles, as many as **Last candles** says | A range that stays the same while you look around |
| **Today (UTC)** | Candles since midnight UTC | Where today's business was done |
| **This week (UTC)** | Candles since Monday, midnight UTC | The wider picture |

Then **Prices covered** says how far up and down the bars reach:

| Prices covered | The profile shows |
|---|---|
| **Its candles' prices** (at first) | Only the prices the counted candles traded at |
| **All prices on screen** | Every price you can see. Zoom the price axis out and it reaches further. It counts every loaded candle that traded there, whatever the Range says |
| **Above and below the price** | As far as **Above the price %** and **Below the price %** say, counting every loaded candle that traded there |

**HVN** has the same setting for its bars at the side. Only candles that are loaded can be counted: scroll back, or use a longer timeframe, to reach more.

If the chart has not loaded candles back to the start of the day or week, the line at the top says **loaded candles only**. A longer timeframe reaches further back.

| Setting | What it does |
|---|---|
| Price rows | How finely the price range is cut |
| Value area % | How much of all volume the value area holds (70 at first) |
| Side | Right (at first) or left. On the right, the chart keeps free space so the bars do not cover the newest candles |
| Width % | Length of the longest bar, as a part of the chart's width |
| Numbers | The volume written on each row. With numbers on, rows join until a number fits |
| Lines | Nothing, the point of control, or also the two ends of the value area, drawn across the chart |
| Strength % | How solid the bars are |

The line at the top gives the point of control, the value area, the number of candles counted, and where the volume came from: **from trades** or **estimated from candles**. Point at a price to add that row's volume and share.

> [!warning] Careful
> Changing the range moves the point of control. That is correct: it is the busiest price **of what was counted**. Say the range whenever you quote a level, and do not switch ranges until one gives the level you hoped for.

## Step 4: Turn on HVN

> [!example] In the app: Chart window tab
> The *Show me* button opens the Chart window tab and outlines the part described here.
>
> Open **Indicators** and add **HVN**.

With both on, the bars on a side are drawn once, from the Volume profile, and HVN adds its shaded nodes.

| On the chart | Meaning |
|---|---|
| Bars at the side (right at first) | One per price row; the longer, the more was traded |
| Number in the bar | How many coins traded in that row (`12k` = 12,000) |
| Bright purple, **POC** | Point of control: the busiest row |
| Purple | The row lies in a high volume node |
| Grey | Ordinary row |
| Brighter numbers, between **VAH** and **VAL** | The value area: the busiest rows around the POC, with 70 % of all volume |
| Shaded band across the chart | A high volume node, with its volume and its share of everything counted |

Point at a price and the line at the top adds that row's exact volume and share. Zoom the price axis in and the rows split into finer ones; zoom out and they join. Joined rows hold exactly the volume of the rows inside them.

| Setting | What it does |
|---|---|
| Candles | How many of the newest candles are counted (300 at first) |
| Most | How many nodes are shaded at most, strongest first |
| Profile % | Length of the longest bar, as a part of the chart's width; 0 hides the bars |
| Side | Which side the bars stand on: right (at first) or left |
| Numbers | The volume written on each row, or not |
| Strength % | How solid the bars are |

> [!example] On the chart: The busiest prices
> **In the app:** this step's *Show on the chart* button opens **BTC** on **5-minute candles** and marks the four strongest high volume nodes of the last 300 candles as zones, with their volume and share, and the emptiest price between two of them. A card beside the chart reads out the actual numbers.
>
> The strongest nodes of the candles on screen, with their numbers, and the emptiest gap between them.
>
> **Without the Academy:** Chart tab → Chart: Candles → Symbol BTC → timeframe 5m.

## Step 5: Which levels matter?

Judge a level by its numbers, not by the fact that a line is there. Ask four questions:

1. **How much bigger than its neighbours?** A row with 29k between rows with 13k and 15k stands out. A row with 13k between 12k and 14k does not. It is an ordinary price that happens to have a line.
2. **What share of everything?** A node with 24 % of the counted volume describes the market. One with 6 % is a detail.
3. **How many candles made it?** Volume from one wild candle is one event. Volume from fifty candles means the market came back to this price again and again.
4. **Is there an empty area beside it?** A node next to a valley has a clear edge: business on one side, almost none on the other. A node in a flat profile has no edge.

| Looks important | Probably not |
|---|---|
| Twice its neighbours or more | A little higher than its neighbours |
| A large share, over many candles | One candle with extreme volume |
| A valley beside it | Everything around it is about as busy |
| Still there with 200 and with 500 candles | Gone when you change **Candles** |

The last line is the best quick check. If a level appears only with one setting, the setting made it.

> [!question] Practice: How important is this node?
> In the app this gives a new task with new numbers each time.

## Step 6: What traders expect there

| Place | Common idea | The other explanation |
|---|---|---|
| HVN | The price slows down, goes sideways, or is drawn back | It was busy because the price **was** there, and says nothing about tomorrow |
| LVN | The price crosses it quickly again | Nobody traded there, so there is little to know |
| Edge of the value area | Rejected: back inside. Accepted: on to the next node | Both happen, so either result seems to fit |

There is some logic to the first column: many open positions were made at an HVN, and their owners may act when the price returns. It is not a law.

> [!warning] Careful
> Notice the trap in the last line. If "bounces" and "breaks" both count as the level working, the level can never be wrong. Write down **before** the price arrives which of the two you expect.

## Step 7: How it is calculated

1. The price range of the counted candles is divided into about 120 rows, and each row's volume is added up.
2. A row that is a peak, with at least 1.25 times the average row's volume, starts a node.
3. The node reaches up and down while the rows hold at least 75 % of the peak.
4. The value area starts at the point of control and adds the busier neighbour, again and again, until 70 % of the volume is inside.

If the volume was spread evenly, there is no node, and nothing is shaded.

> [!warning] Careful
> On a candle chart the profile is an **estimate**. A candle says how much was traded, but not at which price, so its volume is spread evenly between its low and high. On a footprint chart, candles with rows use their real trades.
>
> The nodes also **move**. They describe the newest candles as a whole. A node over old candles was not known when those candles happened, so "look, it bounced exactly there" proves nothing on the same chart.

## Step 8: Test it instead of believing it

The **Builder** has the same indicator, under Volume: **HVN** with the strongest node, the nearest one **above** or **below** the close, and **inside** (1 when the close is in a node). It works the nodes out again at every bar, from the bars up to then. So a strategy never sees a later node.

A first test of "the price is drawn back to a node":

1. **Rule:** close crosses below the nearest node above it. Buy.
2. **Exit:** close reaches that node, or a stop of 1.5 ATR.
3. **Compare** with the same exits and a random entry. If both do about the same, the node added nothing.

How to build it: [[AC 6.3 Building a strategy without code|Building a strategy without code]]. How to judge the result: [[AC 6.8 Reading backtest results|Reading backtest results]].

## Check yourself

**1. Three neighbouring rows hold 13k, 29k and 15k. Three others hold 12k, 13k and 14k. Which middle row is worth attention?**

- A. The first: it is about twice its neighbours
- B. The second: it is in the middle of a busy area
- C. Both, because both are local maxima or nearly

> [!success]- Answer
> **A. The first: it is about twice its neighbours** 29k stands out from its neighbours. 13k is what every row there holds.

**2. What does a market profile count that a volume profile does not?**

- A. Coins traded
- B. Time spent at a price
- C. Orders waiting at a price

> [!success]- Answer
> **B. Time spent at a price** A market profile counts time periods that touched the price. A volume profile counts what was traded.

**3. A node disappears when you change Candles from 300 to 250. What does that tell you?**

- A. The market has changed
- B. You should keep 300
- C. The level depends on your setting, so do not lean on it

> [!success]- Answer
> **C. The level depends on your setting, so do not lean on it** A level that is really there survives small changes of the settings.

**4. With Range on "On screen", you scroll back a day and the point of control jumps. Why?**

- A. Other candles are counted now, so another price is the busiest
- B. The exchange changed its history
- C. The profile is delayed

> [!success]- Answer
> **A. Other candles are counted now, so another price is the busiest** The point of control belongs to the range counted. Another range is another question.

**5. Why is the profile of a candle chart an estimate?**

- A. A candle does not say at which price inside it the volume traded
- B. The exchange hides part of the volume
- C. The rows are too large

> [!success]- Answer
> **A. A candle does not say at which price inside it the volume traded** The volume is spread evenly between low and high. A footprint has the real trades.

**6. You see that the price turned exactly at a node from last night. Why is that weak evidence?**

- A. Nodes only work on Bitcoin
- B. The node was calculated with candles from after the turn as well
- C. The node should have been a line

> [!success]- Answer
> **B. The node was calculated with candles from after the turn as well** The turn itself added volume there and helped to make the node. Only a node known before counts.

---

Up: [[Academy Index]] · Previous: [[AC 3.11 Point of control and volume at price|Point of control and volume at price]] · Next: [[AC 3.13 The footprint - every button and number|The footprint: every button and number]]
