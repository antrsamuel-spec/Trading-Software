---
tags: [academy, lesson]
lesson: taxes
path: required
minutes: 18
source: frontend/src/academy/lessons/p7-09-taxes.lesson
---

# 7.9 Taxes: an overview, with Germany as the example

> **In plain words:** How tax changes what an edge is worth, the two German boxes for coins and for futures, why a hedge can be neutral before tax and not after it, and the records to keep from day one.

Up: [[Academy Index]] · Previous: [[AC 7.8 When the exchange is the risk|When the exchange is the risk]] · Next: [[AC 7.10 From practice to real money|From practice to real money]]

| | |
|---|---|
| Path | Phase 7 · Working as a trader · required, in order |
| Kind | General trading knowledge |
| Time | about 18 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 7.9 |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 7.8 When the exchange is the risk|When the exchange is the risk]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Perpetual**: A futures contract that never ends.

## What you will learn

1. Read this first
2. Why a trader should care early
3. Two boxes
4. The trap in hedged strategies
5. What changed and what may change
6. Records from the first day
7. Work out what is left
8. Questions for your Steuerberater
9. Check yourself (5 questions)

## Step 1: Read this first

This lesson explains ideas so that you can ask good questions. It is **not tax advice**. It describes German income tax for a private person, as far as we could check it, in **December 2026**. Tax law changes, details matter, and other countries do it differently.

> [!warning] Careful
> Before you file anything or build a strategy around a tax rule, ask a **Steuerberater** (a German tax adviser), or a tax adviser where you live. One hour of advice costs less than one wrong return.

## Step 2: Why a trader should care early

Tax takes a share of your gains and gives back much less on your losses. So it changes which strategies are worth running:

- Many quick trades are taxed every year. Coins held for a long time may not be.
- Losses often count only against gains **of the same kind**.
- The tax is due in money, months later, even if you have lost the gain again by then.

The last point has ruined people. They made a large gain in one year, kept trading, lost it in January, and still owed the tax.

## Step 3: Two boxes

German law puts your results into different boxes. The kind of product decides which one.

