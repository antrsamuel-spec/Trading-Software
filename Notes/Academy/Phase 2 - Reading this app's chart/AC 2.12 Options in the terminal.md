---
tags: [academy, lesson]
lesson: options-terminal
path: required
minutes: 15
source: frontend/src/academy/lessons/p2-12-options-terminal.lesson
---

# 2.12 Options in the terminal

> **In plain words:** Read an option chain, build a position in the calculator, understand the volatility surface, and compare expected with past movement.

Up: [[Academy Index]] · Previous: [[AC 2.11 The world economy on one screen|The world economy on one screen]] · Next: [[AC 2.13 Finding markets with a screener|Finding markets with a screener]]

| | |
|---|---|
| Path | Phase 2 · Reading this app's chart · required, in order |
| Kind | A tool of this app |
| Time | about 15 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 2.12 · about the Terminal tab |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 2.8 The terminal's functions|The terminal's functions]]

## What you will learn

1. What an option is
2. The chain: OMON
3. The calculator: OVME
4. Four numbers: the Greeks
5. The surface: OVDV
6. Was it worth it? GV
7. Check yourself (5 questions)

## Step 1: What an option is

A **call** is the right to buy a coin at a fixed price, the **strike**, on a fixed day, the **expiry**. A **put** is the right to sell. Whoever buys the right pays a price for it once. Whoever sells it gets that price, and has to deliver if it goes wrong.

> Bitcoin costs 43,000. You buy a call with strike 45,000 for 1,500. At expiry Bitcoin is at 48,000: the right is worth 48,000 − 45,000 = 3,000, so you made 3,000 − 1,500 = **1,500**. At 44,000 it is worth nothing, and you lost the **1,500** you paid, never more.

This is the large difference between the two sides: the buyer can lose only the price paid. The seller of a call can lose without any limit.

| You type | What you get |
|---|---|
| `BTC OMON` | All expiries, and the most traded options |
| `BTC OMON 29JAN27` | Calls and puts of one expiry |
| `BTC OVME STRADDLE` | The calculator with a ready-made structure |
| `BTC OVDV` | Volatility at every strike and expiry |
| `BTC GV` | Past movement against expected movement |

Options are listed for BTC, ETH, SOL, XRP, HYPE, AVAX and TRX. The expiry in an example may have passed when you read this; pick one from the list then. The app shows and calculates only, it cannot send orders.

## Step 2: The chain: OMON

> [!example] In the app: Terminal tab
> The *Show me* button opens the Terminal tab and outlines the part described here.
>
> Type BTC OMON and press Enter. Each line is an expiry. Click one to see its options.

Calls stand on the left, puts on the right, the strikes in the middle. The purple line marks where the price is now.

- **Bid** and **ask**: what others pay and want at this moment. The gap between them is your first cost. Far from the price it is often large.
- **Mark**: the fair price in the exchange's view. Click it to open the calculator.
- **Delta**: how many dollars the option gains when the coin rises by 1 dollar. 0.25 means 25 cents. Puts have a delta below zero.
- **Volatility**: how much movement the price of the option pays for. More in the step about the surface.
- **Open**: coins behind all options that still exist. **Traded**: in the last 24 hours.

The list of expiries also shows the **expected move**. With 80 % volatility and 30 days: 80 % × √(30 / 365) = about **23 %**. If options are right, roughly two in three outcomes lie inside this range, and one in three outside.

> [!warning] Careful
> **Puts per call** does not tell you whether people expect a fall. Every option has a buyer and a seller, and a put can be bought as protection or sold for income. The number does not say which.

## Step 3: The calculator: OVME

Pick a **structure** at the top, or type legs yourself. A leg is one option; `+` buys, `-` sells:

`BTC OVME 29JAN27 +45000C -50000C`

This buys the call at 45,000 and sells the one at 50,000. `-2x50000C` would sell two. Change amount, strike, expiry or volatility in the table; Back undoes it.

| Structure | Gains when | Largest loss |
|---|---|---|
| Call, put | The price moves far in one direction | The price paid |
| Call spread, put spread | It moves in one direction, up to a limit | The price paid, which is lower |
| Straddle, strangle | It moves far, no matter where | The price paid |
| Iron condor | It stays in a range | More than the price received |
| Covered call | It rises a little or stays | Almost the whole coin |
| Collar | It rises up to a limit | Limited by the put |

The chart shows two lines. **At expiry** has corners at the strikes. **Today** is the smooth one: an option with time left is worth more than its right alone, because much can still happen.

> A straddle costs 5,000 and has its strike at 43,000. The break-evens are 43,000 − 5,000 = **38,000** and 43,000 + 5,000 = **48,000**. Between them you lose, even if you were right that "something happens".

