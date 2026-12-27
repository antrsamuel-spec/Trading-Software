---
tags: [academy, lesson]
lesson: strike-map
path: optional
minutes: 13
source: frontend/src/academy/lessons/e1-1-strike-map.lesson
---

# E2.1 Gamma, strike by strike

> **In plain words:** Read the ladder of strikes: who is at stake where, the walls, zero gamma, and the row that sums up the state of the market.

Up: [[Academy Index]] · Previous: [[AC E1.8 One idea, from the first look to the last test|One idea, from the first look to the last test]] · Next: [[AC E2.2 Expiries and coins side by side|Expiries and coins side by side]]

| | |
|---|---|
| Path | Reading the options market · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 13 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E2.1 · about the Terminal tab |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 5.9 Options gamma levels (estimates)|Options gamma levels (estimates)]] and [[AC 2.12 Options in the terminal|Options in the terminal]]

> [!abstract]- Words used here
> - **GEX**: Gamma exposure: how many dollars hedgers would have to trade for a 1 % move (an estimate).
> - **Volatility**: How much the price moves, in either direction.
> - **Call, put**: The right to buy (call) or to sell (put) at a fixed price.
> - **Strike**: The fixed price in an option.
> - **Expiry**: The moment at which an option ends.
> - **Delta of an option**: How many dollars it gains when the coin rises by 1 dollar, and so how many coins hedge it.
> - **Call wall, put wall**: The strikes with the most call gamma and the most put gamma.
> - **Zero gamma**: The price at which hedging is thought to change from calming to driving.
> - **Vanna**: What firms trade when the expected volatility changes by one point.
> - **Charm**: What firms trade only because a day passes.

## What you will learn

1. From three lines to every strike
2. Walls
3. Zero gamma
4. The row at the top
5. Which options, which question
6. Check yourself (5 questions)

## Step 1: From three lines to every strike

The lesson [[AC 5.9 Options gamma levels (estimates)|Options gamma levels (estimates)]] explains why the firms that sell options have to trade the coin itself, and draws three levels on the chart. The page `GEX` shows what those levels are made of: one line for every strike.

> [!example] In the app: BTC GEX
> The *Show me* button opens the Terminal tab, runs `BTC GEX` and outlines the part described here.
>
> One line per strike, with the price in the middle. The solid bar is the sum, the pale bars behind it are the calls and the puts.

One line, read slowly (Bitcoin on the morning of 25 December 2026):

> Strike 52,000, gamma **+8.2M** $ per 1 % move. When the price rises by 1 %, firms sell coins worth about 8.2 million dollars because of the options at this strike. When it falls by 1 %, they buy as many.

- **Green, to the right**: firms trade **against** the move. That calms the price.
- **Red, to the left**: firms trade **along with** the move. That drives the price.

All strikes together are the **net gamma**.

> Net gamma is +120 million. The price falls by 2.5 %. On the way, firms buy coins for about 120 × 2.5 = **300 million** dollars.

> [!question] Practice: How much do firms trade on the way?
> In the app this gives a new task with new numbers each time.

Is that much? It depends on the time it takes. Three hundred million dollars spread over a day disappear in the normal trade of Bitcoin. Within five minutes they are felt.

## Step 2: Walls

The strikes with the most gamma carry a small tag: **C1** to **C3** for calls, **P1** to **P3** for puts. C1 is the call wall, P1 the put wall.

![[fig-strike-ladder.svg]]
*Figure: The two sides of every strike, and the two lines to look for.*

The idea: where much calming gamma sits, hedging slows the price down. It may stick there or turn. Three things speak against drawing a thick line:

1. Strikes are round numbers. People place ordinary orders there too.
2. A wall can have the wrong sign. If the firms do **not** own those calls, the same strike drives the price.
3. Walls move. New trades and passing time change them by the hour. The column **1 hour** shows by how much.

## Step 3: Zero gamma

Between the strikes runs a second line: **zero gamma**. If the price stood there, calming and driving gamma would cancel out. Above it, firms usually calm the price; below it, they usually drive it.

> The price is 49,700, zero gamma lies at 47,100. 47,100 ÷ 49,700 − 1 = **−5.2 %**. The state would change after a fall of about 5 %.

Zero gamma is a moving target: it depends on the price, the volatility and every large trade. A distance of less than one percent means that the state can change today.

Shortly before a large expiry there can be two such prices, one on each side. One strike then outweighs all others, but only very close to it. Between the two prices the state is a different one than outside. The tile shows the nearer price and names the other.

## Step 4: The row at the top