| | Coins (spot) | Futures and perpetuals |
|---|---|---|
| Law | § 23 EStG, private sales | § 20 EStG, capital income |
| Rate | Your personal income tax rate | 25 % plus solidarity surcharge (together 26.375 %), plus church tax if you pay it |
| Held for more than one year | Tax-free | No such rule, always taxed |
| Small amounts | Tax-free if all such gains in a year are **below** 1,000 euros. Reach the limit, and everything is taxed | The first 1,000 euros of capital income are free (saver's allowance), 2,000 for couples |
| Losses count against | Other private sales | Other capital income |

That perpetuals belong in the second box is the usual reading: they are treated as forward transactions (Termingeschäfte). Have it confirmed for the product you trade.

Note the difference between the two kinds of "1,000 euros". The first is a **cliff** and the second is an **allowance**:

- Coin gains of 999 euros: no tax. Of 1,001 euros: tax on all 1,001.
- Futures gains of 1,001 euros: tax on 1 euro.

Swapping one coin for another also counts as a sale. The one-year clock starts again for the new coin.

> [!question] Practice: How much to put aside for tax
> In the app this gives a new task with new numbers each time.

## Step 4: The trap in hedged strategies

This is the part most guides leave out. You buy 1 BTC and short one perpetual against it ([[AC Q8.5 Two legs, one position - spot plus perpetual|Two legs, one position: spot plus perpetual]]). Before tax you do not care where the price goes.

The price rises by 20,000 euros within six months, and you close both:

| | Result | Box |
|---|---|---|
| Coin | +20,000 | Private sales |
| Perpetual | −20,000 | Capital income |
| Together | 0 | Two different boxes |

The loss in one box does not reduce the gain in the other. You may owe income tax on 20,000 euros although you earned nothing. The futures loss is carried into later years and waits there for a futures gain.

If the price falls instead, it is the other way round: the perpetual's gain is taxed, and the coin's loss waits in its own box.

So a position can be neutral before tax and a bet after tax. Ask a tax adviser **before** you open such a trade, with exactly this example.

## Step 5: What changed and what may change

- **The 20,000 euro limit is gone.** Until 2024, losses from futures counted only up to 20,000 euros a year. Older guides still say so. The limit is no longer in the law.
- **Exchanges report to the tax office.** A law on crypto tax transparency (KStTG, from the European DAC8 rules) makes providers collect customer data from the year 2026. The first reports are due by the end of July 2027. Assume that the tax office knows about your account.
- **The one-year rule is under discussion.** In autumn 2026 the finance ministry circulated a draft: coins bought after 31 December 2026 would be taxed like capital income, however long you hold them. As of mid-December 2026 the government had not adopted it. The old rule still applies, and the plan can change or be dropped.

> [!tip] Tip
> Write the date next to every tax fact you note. A tax article without a date is worth nothing.

## Step 6: Records from the first day

A foreign exchange does not deduct German tax for you. You must declare the result yourself, and prove it. The finance ministry's letter of 6 March 2025 describes what it expects, and it asks for more from people who use platforms abroad. If you cannot show the numbers, the tax office may estimate them.

Keep for every trade:

- date and time, with the time zone;
- what was bought or sold, how much, and the price;
- the value in **euros** at that moment, and the source of the exchange rate;
- fees and funding payments;
- deposits and withdrawals, also between your own wallets.

Practical rules:

1. Download the files **every month** and store a copy somewhere else. Exchanges delete old data, and they close.
2. Never rely on a tax program you cannot check. Compare its yearly result with your own account statement.
3. Put the tax aside on the day you take the gain, in euros, outside the trading account.

## Step 7: Work out what is left

Suppose a futures strategy earns 4,000 euros in a year, and you have no other capital income:

- taxable: 4,000 − 1,000 = 3,000
- tax: 3,000 × 26.375 % = **791.25**
- left: 3,208.75, or 80 % of the gain

In the next year it loses 2,000 euros. That loss is carried forward and lowers a later gain. The tax you already paid stays paid. Over two years you earned 2,000 before tax and 1,208.75 after it: the real rate was almost 40 %.

A strategy with uneven years pays more than its tax rate suggests. Compare strategies **after** tax, over several years.

## Step 8: Questions for your Steuerberater

1. Which box does each product I trade belong to: coins, perpetuals, options, staking rewards, funding payments?
2. I hold a coin and a short future against it. What happens if the price doubles?
3. Which forms do I need, and which records will you accept?
4. I use an exchange abroad, and settle in a stablecoin. Is every payment in it a transaction?
5. From when on would my trading count as a business?
6. What changes next year, and what should I decide before 31 December?

Bring your files, not only the questions.

## Check yourself

**1. Coin gains, all held for less than a year, add up to 1,200 euros. How much of it is taxed, under the rule described here?**

- A. 200 euros
- B. All 1,200 euros
- C. Nothing

> [!success]- Answer
> **B. All 1,200 euros** It is a cliff and not an allowance. Once you reach 1,000 euros, the whole gain counts.

**2. You are hedged: the coin gained 10,000 and the perpetual lost 10,000 within three months. Why can tax still be due?**

- A. The two results are in different boxes and do not cancel
- B. Hedges are forbidden
- C. Because of the fees

> [!success]- Answer
> **A. The two results are in different boxes and do not cancel** A loss in capital income does not reduce a gain from private sales.

**3. You hold a perpetual for 14 months. Is the gain tax-free because a year has passed?**

- A. Yes, the one-year rule covers it
- B. No, that rule is for coins
- C. Only if the gain is small

> [!success]- Answer
> **B. No, that rule is for coins** Futures count as capital income, whatever the holding time.

**4. Why download your trade history every month?**

- A. It improves the strategy
- B. You must prove the numbers, and an exchange can delete them or close
- C. The exchange demands it

> [!success]- Answer
> **B. You must prove the numbers, and an exchange can delete them or close** Without records the tax office may estimate.

**5. You made 8,000 euros in December and lost 8,000 in January. What about the tax for the first year?**

- A. It is cancelled by the loss
- B. It is still due; the loss only helps against later gains
- C. It is halved

> [!success]- Answer
> **B. It is still due; the loss only helps against later gains** Each year is settled on its own. Put the tax aside on the day of the gain.

---

Up: [[Academy Index]] · Previous: [[AC 7.8 When the exchange is the risk|When the exchange is the risk]] · Next: [[AC 7.10 From practice to real money|From practice to real money]]
