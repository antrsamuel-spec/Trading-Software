---
tags: [academy, lesson]
lesson: option-flow
path: optional
minutes: 26
source: frontend/src/academy/lessons/e1-5-option-flow.lesson
---

# E2.5 Who pays for what: option trades as they happen

> **In plain words:** Read the dial, the premium lines and the largest trades, and know why "calls were bought" is not the same as "it will rise".

Up: [[Academy Index]] · Previous: [[AC E2.4 Vanna and charm - when time and volatility move the hedge|Vanna and charm: when time and volatility move the hedge]] · Next: [[AC E2.6 The state of the market, and what could change it|The state of the market, and what could change it]]

| | |
|---|---|
| Path | Reading the options market · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 26 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E2.5 · about the Terminal tab |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E2.1 Gamma, strike by strike|Gamma, strike by strike]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Call, put**: The right to buy (call) or to sell (put) at a fixed price.
> - **Strike**: The fixed price in an option.

## What you will learn

1. Here, something is observed
2. Four trades, two directions
3. Short windows jump
4. Premium against price
5. The largest trades
6. What is missing
7. A dial that knows when to say nothing
8. Keeping your own record
9. Questions to check yourself
10. In short
11. Check yourself (4 questions)

## Step 1: Here, something is observed

The pages before this one rest on a guess about who holds what. `FLOW` rests on trades. For every trade of an option, the exchange reports who started it: the buyer, who paid what sellers asked, or the seller, who took what buyers were bidding. It is the same idea as in [[AC 3.1 Bid, ask and the aggressor|Bid, ask and the aggressor]], only with options.

What is bought and sold here is money: the **premium**, which is the price paid for the option. A thousand cheap lottery tickets weigh less than one option close to the price.

## Step 2: Four trades, two directions

![[fig-premium-dial.svg]]
*Figure: Buying a call and selling a put both gain when the price rises.*

The dial adds up the premium of the four kinds. The share that gains from a rise is its value from 0 to 100.

> In 30 minutes: calls bought for 400,000 dollars, puts sold for 100,000, puts bought for 250,000, calls sold for 250,000. (400 + 100) ÷ 1,000 = 50 of 100. **No clear lean.**

> [!question] Practice: Which way does the money lean?
> In the app this gives a new task with new numbers each time.

> [!example] In the app: BTC FLOW
> The *Show me* button opens the Terminal tab, runs `BTC FLOW` and outlines the part described here.
>
> The past 30 minutes. Below 40 the money leans to a fall, above 60 to a rise. In between, nothing is clear.

## Step 3: Short windows jump

> [!example] In the app: BTC FLOW
> The *Show me* button opens the Terminal tab, runs `BTC FLOW` and outlines the part described here.
>
> The same for six periods, from five minutes to a whole day, with the four kinds of trades in dollars.

Read the table from the bottom up: first the day, then the hour, then the minutes.

- **How many trades** are behind the number? With six trades, one buyer moves the dial from 40 to 90.
- **Do the periods agree?** A lean that shows in 5 minutes only is mostly noise.
- **Which kind of trade** makes the lean? "Puts sold" also counts as leaning to a rise, but it is a bet on *not falling*, usually for income.

## Step 4: Premium against price

Under the table lie three charts with the same time axis:

1. **Premium bought minus sold**, for calls and for puts.
2. **Coins the other side had to buy**: an estimate that assumes the firms hedge every trade at once.
3. The **price** of the coin.

Ask which line moved first. Very often it is the price: it rises, and then calls are bought. A lean that comes *after* the move tells you what people think of the past.

> At 15:00 the price jumps by 1.5 %. From 15:05 on, the call line climbs. The buyers did not know something. They saw the same candle as you.

## Step 5: The largest trades

> [!example] In the app: BTC FLOW
> The *Show me* button opens the Terminal tab, runs `BTC FLOW` and outlines the part described here.
>
> Green trades gain when the price rises, red ones when it falls. Click one, and it opens in the calculator.

**Private** marks a trade that two parties agreed between themselves and then reported. These are large investors. Two warnings:

- Large trades are often **parts of a plan**. A call bought at 52,000 and one sold at 56,000 in the same second are one bet with a limit, not two opinions.
- A large investor who owns coins buys puts **as insurance**. The dial leans to a fall, and the buyer still hopes for a rise.

> [!warning] Careful
> Every trade has two sides. "Calls were bought" is also "calls were sold". The page can say who was in a hurry, not who is right.

## Step 6: What is missing

- Trades older than 24 hours cannot be loaded.
- Only Deribit is covered. In 2025 and 2026, options on the largest US Bitcoin fund were about as large, and many options on Ether trade on another exchange. What happens there is missing here.
- The number of trades is small at night and on weekends, and the dial jumps more.

## Step 7: A dial that knows when to say nothing

A share of 100 made of three trades looks exactly like a share of 100 made of three hundred. Before you read a dial, ask for the count. A small program can refuse to answer when there is too little:

> [!example] Exercise: The dial, with a floor
> Write `dial(trades, fewest)`. `trades` is a list of `(kind, side, premium)` with kind `"call"` or `"put"` and side `"buy"` or `"sell"` (who started it). Premium that gains from a rise is from calls bought and puts sold. Return its share of all premium in percent, or `None` if there are fewer than `fewest` trades.
>
> Start from:
> ```python
> def dial(trades, fewest=10):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def dial(trades, fewest=10):
>     if len(trades) < fewest or not trades:
>         return None
>     rise = sum(p for kind, side, p in trades if (kind == "call") == (side == "buy"))
>     return rise / sum(p for _, _, p in trades) * 100
> ```

## Step 8: Keeping your own record

Trades older than a day are gone, so no test over years is possible here. You can still test your reading:

1. Choose the rule before you look: "4-hour dial above 70 with at least 100 trades".
2. When it happens, write the time and the price (`NOTE` keeps both).
3. Write down the price 4 hours later.
4. Count also the times the dial stood below 30, and compare.

After 30 cases you know more than any screenshot can tell you. Before that, treat the dial as news about mood.

## Step 9: Questions to check yourself

1. A dial of 85 comes from 7 trades, one of them 90 % of the premium. What is it?
2. Calls were sold in large size. Why is that not the same as puts bought, although both count as "fall"?
3. Which two things would make a flow signal testable?

> [!info] Answers
> 1. One buyer or seller, not a market mood.
> 2. The call seller only gives up a rise above the strike, often against coins they hold; the put buyer pays for a fall.
> 3. A rule fixed beforehand, and a record that keeps the cases, the failures too.

## Step 10: In short

- The dial counts premium by who started the trade: that is observed.
- Few trades make it jump; large trades are often parts of a plan.
- Only your own record can test it, because past trades are not kept.

## Check yourself

**1. Puts are sold for a high premium. Which way does the dial move?**

- A. Down, because puts are bets on a fall
- B. Up, because whoever sells a put gains if the price does not fall
- C. It does not move

> [!success]- Answer
> **B. Up, because whoever sells a put gains if the price does not fall** Selling the right to sell is a bet against a fall.

**2. The 5-minute window shows 93, the 4-hour window 48. What fits best?**

- A. One or two trades made the short window; there is no lean over the day
- B. The price will rise within five minutes
- C. The 4-hour window is wrong

> [!success]- Answer
> **A. One or two trades made the short window; there is no lean over the day** Look at the number of trades behind each line.

**3. A fund owns 2,000 Bitcoin and buys puts for a million dollars. What does this trade say?**

- A. The fund expects a crash
- B. The fund sells its coins
- C. Perhaps only that it wants insurance

> [!success]- Answer
> **C. Perhaps only that it wants insurance** The dial cannot tell a bet from protection.

**4. The price jumps, and minutes later calls are bought. What was the cause of the jump?**

- A. The calls
- B. Not these calls: they came later
- C. The dial

> [!success]- Answer
> **B. Not these calls: they came later** Something that follows cannot have been the reason.

---

Up: [[Academy Index]] · Previous: [[AC E2.4 Vanna and charm - when time and volatility move the hedge|Vanna and charm: when time and volatility move the hedge]] · Next: [[AC E2.6 The state of the market, and what could change it|The state of the market, and what could change it]]