Six fields sum the page up. You meet the same row wherever options are the topic.

> [!example] In the app: BTC GEX
> The *Show me* button opens the Terminal tab, runs `BTC GEX` and outlines the part described here.
>
> The state in one row. Point at a field, and it explains itself.

| Field | The question it answers |
|---|---|
| Hedging firms | Do they calm the price or drive it? |
| Zero gamma | At which price would that change? |
| Walls | Where are the largest put and call strikes? |
| Option buyers, 30 min | What is being paid for right now? ([[AC E2.5 Who pays for what - option trades as they happen\|Who pays for what: option trades as they happen]]) |
| Hedging, 30 min | How much did firms have to buy or sell? |
| Next expiry | When does the next group of options disappear? |

## Step 5: Which options, which question

The first group of buttons chooses the options: only the **next** ones to end, those of 7, 30 or 90 days, or all. Near expiries count most close to the price, and their gamma is gone once they have ended.

The second group changes the question:

| Button | What a line then says |
|---|---|
| **Gamma** | What firms trade when the price moves by 1 % |
| **Size** | The same, without the guess about who owns what |
| **Delta** | Coins that firms hold (+) or have sold short (−) against these options |
| **Vanna** | What they trade when volatility rises by one point |
| **Charm** | What they trade per day because time passes |
| **Theta** | What the options bring or cost them per day |

Vanna and charm have a lesson of their own: [[AC E2.4 Vanna and charm - when time and volatility move the hedge|Vanna and charm: when time and volatility move the hedge]].

> [!tip] Tip
> Start with **Size**. It rests on the open options alone, which are published. Then switch to Gamma, which adds the assumption. Where Size is small, the sign hardly matters.

> [!info] Where the numbers come from, and what is assumed
> The app takes every open option of the coin on Deribit, with the volatility the exchange sees for it, and computes gamma with the Black–Scholes formula ([[AC Q4.6 The Greeks|The Greeks]]). Gamma × open coins × price² × 1 % gives dollars per 1 % move.
>
> Options on other exchanges and on funds are not in it. In 2025 and 2026, those on the largest US Bitcoin fund were about as large as all of Deribit's, and the firms behind them hedge as well. So the amounts cover only a part of the market.
>
> Calls count as plus and puts as minus: the firms are assumed to own the calls and to have sold the puts. The habit comes from stock indexes, where funds sell calls for income and buy puts as protection. With coins, many people *buy* calls, so the assumption stands on weaker legs here. Nobody publishes who holds what.
>
> The column **1 hour** compares with the options that were open an hour ago, if the app wrote them down (**Keep recording**). If it did not, only the change from price and time is shown, marked with a star.

## Check yourself

**1. A strike shows +6M $ per 1 % move. The price rises by 2 %. What do hedging firms do because of this strike?**

- A. They buy coins for about 12 million dollars
- B. They sell coins for about 12 million dollars
- C. Nothing, until the option ends

> [!success]- Answer
> **B. They sell coins for about 12 million dollars** Above zero they trade against the move: 6 × 2 = 12, and they sell into a rise.

**2. What is different about the button "Size"?**

- A. It leaves out the guess about who owns the options
- B. It shows the number of trades
- C. It only counts large investors

> [!success]- Answer
> **A. It leaves out the guess about who owns the options** Size rests on open options, which are public. The sign of gamma rests on an assumption.

**3. The price stands 0.6 % above zero gamma. What is the sensible reading?**

- A. The market is certain to fall
- B. Options do not matter today
- C. The state can change with an ordinary move

> [!success]- Answer
> **C. The state can change with an ordinary move** A usual day moves far more than 0.6 %, and the line itself moves too.

**4. Why is a turn at a call wall weak evidence that walls work?**

- A. Walls are always wrong
- B. Strikes are round numbers, where people place ordinary orders as well
- C. The price never reaches them

> [!success]- Answer
> **B. Strikes are round numbers, where people place ordinary orders as well** Compare with other round numbers without much gamma before you believe it.

**5. The column "1 hour" carries a star. What does it tell you?**

- A. The numbers are from another exchange
- B. Nobody wrote down what was open an hour ago, so only price and time are counted
- C. The market is closed

> [!success]- Answer
> **B. Nobody wrote down what was open an hour ago, so only price and time are counted** Press Keep recording, and the next hours are compared with the real record.

---

Up: [[Academy Index]] · Previous: [[AC E1.8 One idea, from the first look to the last test|One idea, from the first look to the last test]] · Next: [[AC E2.2 Expiries and coins side by side|Expiries and coins side by side]]
