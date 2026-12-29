---
tags: [academy, lesson]
lesson: test-payments
path: optional
minutes: 40
source: frontend/src/academy/lessons/e3-6-test-payments.lesson
---

# E4.6 Funding, dividends and splits in a test

> **In plain words:** A backtest that forgets what was paid between traders is wrong by several percent a year, and most wrong for the strategies that look best. How the app books every payment, where you see it, and how to check it by hand.

Up: [[Academy Index]] · Previous: [[AC E4.5 One bet or ten What moves together|One bet or ten? What moves together]] · Next: [[AC E5.1 Layouts, colours and the Academy itself|Layouts, colours and the Academy itself]]

| | |
|---|---|
| Path | Shares, gold and oil around the clock · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 40 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E4.6 · about the Backtest window and Builder window tabs |
| Demonstrations | 0 on the chart, 1 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E4.1 A contract that never closes on a market that does|A contract that never closes on a market that does]], [[AC 6.8 Reading backtest results|Reading backtest results]] and [[AC Q8.2 Carry - being paid to hold|Carry: being paid to hold]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. The money a chart does not show
2. Who pays, and when
3. How the test books it
4. Where you see it
5. How much does it change?
6. Dividends and shorts
7. Splits
8. Ideas about the payment itself
9. Check a result yourself
10. Work it by hand
11. In short
12. Check yourself (6 questions)

## Step 1: The money a chart does not show

A chart shows prices. Your account also gets payments: funding every few hours, dividends of shares now and then. A test that looks only at prices leaves them out. How much is that?

> Bitcoin, always long for a year, funding 0.01 % three times a day: 0.01 % × 3 × 365 = **10.95 %** of the position, gone.
>
> With three times leverage it is 32.9 % of your own money.

That is more than most strategies earn. And the error is not the same for everyone:

| Strategy | What a test without payments shows |
|---|---|
| Buys and closes within the hour | Almost right: it is rarely there when a payment is due |
| Follows trends, long in rising markets | **Too good**: funding is highest exactly then, and longs pay it |
| Shorts what has risen most | Too **bad** for coins (shorts receive), too good for shares with dividends |
| Sells the contract and holds the coin | **Nothing at all**: the payments are its whole profit ([[AC Q8.2 Carry - being paid to hold\|Carry: being paid to hold]]) |

Until December 2026 the ordinary backtest of this app left funding out and said so. Now every test counts it.

## Step 2: Who pays, and when

Three rules are enough:

1. **Plus: longs pay shorts. Minus: shorts pay longs.** A dividend is always a minus.
2. **The size at that second counts.** Position × mark price × rate. It does not matter how long you held before.
3. **It is all or nothing.** Closed one minute earlier: no payment. Opened one minute earlier: the full one.

![[fig-who-holds-then.svg]]
*Figure: The shortest trade lasted 36 minutes and paid. The first one lasted six hours and did not.*

> Short 2 BTC at 08:00 UTC, price 80,000, rate +0.013 %. You receive 2 × 80,000 × 0.013 % = **20.80** dollars.

> [!question] Practice: What did holding cost?
> In the app this gives a new task with new numbers each time.

## Step 3: How the test books it

A candle is a stretch of time, a payment is a moment. The test has to decide for each one who held the position then:

- **The payment falls on the opening of a candle** (08:00 with one-hour candles): it belongs to the position that was held **before** the orders at this opening. A new entry at 08:00 does not pay; an exit at 08:00 still does. That is the careful choice, because in reality your order arrives a moment after the payment.
- **It falls inside a candle** (08:00 in a daily candle): it belongs to the position after the orders at the opening. If the stop was hit somewhere in the candle, nobody can know whether that was before or after. It then still counts.

The amount goes into the balance of that candle, so it appears in the equity curve, in the deepest fall and in every ratio.

$$ \text{paid} = -\,\text{quantity} \times \text{price} \times \text{rate} $$

Quantity is positive for a long position and negative for a short one; the price is the one at the candle's opening.

> [!info] What is left out
> The test uses the contract's own price instead of the mark price; the two differ by a few hundredths of a percent, so the error of a payment is a few hundredths of a percent **of the payment**. The last ten minutes before now are left out, because a payment appears a little late. Everything else is the exchange's own list, to the second.

## Step 4: Where you see it

> [!example] In the app: Backtest window tab
> The *Show me* button opens the Backtest window tab and outlines the part described here.
>
> Run any strategy for a market. The payments of its whole time are loaded with the candles; the first time may take some seconds longer.

- **Funding** in the table of results: the sum over all trades. Plus means you received.
- A column **Funding** in the list of trades, and in the file you save. The net result of each trade contains it already.
- A **warning** on top, if the payments could not be loaded. The result then leaves them out and says so. Do not compare such a run with others.

Optimize, Robustness and Portfolio use the same engine, so they count them too. In the stress test of costs, funding is not multiplied: you cannot trade it away or make it worse by a slower order.

## Step 5: How much does it change?

The same simple rules on Bitcoin, one year up to 24 December 2026, with and without payments:

| Rule on Bitcoin | Trades | Without payments | With payments |
|---|---|---|---|
| Averages of 10 and 30, 1-hour candles | 330 | +28,440 $ | +28,371 $ |
| Averages of 20 and 100, 4-hour candles | 20 | +73,151 $ | +74,000 $ |
| Averages of 10 and 50, daily candles | 8 | +40,707 $ | +40,711 $ |
| Always long, before fees | 1 | −38,442 $ | −40,995 $ |

(One bitcoin at a time. These rules are here to compare the two columns, not to recommend them: the price fell from 87,600 to 49,200, and every rule that could sell looks good in such a year.)

For rules that are long and short about equally often, the difference was small, because funding was low. That is luck of the year. The sum of all payments for one position that was **always long**:

| Year | Bitcoin | Ether | Solana |
|---|---|---|---|
| 2021 | −30.6 % | −37.5 % | −28.6 % |
| 2022 | −4.2 % | −0.8 % | **+38.0 %** |
| 2023 | −7.9 % | −8.3 % | −1.3 % |
| 2024 | −12.0 % | −13.0 % | −13.7 % |
| 2025 | −5.1 % | −4.9 % | −0.4 % |
| 2026 | −3.4 % | −2.3 % | 0.0 % |

In 2021 a third of the position went to the shorts. In 2022, the year in which Solana fell by more than nine tenths, so many bet on its fall that **they** paid 38 % to whoever still held it. A test that forgets this praises exactly the short that everyone had.

## Step 6: Dividends and shorts

A rule that sells weak shares looks good without dividends, because on every day after one the price opens lower. The test sees a profit that the short seller had to pay out the evening before.

> Coca-Cola, short from 1 September to 2 December 2026: two dividends of 0.53 dollars on a price of about 92, **1.15 %** lost that no chart shows.

The other way round, a long rule on shares looks slightly too bad without them. For Nvidia it hardly matters (it pays almost nothing), for banks, oil companies and consumer shares it does.

## Step 7: Splits

If a test read the raw candles of a share across a split, it would see a fall of 87.5 % in one candle. A trend rule would report the trade of its life. The app converts older prices and sizes first, and writes a line about it under the result ([[AC E4.1 A contract that never closes on a market that does|A contract that never closes on a market that does]]).

> [!warning] Careful
> If you test with files from elsewhere, look at the largest single candle first. A jump by a round ratio (2, 3, 4, 5, 8, 10, 20) after a pause is a split, and every indicator around it is wrong.

## Step 8: Ideas about the payment itself

Because everybody knows the minute, people try to trade it:

- **"Hold only between payments."** Sell at 07:59, buy back at 08:01, and save 0.01 %. Two trades cost 0.1 % and more. It is a loss by design, unless the rate is above the cost of both trades: that is the case for a handful of small coins, on wild days, when the price falls by about as much at that moment.
- **"Collect only the payment."** Short one minute before a high rate, close one minute after. The same sum decides: rate minus two trades minus the move. The orders of all who do this arrive in the same seconds.
- **"High funding means a fall."** This one is a question about the future, not about the minute. Test it with the measure *Funding* in the Builder and with payments counted, otherwise you mix the forecast with the money you would have received anyway.

> [!example] Exercise: Book the payments
> Write `book(position, prices, minutes, payments)`. Candle `i` begins at `minutes[i]`; the last one is as long as the others. `position[i]` is the quantity held during candle `i` (after the orders at its opening), and `position[-1]` before the first candle counts as 0. `payments` is a list of `(minute, rate)`.
>
> Return an array with the money received in each candle: a payment at the **exact opening** of candle `i` concerns `position[i-1]`, one later inside candle `i` concerns `position[i]`. The amount is `-quantity * prices[i] * rate`.
>
> Start from:
> ```python
> import numpy as np
>
> def book(position, prices, minutes, payments):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def book(position, prices, minutes, payments):
>     out = np.zeros(len(prices))
>     step = minutes[1] - minutes[0]
>     for minute, rate in payments:
>         i = int(np.searchsorted(minutes, minute, side="right")) - 1
>         if i < 0 or minute >= minutes[i] + step:
>             continue
>         held = (position[i - 1] if i > 0 else 0) if minute == minutes[i] else position[i]
>         out[i] -= held * prices[i] * rate
>     return out
> ```

## Step 9: Check a result yourself

Trust grows from checking one trade by hand. Take a trade of any backtest on Bitcoin that was open overnight:

1. Note entry, exit, quantity and side.
2. Open `BTC FUND` on the desktop and find the payments between the two times. They are at 00:00, 08:00 and 16:00 UTC.
3. Add up the rates, multiply by quantity and price, and turn the sign for a long position.
4. Compare with the column **Funding** of that trade. Because the price changed on the way, expect a difference of a percent or so of the payment, not more.

## Step 10: Work it by hand

1. Long 0.5 BTC at 90,000 for ten days, three payments a day of +0.008 %. What did it cost?
2. A test on one-hour candles enters at 16:00 UTC and leaves at 08:00 UTC on the next day. How many of the payments at 16:00, 00:00 and 08:00 count?
3. A strategy earned 6.0 % in a year without payments. It was long half of the time, with an average rate of 0.012 % three times a day. What is left?
4. A short on a share with a price of 40 is held over a dividend of 0.60. The share opens at 39.50. Profit or loss?

> [!info] Solutions
> 1. 0.5 × 90,000 × 0.008 % × 30 = 108 dollars.
> 2. Two: not the one at the entry (nothing was held before it), but midnight and the one at the exit.
> 3. Half a year: 182.5 days × 3 × 0.012 % = 6.57 %. The strategy lost 0.57 %.
> 4. +0.50 from the price, −0.60 dividend: a loss of 0.10 per share.

## Step 11: In short

- Payments belong to the result. For slow strategies they can be larger than the profit.
- The position at the second of the payment counts, not the time you held.
- Every test in the app counts funding and dividends and converts splits; a warning tells you when it could not.
- Compare only runs that both count them. Results from before engine 1.4.0 do not.

## Check yourself

**1. Funding is +0.02 % at 08:00 UTC. You buy at 07:59 and sell at 08:01. What do you pay besides fees?**

- A. 1/240 of it, for two minutes
- B. The full 0.02 %
- C. Nothing, because the trade was too short

> [!success]- Answer
> **B. The full 0.02 %** Only the position at the second of the payment counts.

**2. Which strategy looks far too good in a test without funding?**

- A. One that opens and closes within minutes
- B. One that is long in strongly rising markets for weeks
- C. One that is short in rising markets

> [!success]- Answer
> **B. One that is long in strongly rising markets for weeks** In rising markets funding is high, and longs pay it.

**3. A one-hour candle opens at 16:00, where funding is paid. The test buys at this opening. Does it pay?**

- A. Yes
- B. No: the position before the opening counts, and that was zero
- C. Half

> [!success]- Answer
> **B. No: the position before the opening counts, and that was zero** The order arrives after the payment. The exit at such an opening, however, still pays.

**4. A test shows "Funding: payments could not be loaded" among its warnings. What do you do?**

- A. Ignore it, it is a small thing
- B. Add 10 % to the result
- C. Run it again later, and do not compare this result with others until then

> [!success]- Answer
> **C. Run it again later, and do not compare this result with others until then** The result leaves the payments out, so it is not comparable.

**5. A short on a share gains 0.40 dollars on the day after a dividend of 0.55 dollars. What did it make?**

- A. +0.40
- B. +0.95
- C. −0.15

> [!success]- Answer
> **C. −0.15** The short side pays the dividend.

**6. Why is "sell one minute before funding, buy back one minute after" usually a loss?**

- A. Because it is forbidden
- B. Because two trades cost more than the payment they avoid
- C. Because the payment is booked anyway

> [!success]- Answer
> **B. Because two trades cost more than the payment they avoid** 0.05 % fee per trade plus the spread, against a payment of around 0.01 %.

---

Up: [[Academy Index]] · Previous: [[AC E4.5 One bet or ten What moves together|One bet or ten? What moves together]] · Next: [[AC E5.1 Layouts, colours and the Academy itself|Layouts, colours and the Academy itself]]
