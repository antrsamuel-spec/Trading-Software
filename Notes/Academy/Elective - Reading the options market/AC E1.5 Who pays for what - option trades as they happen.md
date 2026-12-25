---
tags: [academy, lesson]
lesson: option-flow
path: optional
minutes: 12
source: frontend/src/academy/lessons/e1-5-option-flow.lesson
---

# E1.5 Who pays for what: option trades as they happen

> **In plain words:** Read the dial, the premium lines and the largest trades, and know why "calls were bought" is not the same as "it will rise".

Up: [[Academy Index]] · Previous: [[AC E1.4 Vanna and charm - when time and volatility move the hedge|Vanna and charm: when time and volatility move the hedge]] · Next: [[AC E1.6 The state of the market, and what could change it|The state of the market, and what could change it]]

| | |
|---|---|
| Path | Reading the options market · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 12 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.5 · about the Terminal tab |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E1.1 Gamma, strike by strike|Gamma, strike by strike]]

> [!abstract]- Words used here
> - **Aggressive**: Trading right now at a price that is already waiting.
> - **Call, put**: The right to buy (call) or to sell (put) at a fixed price.

## What you will learn

1. Here, something is observed
2. Four trades, two directions
3. Short windows jump
4. Premium against price
5. The largest trades
6. What is missing
7. Check yourself (4 questions)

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

Up: [[Academy Index]] · Previous: [[AC E1.4 Vanna and charm - when time and volatility move the hedge|Vanna and charm: when time and volatility move the hedge]] · Next: [[AC E1.6 The state of the market, and what could change it|The state of the market, and what could change it]]
