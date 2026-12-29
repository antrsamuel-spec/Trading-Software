---
tags: [academy, lesson]
lesson: edge-lead
path: optional
minutes: 40
source: frontend/src/academy/lessons/e4-5-lead.lesson
---

# E1.5 Who moves first?

> **In plain words:** "Bitcoin jumps, the small coins follow." True, but within the same minute. How to measure who leads, why quiet markets seem to lag, what is left after costs, and what the page is really good for.

Up: [[Academy Index]] · Previous: [[AC E1.4 Hours, weekdays, months|Hours, weekdays, months]] · Next: [[AC E1.6 It looks just like last March|It looks just like last March]]

| | |
|---|---|
| Path | Looking for an edge · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 40 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.5 · about the Terminal and Research window tabs |
| Demonstrations | 0 on the chart, 2 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E1.2 How much of it is luck|How much of it is luck?]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Perpetual**: A futures contract that never ends.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. A dream of an edge
2. Three reasons why one comes first
3. How it is measured
4. What we found
5. But the small ones?
6. Leads that take longer
7. What the page is good for
8. Do it yourself
9. What research says
10. Work it by hand
11. In short
12. Check yourself (5 questions)

## Step 1: A dream of an edge

Bitcoin jumps by 1 %. You look at a small coin, and it has not moved yet. You buy it, it follows, you sell. If that worked, it would be the best edge there is: no forecast, only quick eyes.

There are good reasons to believe in it. Prices of related markets are held together by people who earn money doing so, and they need *some* time. The question is how much. Is it a minute? A second? Or less than the time a page needs to load?

You can measure it. The page `LEAD` compares any market with a dozen others, minute by minute.

> [!example] In the app: LEAD
> The *Show me* button opens the Terminal tab, runs `LEAD` and outlines the part described here.
>
> **Who moved one minute earlier?** Every row is one market against yours. **Together** is how alike they move in the same minute, the next two columns how much one of them says about the *next* minute of the other.

## Step 2: Three reasons why one comes first

**1. The news arrives in one place.** Most of the trading in Bitcoin happens in one contract. Whoever knows something acts there first, because there they can trade a lot without moving the price much.

**2. Quotes are copied.** A trader who offers a small coin does not know what it is worth. The computer looks at Bitcoin. If Bitcoin moves, all offers in the small coin are pulled and set anew, usually within thousandths of a second and **without a single trade**. So when you see the old price of the small coin, that is the last trade, not an offer you could still get.

**3. Old prices look like a lag.** This one is no lead at all, and it fools most people. Take a coin that trades once every three minutes. Bitcoin rises at 12:01. The coin's next trade is at 12:03, at the right new price. In the candles it looks as if the coin had followed two minutes later. In truth nobody could have bought it at the old price, there was simply no trade.

![[fig-lead-quiet.svg]]
*Figure: A quiet market next to a busy one. The true value moves at the same time, but the last trade is old. In the candles the quiet one seems to follow.*

## Step 3: How it is measured

Take the change of A in each minute and the change of B in the **next** minute, and calculate the correlation over a few thousand minutes:

$$ \text{lead}_k = \text{corr}\big(r_A(t),\ r_B(t+k)\big) $$

$k = 0$ is the same minute. If A leads, $\text{lead}_{1}$ is clearly above zero and larger than $\text{lead}_{-1}$, which is B leading A.

How large is "clearly"? Two series that have nothing to do with each other still show a small number. Its usual size is about one divided by the square root of the number of candles:

$$ \text{error} \approx \frac{1}{\sqrt{n}} = \frac{1}{\sqrt{4{,}320}} = 0.015 $$

That is only the calm case. Wild days make it larger, so the page cuts the time into 20 pieces, measures each, and takes the error from how much they disagree. It calls a lead clear when the difference between the two directions is more than **three** errors, because a table of twelve markets has twelve chances to be lucky.

> [!question] Practice: How many errors is that?
> In the app this gives a new task with new numbers each time.

## Step 4: What we found

Bitcoin against 16 busy markets, 4,320 candles each, up to 25 December 2026:

| Bitcoin against | Together (1 min) | Bitcoin first | The other first | Clear? |
|---|---|---|---|---|
| Ether | 0.88 | −0.014 | −0.018 | no |
| Solana | 0.82 | −0.009 | +0.003 | no |
| Dogecoin | 0.80 | −0.003 | +0.017 | no |
| WIF | 0.52 | +0.027 | +0.013 | no |
| Strategy (MSTR) | 0.79 | +0.051 | +0.023 | no |
| Coinbase (COIN) | 0.73 | +0.037 | +0.026 | no |
| Gold | 0.13 | +0.012 | −0.023 | no |

The same with 5 minutes and with hours: **not one clear lead in 48 comparisons**. They move together, strongly, but one minute is far too long to see who was first.

Now the test that matters to a trader. Take only the largest 5 % of Bitcoin's moves and ask what the other one did, first in the same candle, then in the next:

| After a jump of Bitcoin by at least | Market | In the same candle | In the next candle |
|---|---|---|---|
| 0.18 % in a minute | Ether | +0.235 % | −0.003 % (± 0.020) |
| | Dogecoin | +0.228 % | −0.001 % (± 0.021) |
| | MSTR | +0.310 % | +0.021 % (± 0.029) |
| 1.00 % in an hour | Ether | +1.42 % | +0.05 % (± 0.13) |
| | COIN | +1.47 % | +0.16 % (± 0.14) |
| | MSTR | +2.05 % | +0.14 % (± 0.19) |

(In brackets: two standard errors. Luck alone usually stays within them.) Everything happens in the same candle. When you see the jump, the answer has already been given. Buying and selling costs about 0.12 %, so for the minute there is nothing at all, and for the hour nothing that this data could prove.

> [!example] In the app: BTC LEAD ETH
> The *Show me* button opens the Terminal tab, runs `BTC LEAD ETH` and outlines the part described here.
>
> **The table that decides.** *The other, same candle* is what you missed. *The other, next candle* is what you could have had. The last column takes the costs away.

## Step 5: But the small ones?

"You only looked at large coins." Right. So we took all 514 coins with a perpetual contract, sorted them by how much is traded, and looked at groups of twelve. Minutes, three days:

| Place | Traded per day | Bitcoin first (link) | Clear lead | Minutes without a trade | After a jump: same minute | Next minute |
|---|---|---|---|---|---|---|
| 1 to 12 | over 188 million $ | −0.002 | 0 of 12 | 0.0 % | +0.198 % | +0.005 % |
| 126 to 137 | about 6 million $ | 0.013 | 0 of 12 | 0.2 % | +0.125 % | +0.004 % |
| 252 to 263 | about 2 million $ | 0.029 | 0 of 12 | 1.3 % | +0.137 % | +0.006 % |
| 377 to 388 | about 1 million $ | **0.050** | **2 of 12** | 2.2 % | +0.146 % | +0.007 % |

The quieter the coin, the more it *seems* to lag. The number grows steadily, exactly as the third reason says: more minutes without a trade, more old prices. Two coins even pass the test, HIVE with 0.116 (6 errors) and TST with 0.087. Two days later we also looked at the twelve quietest of all, with 5 % of the minutes without a trade: there **10 of 12** passed, and still only 0.024 % was left in the next minute.

And what is left for you there? Between **0.004 and 0.016 %** in the next minute. Costs are ten times that, and in a coin with one million dollars a day they are higher than usual: the gap between buying and selling price alone is often larger than 0.05 %.

> [!warning] Careful
> A lead in a quiet market is most often a lead of the **chart**, not of the market. In a backtest it looks like free money, because the test buys at a price nobody offered any more. Look at the order book (`DES` or the heatmap) before you believe it.

## Step 6: Leads that take longer

So is the idea dead? For everybody who trades by hand, within minutes and between large markets: yes. There are slower ones, where not computers but people have to understand something first:

- **Along the supply chain.** When a large customer has bad news, the shares of its suppliers have often reacted only in the month after (Cohen and Frazzini, 2008).
- **From large to small shares**, measured in weeks (Lo and MacKinlay, 1990). Part of it is old prices again.
- **Around the clock.** Strategy or Coinbase trade as contracts on a Sunday, the shares do not. When New York opens on Monday, the *share* catches up. The contract did it on Sunday already (lesson *Nights, weekends and the opening*).

What they have in common: few people look, and there is something to understand. Both are rare for a coin in the top twenty.

## Step 7: What the page is good for

**1. Count your bets.** Ether 0.88, BNB 0.88, Solana 0.82 with Bitcoin, minute by minute. If you buy all four, you have bought Bitcoin four times, with different leverage (lesson *One bet or ten?*).

**2. Watch the right order book.** You trade Dogecoin? The next minute of Dogecoin is decided in Bitcoin. A wall in Dogecoin's book disappears the moment Bitcoin moves.

**3. Put the stop where it belongs.** A stop in a small coin just below a level is of little use when Bitcoin stands just above one of its own. Look at both charts.

**4. Find what does *not* move along.** Gold: 0.13 in a minute, 0.30 in an hour. In the table these are the interesting rows if you want a second bet that really is a second one.

**5. Doubt a lead before you trade it.** If you find a clear one with more left than the costs, look again on other days: for minutes the page sees only the last three. Then switch to 5 minutes and to hours. A real lead does not live in one setting and one week only. And then open the order book.

## Step 8: Do it yourself