**At bid and ask** calculates with the prices you would really get at once. Try it on a strike far away: the result often turns worse at a glance.

## Step 4: Four numbers: the Greeks

| Name | Question it answers |
|---|---|
| **Delta** | How many coins does this behave like right now? |
| **Gamma** | How fast does delta change when the price moves? |
| **Vega** | What does one more point of volatility bring? |
| **Theta** | What does one day of waiting cost or bring? |

Buyers have gamma and vega on their side and theta against them. Sellers have it the other way round. No structure has everything on its side.

Use **What if** to see this. Take a call and move only **Days pass**: the value melts. Then move **Volatility** down by 20 points, as it often happens after a big event. The coin can rise, and the call still loses.

> [!info] Where "Chance of a gain" comes from
> The prices of all strikes together contain a chance for every price at expiry. Two calls with strikes close together show it: the difference between their prices is what people pay for one dollar if the coin ends above. The app adds this up over the range where the position gains.
>
> It is not a forecast. Option buyers pay extra for safety, as with any insurance, so prices make bad outcomes look more likely than they turn out on average. And a 70 % chance of a small gain can still lose money over time if the other 30 % are large losses.
>
> The quant track builds all of this from the start: [[AC Q4.3 Options, payoffs and no-arbitrage|Options, payoffs and no-arbitrage]], [[AC Q4.6 The Greeks|The Greeks]] and [[AC Q4.8 Implied volatility and the smile|Implied volatility and the smile]].

## Step 5: The surface: OVDV

If all options expected the same movement, every strike would show the same volatility. They do not. **OVDV** draws volatility over strike and expiry, as a surface you can turn with the mouse or the arrow keys.

Strikes are named by delta, so that expiries can be compared. A **25Δ put** lies some way below the price, a **10Δ put** far below.

- **By strike**: usually a smile, lowest near the price. Protection far away costs extra.
- **Call − put**: below zero, protection against a fall is more expensive than the chance of a rise. Above zero, people pay up for rises.
- **By expiry**: normally long expiries sit in a calm middle. When the near ones stand far above them, the market expects trouble **now**.

## Step 6: Was it worth it? GV

`GV` puts two lines in one chart: how much the coin really moved in the past 30 days, and how much options expected for the next 30.

Look at the sentence below the table. On most days options expect more than comes. That is the fee for insurance, and it is why selling options looks easy for long stretches. In a crash the line of real movement shoots above the other, and the sellers give back months at once. Compare **1 year** with **3 years**: a single bad month can turn the average around.

**Calmer days** says how unusual the present is: 90 % means that nine of ten days in the period were calmer. `BTC GV LENGTH` shows the same for 10 to 180 days side by side. `GV` works for every coin; the expected part needs one with options.

The same expectation, divided into single days, can be drawn on the chart: [[AC E1.7 The expected range on your chart|The expected range on your chart]]. What the firms on the other side of all these options have to do is the subject of [[AC E1.1 Gamma, strike by strike|Gamma, strike by strike]] and the lessons after it.

## Check yourself

**1. You buy a put with strike 40,000 for 1,200. At expiry the coin is at 37,000. What is the result?**

- A. 3,000 gain
- B. 1,800 gain
- C. 1,200 loss

> [!success]- Answer
> **B. 1,800 gain** The right to sell at 40,000 is worth 3,000. Minus the 1,200 paid: 1,800.

**2. A coin rises 2 %, and your call still loses value. What fits best?**

- A. The exchange made a mistake
- B. Volatility fell, or time passed, by more than the rise brought
- C. Calls only react to falls

> [!success]- Answer
> **B. Volatility fell, or time passed, by more than the rise brought** Delta gained, but vega and theta took more.

**3. A straddle costs 5,000 at strike 43,000. At which price do you break even?**

- A. 43,000
- B. 38,000 and 48,000
- C. Only 48,000

> [!success]- Answer
> **B. 38,000 and 48,000** It must move by what you paid, in either direction.

**4. The 25Δ put shows 85 %, the 25Δ call 75 %. What does that say?**

- A. Protection against a fall costs more than the chance of a rise
- B. The price will fall by 10 %
- C. Puts are the better purchase

> [!success]- Answer
> **A. Protection against a fall costs more than the chance of a rise** It is a price, not a forecast. Call − put is −10 points.

**5. Who can lose without any limit?**

- A. The buyer of a call
- B. The buyer of a straddle
- C. The seller of a call without owning the coin

> [!success]- Answer
> **C. The seller of a call without owning the coin** The price can rise as far as it likes, and the seller has to deliver.

---

Up: [[Academy Index]] · Previous: [[AC 2.11 The world economy on one screen|The world economy on one screen]] · Next: [[AC 2.13 Finding markets with a screener|Finding markets with a screener]]
