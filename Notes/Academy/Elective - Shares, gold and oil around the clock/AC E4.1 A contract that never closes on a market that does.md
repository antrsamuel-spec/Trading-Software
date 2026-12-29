---
tags: [academy, lesson]
lesson: home-market
path: optional
minutes: 45
source: frontend/src/academy/lessons/e3-1-home-market.lesson
---

# E4.1 A contract that never closes on a market that does

> **In plain words:** What you hold when you trade Nvidia, gold or the euro on a crypto exchange: where the price comes from by day and by night, who pays dividends, what a split does, and what can go wrong.

Up: [[Academy Index]] · Previous: [[AC E3.9 One year, one chain - from a strait to the key rate|One year, one chain: from a strait to the key rate]] · Next: [[AC E4.2 Nights, weekends and the opening|Nights, weekends and the opening]]

| | |
|---|---|
| Path | Shares, gold and oil around the clock · optional · highly relevant |
| Kind | A tool of this app |
| Time | about 45 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E4.1 · about the Terminal and Chart window tabs |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 1.1 What you are trading|What you are trading]], [[AC 2.3 Perpetuals versus expiring futures|Perpetuals versus expiring futures]], [[AC 5.8 Positioning - funding, open interest, ratios and DVOL|Positioning: funding, open interest, ratios and DVOL]] and [[AC 2.8 The terminal's functions|The terminal's functions]]

> [!abstract]- Words used here
> - **Leverage**: Position size divided by the deposit for it.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Liquidation**: The exchange closes a trader's position because the deposit is used up.
> - **Perpetual**: A futures contract that never ends.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. A contract, not a share
2. Three prices, again
3. Funding on a share
4. Dividends: the short side pays
5. Splits: the crash that was none
6. See it in the app
7. The odd ones out
8. Can you use it?
9. Work it by hand
10. In short
11. Check yourself (7 questions)

## Step 1: A contract, not a share

Since the end of 2025 Binance has had contracts on about 260 things that are not coins: shares such as Nvidia and Coca-Cola, funds such as the one on the S&P 500, gold, silver, copper, oil, gas and four currency pairs. They are perpetual futures, built like the one on Bitcoin. They trade day and night, on Sundays and at Christmas. What they follow does not.

That single difference explains almost everything in this lesson.

| | A share | The contract on it |
|---|---|---|
| **You own** | A part of the company | Nothing. A promise that follows a price |
| **Vote, annual meeting** | Yes | No |
| **Dividend** | From the company | From the traders on the other side |
| **Trading hours** | The exchange's | Always |
| **Falling prices** | Shares must be borrowed | Sell the contract |
| **Holding costs** | None | Funding, several times a day |
| **If it goes wrong** | The share is still yours | The exchange can close the position |

> You buy one contract on Nvidia at 140 dollars and it rises to 147. You earned 7 dollars. That is the same 5 % a shareholder made. But no company knows that you exist.

These contracts are not offered in every country. Binance's rules for yours apply, and so do its laws.

## Step 2: Three prices, again

[[AC 2.3 Perpetuals versus expiring futures|Perpetuals versus expiring futures]] showed how funding ties a perpetual to the price of a coin. For a share there are the same three prices, with one weak spot.

- **Last price**: the latest trade in the contract itself.
- **Index price**: what the share is worth elsewhere. While the stock exchange is open, it is an average of prices from several data suppliers, renewed every second.
- **Mark price**: the price at which your profit and your liquidation are calculated. It stays close to the index price: for shares at most **5 %** away while the exchange is open, **3 %** on weekends and holidays; for metals and energy 3 %, for currencies 0.3 % by day and 0.1 % when closed.

Now it is Saturday. The stock exchange is closed, and there is no price anywhere in the world for Nvidia's shares. What is the index price made of?

![[fig-home-prices.svg]]
*Figure: While the exchange is closed, Binance calculates the index from the contract's own order book, smoothed over time. Raw materials since 8 May 2026, shares since 16 May 2026. Before that, the index simply stood still.*

Read that slowly, because it matters. By day an outside price keeps the contract honest: whoever pushes it 2 % too high loses money to traders who compare. At night the contract is compared **with an average of itself**. If a few traders push it up on a Sunday, the index follows them.