> [!example] Exercise: Measure a lead, and fake one
> Write two functions. `lead(a, b, k)`: the correlation of the change of `a` with the change of `b` **`k` candles later** (`k` may also be zero or negative). `last_trade(price, every)`: the prices one sees when the market trades only at candles 0, `every`, 2·`every` and so on; in between the last traded price stays.
>
> Start from:
> ```python
> import numpy as np
>
> def lead(a, b, k):
>     raise NotImplementedError("Replace this line with your code")
>
> def last_trade(price, every):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def lead(a, b, k):
>     a, b = np.asarray(a, dtype=float), np.asarray(b, dtype=float)
>     if k < 0:
>         return lead(b, a, -k)
>     n = len(a)
>     return float(np.corrcoef(a[:n - k], b[k:])[0, 1])
>
> def last_trade(price, every):
>     price = np.asarray(price, dtype=float)
>     return price[np.arange(len(price)) // every * every]
> ```

Look at the last two lines. Both series have **the same value at the same moment**. One is only traded less often, and out comes a "lead" of more than 0.25.

## Step 9: What research says

- **Hasbrouck** (*Journal of Finance*, 1995) asked where the price of the thirty Dow shares is made when they trade in several places. Answer: at the New York exchange, with a median share of 92.7 %. The others copied.
- **Lo and MacKinlay** (*Review of Financial Studies*, 1990): the weekly returns of large shares almost always come before those of small ones, not the other way round.
- **Cohen and Frazzini** (*Journal of Finance*, 2008): news about important customers reaches the shares of their suppliers late, because few people follow the link. Buying suppliers whose customers had done best, and selling those whose customers had done worst, earned about 1.5 % a month in their data, before costs.

## Step 10: Work it by hand

1. You measure a link of 0.045 between a jump of A and the next minute of B, over 2,500 minutes. How many errors is that? Is it clear?
2. After jumps of A, B moves by +0.21 % in the same minute and +0.03 % in the next. Fees are 0.04 % per order and slippage 0.01 %. What is left if you react within the minute after the jump?
3. A coin trades on average every 90 seconds. Bitcoin jumps at 12:00:10. Its last trade was at 11:59:30, the next is at 12:01:00. In which minute does the coin's candle show the move? What does the page think?
4. You compare Bitcoin with 40 coins and one shows a lead of 2.4 errors. What do you say?

> [!info] Solutions
> 1. Error 1/√2,500 = 0.020. So 0.045 / 0.020 = **2.3** errors. Not clear; three are asked for.
> 2. Two orders cost 2 × (0.04 + 0.01) = 0.10 %. 0.03 − 0.10 = **−0.07 %**.
> 3. In the candle of **12:01**, one minute after Bitcoin. The page sees "Bitcoin first". Nobody could buy at the old price, the offers had long moved.
> 4. **Luck.** With 40 comparisons about two pass two errors by accident. Look at it again with other days.

## Step 11: In short

- Related markets move together within the same minute. In 48 comparisons with busy markets there was no clear lead of Bitcoin.
- The quieter a market, the more it seems to follow. Most of that is old prices.
- What was left in the next minute was a tenth of the costs, or less.
- Use the page to count your bets, to watch the market that decides, and to find markets that go their own way.

## Check yourself

**1. Bitcoin jumps by 0.2 % in a minute. When did Ether move, in our data?**

- A. In the same minute, and nothing measurable afterwards
- B. In the next minute, by half as much
- C. Within the next hour

> [!success]- Answer
> **A. In the same minute, and nothing measurable afterwards** +0.235 % in the same minute, −0.003 % in the next.

**2. Why does a coin that trades rarely seem to lag behind Bitcoin?**

- A. Its buyers are slower
- B. Its last trade is old, so the chart shows the new price later, although nobody could still buy at the old one
- C. Its exchange is further away

> [!success]- Answer
> **B. Its last trade is old, so the chart shows the new price later, although nobody could still buy at the old one** The value moved at once. Only the trade that shows it came later.

**3. What does "Together 0.88" mean for your portfolio?**

- A. Ether earns 88 % of what Bitcoin earns
- B. Buying both is close to buying one of them twice
- C. Ether follows Bitcoin after 0.88 minutes

> [!success]- Answer
> **B. Buying both is close to buying one of them twice** It is the correlation within the same minute.

**4. A table with twelve markets shows one lead of 2.1 errors. What now?**

- A. Nothing: with twelve tries one of them is often that lucky, the page asks for three
- B. Trade it with a small amount
- C. Take shorter candles until it is clearer

> [!success]- Answer
> **A. Nothing: with twelve tries one of them is often that lucky, the page asks for three** In about four of ten such tables at least one market passes two errors by luck.

**5. Your backtest buys a quiet coin whenever Bitcoin has jumped, and earns money every month. What do you check first?**

- A. Whether more leverage is possible
- B. Whether anybody really offered the coin at that price, in the order book
- C. Whether it also works with Ether

> [!success]- Answer
> **B. Whether anybody really offered the coin at that price, in the order book** Old prices look like free money in every backtest.

---

Up: [[Academy Index]] · Previous: [[AC E1.4 Hours, weekdays, months|Hours, weekdays, months]] · Next: [[AC E1.6 It looks just like last March|It looks just like last March]]