> [!warning] Careful
> A move at night is not wrong, but nobody outside has checked it. Treat it as an opinion of the few people who are awake, and read [[AC E4.2 Nights, weekends and the opening|Nights, weekends and the opening]] for how often that opinion was right.

## Step 3: Funding on a share

Funding has two parts: the **premium** (how far the contract is from the index) and an **interest** part. For coins the interest part is 0.01 % every eight hours, so a contract that stands exactly at its index price costs a long position about 11 % a year. For shares it is **zero**.

> A coin at its index price: 0.01 % × 3 payments × 365 days = **10.95 %** a year.
>
> A share at its index price: **0 %**.

What was really paid between December 2025 and 24 December 2026, per year and without dividends:

| Contracts | How many | The one in the middle | The middle half of them |
|---|---|---|---|
| US shares and funds | 186 | +2.4 % | 0.0 % to +5.6 % |
| Metals and energy | 8 | +13.5 % | +1.6 % to +17.6 % |
| Coins: Bitcoin and Ether | 2 | +3.0 % | +2.5 % to +3.6 % |

A plus means that longs paid. The raw materials stand out: a long position in gold paid 11 % a year, in silver 18 %, in gas 41 %, while in US oil the **shorts** paid 24 %. The index of these markets follows futures with an expiry date, and the payments make up for the difference between one month and the next. So the cost of holding belongs into every plan that lasts longer than a few days.

Two more things are worth knowing. About three out of four of all payments for US shares were exactly zero, because small premiums do not count. And since 3 December 2026 premiums that arise while the exchange is closed count only **half**.

> [!question] Practice: What did holding cost?
> In the app this gives a new task with new numbers each time.

## Step 4: Dividends: the short side pays

When Coca-Cola pays 53 cents a share, its price opens about 53 cents lower on that day. A shareholder has the money instead. The contract falls too, so the holder of a contract would lose 53 cents for nothing.

Therefore the exchange books the dividend between the traders: on the evening before, at 20:00 in New York, everyone who is **short** pays it to everyone who is **long**. It appears as an extra funding payment with a minus sign:

$$ \text{payment} = -\frac{\text{dividend}}{\text{price}} $$

> Coca-Cola, 14 September 2026: dividend 0.53 dollars, price 89.32. The payment is −0.53 ÷ 89.32 = **−0.593 %**. With 10,000 dollars long you receive 59.34 dollars. On the next morning the contract opens about as much lower.

Most payments are small: 0.19 % in the middle of 196 dividends so far. But funds pay out once a year what they collected, and that can be a lot. On the evening of 14 December 2026 the fund on South Korea (EWY) paid **11.6 %** at once. Whoever was short that evening and had not read about it lost a tenth of the position in one second, and got it back only because the price fell as much at the opening.

So a dividend makes nobody richer. It moves money from the price into your account. Two groups forget it:

1. **Shorts.** A short position in Coca-Cola that is held for a year pays it every quarter: about 2.4 % in total.
2. **Anyone who looks only at the price.** On the evening of a dividend, the chart shows a night with a loss that was none.

`FUND` lists every dividend that was booked, in dollars a share. `GAPS` adds them back to the nights.

> [!question] Practice: What does a dividend do to a short position?
> In the app this gives a new task with new numbers each time.

> [!info] What does not get a dividend
> Leveraged funds, funds on Bitcoin, and contracts on companies that are not listed yet: no dividend is booked. Before the payment, from 19:30 in New York, positions can only be made smaller. Nobody can jump in for the last minute to collect it, and it would not help: the price falls by the same amount.

## Step 5: Splits: the crash that was none

On 20 November 2026 Sandisk's shares were split **8 for 1**. Whoever had one share at 737 dollars now had eight at about 92. Binance paused the contract for 104 minutes, multiplied every position by eight and divided the price by eight. Nobody lost a cent.

But the exchange left its **old candles** as they were. In its raw data the price falls from 737 to 92 between two candles: a loss of 87.5 % that never happened.

> Old price ÷ 8 = comparable price: 736.99 ÷ 8 = **92.12**. The first trade after the pause was at 91.74, so the real move was −0.4 %.

This app converts every price and size before a split: in charts, tables, order flow and tests. A reverse split works the other way round: ten old shares at 1.17 become one new at 11.73. Six contracts had a split in 2026; `DES` names them, and a test says so in its warnings.

> [!question] Practice: Which price belongs on the chart after a split?
> In the app this gives a new task with new numbers each time.

> [!tip] Tip
> If a number from another website does not fit, look for a split or a dividend first. Not every site converts, and some also subtract dividends from old prices ("adjusted close"). Then even the Coca-Cola price of January 2026 differs by a few percent.

## Step 6: See it in the app

> [!example] In the app: KO DES
> The *Show me* button opens the Terminal tab, runs `KO DES` and outlines the part described here.
>
> **DES** has a part of its own for such markets: what the contract follows, its exchange, whether that is open now, how far the price has moved since the close, the last dividend and the last split.

> [!example] In the app: KO FUND
> The *Show me* button opens the Terminal tab, runs `KO FUND` and outlines the part described here.
>
> **FUND** separates the dividends from ordinary funding. The yearly rate leaves them out, because a dividend is not a cost of holding.

On the chart, the shaded stretches are the hours in which the exchange is closed. Look at the volume below them: in a year of US shares, 52 % of all dollars changed hands while the exchange was open, which is only 19 % of the time. On weekends it was less than 5 % in 28 % of the time.

> [!example] In the app: KO GP
> The *Show me* button opens the Terminal tab, runs `KO GP` and outlines the part described here.
>
> Shaded: exchange closed. The candles there are small and the volume bars hardly visible. An order that is small by day can move the price at night.

## Step 7: The odd ones out

| Market | What is different |
|---|---|
| **Gold, silver, currencies** | Trade around the clock from Sunday evening to Friday evening; closed only on weekends and for one hour a day |
| **Oil, gas, copper** | The index follows futures contracts that expire. When it moves on to the next month, the price can shift without news ([[AC 2.3 Perpetuals versus expiring futures\|Perpetuals versus expiring futures]]) |
| **Hong Kong shares with a number**, such as HK0700 | Quoted in Hong Kong dollars but paid out one to one in dollars. A move from 500 to 510 earns 10 dollars, not 10 Hong Kong dollars |
| **Leveraged funds** (TSLL, SOXL, SQQQ …) | Two or three times the move of **one day**. Over weeks that is something else: [[AC E4.4 Three times a day is not three times a year\|Three times a day is not three times a year]] |
| **Not on an exchange yet** (OpenAI …) | No outside price at all, by day or by night. The contract is only what its traders believe |
| **Seoul, Taipei, Hong Kong, Shanghai** | Open while America sleeps, some with a break at midday |

## Step 8: Can you use it?

What these facts are good for, and what they are not:

- **As a filter.** A signal that fires on a Sunday in a market with one percent of its usual trade is a different animal. In the Builder, the group **Home exchange** has measures for it: is the exchange open, how many minutes since it opened, how far is the price from the last close.
- **As a cost.** Holding a coin long costs several percent a year in funding; holding a share contract costs little, and the dividend comes back to you. A trend rule that only just failed on coins because of funding may look different here. Test it, with payments counted ([[AC E4.6 Funding, dividends and splits in a test|Funding, dividends and splits in a test]]).
- **Not as free money.** "The contract is 1 % above Friday's close, so it must fall back" is a guess. You cannot buy the share on a Sunday to lock in the difference. Whoever sells the contract carries the whole risk until Monday.

> [!example] Exercise: One scale, and the money that was paid
> Write `total_return(prices, splits, dividends)`. `prices` is a list of closing prices as the exchange shows them, one a day. `splits` maps a day number to (new, old): from that day on, prices are after the split. `dividends` maps a day number to dollars per share **on that day's scale**, paid on the night before that day.
>
> Return the total return from the first to the last day of someone who held one position all the time: each day's factor is (price + dividend) ÷ yesterday's price on today's scale; multiply the factors and subtract 1.
>
> Start from:
> ```python
> def total_return(prices, splits, dividends):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> def total_return(prices, splits, dividends):
>     worth = 1.0
>     for day in range(1, len(prices)):
>         new, old = splits.get(day, (1, 1))
>         yesterday = prices[day - 1] * old / new
>         worth *= (prices[day] + dividends.get(day, 0.0)) / yesterday
>     return worth - 1
> ```

## Step 9: Work it by hand

1. A share contract stands at 250. The company pays 1.25 dollars. You are long for 20,000 dollars. What do you receive, and at which price would the contract open if nothing else happened?
2. A contract closed at 2.40 before a reverse split of 1 for 8. Which price is comparable after it?
3. A coin and a share both stand exactly at their index price for 60 days, with three payments a day. What did a long position of 5,000 dollars pay in each?
4. It is Sunday. The contract on a share stands 4 % above Friday's close, the index price 3.8 % above it. A friend says: "The index confirms the move." What do you answer?

> [!info] Solutions
> 1. 1.25 ÷ 250 = 0.5 %, so 100 dollars. The opening would be 248.75.
> 2. 2.40 × 8 = 19.20.
> 3. Coin: 0.01 % × 180 payments × 5,000 = 90 dollars. Share: nothing, because its interest part is zero.
> 4. On a Sunday the index is made of the contract's own order book. It cannot confirm anything; it only repeats what these few traders do.

## Step 10: In short

- You hold a promise about a price, not a share. No vote, no ownership; the exchange can close you out.
- By day the index comes from outside. While the exchange is closed, it comes from the contract itself.
- Funding on shares has no built-in interest, so holding is cheap; dividends go from shorts to longs and only replace what the price loses.
- After a split old prices must be converted. The app does it; raw data from elsewhere may not.
- Few trade at night and on weekends. Small orders move prices then, and stop orders are filled badly.

## Check yourself

**1. On a Saturday the contract on Tesla rises by 3 %, and its index price with it. What is the index made of at that moment?**

- A. Prices from the stock exchange in New York
- B. The contract's own order book, smoothed
- C. The price of other car makers

> [!success]- Answer
> **B. The contract's own order book, smoothed** The stock exchange is closed, so there is no outside price. Since 16 May 2026 the index then follows the contract itself.

**2. You are short on a share when its dividend is booked. What happens?**

- A. Nothing, dividends concern only shareholders
- B. You receive the dividend
- C. You pay the dividend, and the price then falls by about as much

> [!success]- Answer
> **C. You pay the dividend, and the price then falls by about as much** Money moves from shorts to longs, and the opening price falls by the same amount. In total nobody wins.

**3. Raw candles show a share falling from 640 to 80 between two candles, after 100 minutes without a trade. The most likely reason:**

- A. A split of 8 for 1
- B. A crash after bad news
- C. A wrong tick size

> [!success]- Answer
> **A. A split of 8 for 1** 640 ÷ 80 is exactly 8, and trading was paused. In a crash there are trades all the way down.

**4. Why does a long position in a share contract usually cost less than one in a coin?**

- A. Shares rise more often
- B. The interest part of funding is zero for shares
- C. The exchange pays the funding for shares

> [!success]- Answer
> **B. The interest part of funding is zero for shares** For coins 0.01 % is added every eight hours, about 11 % a year. For shares only the premium counts.

**5. HK0700 rises from 500 to 510. You are long one contract. What did you earn?**

- A. 10 Hong Kong dollars, about 1.30 US dollars
- B. 10 US dollars
- C. 2 US dollars

> [!success]- Answer
> **B. 10 US dollars** The price is in Hong Kong dollars, but one point is paid as one US dollar.

**6. Which order is most dangerous on a Sunday night?**

- A. A limit order far from the price
- B. A stop order that sells at the market
- C. An alarm

> [!success]- Answer
> **B. A stop order that sells at the market** There are few orders in the book. A small push can set off the stop, and it is then filled at whatever prices are left.

**7. The contract on a company that is not listed yet stands at 90. What does this price rest on?**

- A. On the last price at the stock exchange
- B. On the company's accounts
- C. On nothing but the opinion of the contract's own traders

> [!success]- Answer
> **C. On nothing but the opinion of the contract's own traders** There is no outside price, neither by day nor by night, until the company is listed.

---

Up: [[Academy Index]] · Previous: [[AC E3.9 One year, one chain - from a strait to the key rate|One year, one chain: from a strait to the key rate]] · Next: [[AC E4.2 Nights, weekends and the opening|Nights, weekends and the opening]]
