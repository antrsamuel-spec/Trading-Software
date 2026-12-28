---
tags: [academy, lesson]
lesson: edge-pairs
path: optional
minutes: 50
source: frontend/src/academy/lessons/e4-7-pairs.lesson
---

# E1.7 Two markets that belong together

> **In plain words:** Buy the cheap one, sell the dear one, wait. How to find two markets that really belong together, how such a trade is calculated, and why only 3 of 82 beautiful pairs were still pairs a few weeks later.

Up: [[Academy Index]] · Previous: [[AC E1.6 It looks just like last March|It looks just like last March]] · Next: [[AC E1.8 One idea, from the first look to the last test|One idea, from the first look to the last test]]

| | |
|---|---|
| Path | Looking for an edge · optional · essential for this app |
| Kind | A tool of this app |
| Time | about 50 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.7 · about the Terminal tab |
| Demonstrations | 0 on the chart, 3 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC E1.2 How much of it is luck|How much of it is luck?]]

> [!abstract]- Words used here
> - **Funding**: A regular payment between buyers and sellers of a perpetual future.
> - **Perpetual**: A futures contract that never ends.
> - **Slippage**: The difference between the price you wanted and the price you got.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. A trade without an opinion
2. Moving alike is not belonging together
3. How fast does it come back?
4. The trade, by hand
5. How long does a pair last?
6. Why does it break?
7. Look for the lead first
8. So what is the page for?
9. Before you trade one
10. Do it yourself
11. What research says
12. Work it by hand
13. In short
14. Check yourself (6 questions)

## Step 1: A trade without an opinion

You have no idea where the market is going. But you notice that gold and a coin backed by gold stand 0.3 % apart, and that they always come back together. So you sell the dear one and buy the cheap one. If gold falls, you lose on one and win on the other. All that counts is the **distance**, and it shrinks. You earn.

That is a **pair trade**, one of the oldest ideas of professional trading desks. It is beautiful because it needs no forecast of the market. And it has one big question: *how do you know that the two belong together?*

> [!example] In the app: PAIR
> The *Show me* button opens the Terminal tab, runs `PAIR` and outlines the part described here.
>
> **A dozen candidates for your market.** They are sorted by how strongly the distance came back in the first 60 % of the time. The column **In the unseen part** shows whether that lasted.

## Step 2: Moving alike is not belonging together

Two dogs walk through the park. If they are friends, they run the same way most of the time (they *move alike*), but after an hour one may be at the lake and the other at the gate. If they are on **one lead**, they may run in different directions for a moment, and are never far apart.

- **Moving alike** is correlation: up on the same days. It says nothing about the distance.
- **Belonging together** is cointegration: the distance comes back, again and again.

The tests behind it are the subject of the lesson *Cointegration and pairs*. Here is what you need for the page. First the **weight**: how many percent does A usually move for one percent of B? It is fitted to the prices. Then the **distance**:

$$ \text{distance} = \ln A - \text{weight} \times \ln B - \text{middle} $$

Then the test: is the change of the distance, on average, directed **back to the middle**? The page shows the result as a number (t). Two unrelated prices reach −3.34 or less only 5 times in 100. Below it, the page says *yes*.

Look at the first two columns of the table. Twelve large coins move alike by 0.74 on average, hour by hour. All of them are friends. Hardly any two are on one lead.

## Step 3: How fast does it come back?

The same calculation gives the speed. If 1 % of the distance disappears per hour, half of it is gone after

$$ \text{half-way} = \frac{\ln 0.5}{\ln(1 - 0.01)} = 69 \text{ hours} $$

> [!question] Practice: When is half of it gone?
> In the app this gives a new task with new numbers each time.

This number decides whether a pair can be traded. Suppose the distance is 2 %, the half-way time 69 hours, and you hold for 24 hours. Then $1 - 0.99^{24} = 21\,\%$ of the way back is done: 0.43 %. Per dollar of both positions (weight 1.3, so 2.30 dollars for each dollar of A) that is **0.19 %**. Costs are 0.12 %. It is just enough, if everything goes as in the past.

A pair that needs two weeks for half the way pays funding fourteen days long and gives the world two weeks to change.

## Step 4: The trade, by hand

The page says: weight 1.30, distance **+2.4 deviations**. So A is dear.

> Sell 1,000 dollars of A at 100. Buy 1,300 dollars of B at 50.

Two days later A stands at 101 and B at 50.90. The market has risen, A by 1.0 %, B by 1.8 %.

| | Position | Change | Result |
|---|---|---|---|
| A | −1,000 | +1.0 % | **−10.00** |
| B | +1,300 | +1.8 % | **+23.40** |
| Fees and slippage | 2,300 | 0.12 % | **−2.76** |
| Together | | | **+10.64**, or 0.46 % of 2,300 |

You were wrong about A, and it did not matter. What counted was that B rose by more than A did for its weight.

> [!question] Practice: What did the pair earn?
> In the app this gives a new task with new numbers each time.

> [!example] In the app: BTC PAIR ETH
> The *Show me* button opens the Terminal tab, runs `BTC PAIR ETH` and outlines the part described here.
>
> **The distance in deviations.** Zero is the average of the last week (168 hours). Beyond the lines at 2 the two are unusually far apart. That alone is no reason to trade; first read the sentence above it.

## Step 5: How long does a pair last?

Now the part that is left out in most descriptions. We took twelve large coins and six separate half-years, from January 2024 to December 2026. In each half-year we tested all pairs in both directions, 792 tests, exactly as the page does it: weights from the first 60 % of the time (about 15 weeks), then a look at the remaining 40 % (about 10 weeks).

| | |
|---|---|
| Pairs tested | 792 |
| Belonged together in the first part | **82** (luck alone gives about 40) |
| Still belonged together afterwards | **3** |

Read it again. 82 pairs that passed a serious statistical test. Three of them were still pairs ten weeks later.

![[fig-pair-gap.svg]]
*Figure: What usually happens. In the first part the distance swings around its middle, and the weights were fitted so that it does. Afterwards nothing holds it any more.*

And what would one have earned? Whenever the distance reached 2 deviations: sell the dear one, buy the cheap one, close both after 24 hours. Before costs, per dollar of both positions:

| | Trades | Came closer | Average |
|---|---|---|---|
| First part, where the pairs were chosen | 2,115 | 60 % | **+0.34 %** |
| Afterwards | 1,646 | 50 % | **−0.43 %** |

The first line is what a backtest shows you when it chooses pairs and tests them on the same prices. It is a lovely curve. The second line is what your account would have shown.

Twelve large American shares in the second half of 2026: 8 of 132 belonged together (luck: 7), **none** afterwards. The coins on daily candles over three years: 5 of 132, **none** afterwards.

## Step 6: Why does it break?

Because for most pairs there never was a lead. Out of 132 tries a few *look* tied by accident, and the fitting of the weights helps: it turns and stretches one price until the distance swings around zero. That is what fitting does.

The other reason is worse. Even real links end. A coin gets a new use, a company a new product, an index new members. The distance then does not come back, it goes on, and the further it goes, the *better* the trade looks, because now it is 3, 4, 5 deviations. Many pair traders have been ruined by a trade that kept improving.

> [!warning] Careful
> A pair trade wins small and often and loses large and seldom. Without a stop on the **distance** (for example at twice the entry distance) and on the **time** (for example three times the half-way time) one broken link takes the profit of a year.

## Step 7: Look for the lead first

Turn the search around. Do not test 132 pairs and take what looks tied. Ask **what ties them**, and then test only those.

| What ties them | Example | What can cut it |
|---|---|---|
| The same thing, twice | Gold and a coin that promises one ounce of gold | Doubts about the issuer |
| The same coin in two places | Perpetual and spot, two exchanges | Withdrawals stopped, funding |
| One contains the other | An index and its largest shares | Changes of the index |
| Two classes of one company | Share classes with different votes | A takeover, a conversion |
| The same business | Two oil companies, two chip makers | A new product, a scandal |
| "They always move alike" | Two coins | **Everything** |

From top to bottom the lead gets weaker, and from top to bottom the distances get larger. That is no accident. Take gold and the gold coin PAXG over half a year: link 0.99, weight 1.00, half-way back in 45 hours, a real pair with a real reason. Trading it from 2 deviations came right in 74 % of 27 cases, and earned **0.02 %** per trade. The costs are six times that.

> **A strong lead leaves no room. Room means the lead is weak.** Where you find both, a lot of people have overlooked something, or you have.

## Step 8: So what is the page for?

**1. As protection.** Somebody shows you a pair with a wonderful curve. Enter it, and read the column for the unseen part.

**2. For pairs with a reason.** If you know what ties two markets, the page gives you the weight, the half-way time and what the distance is right now.

**3. For relative strength.** *Belong together: no* is useful too. If the distance only ever grows, one of the two is simply stronger. Then buying the weak one "because it is cheap" is the wrong side (pages `COMP` and `PERF`, lesson *Who is strong, and who is gaining*).

**4. For hedging.** You hold a coin and fear the next days. The weight tells you how much of Bitcoin to sell against it. The link need not last for months for that, only for days.

> [!example] In the app: BTC PAIR ETH
> The *Show me* button opens the Terminal tab, runs `BTC PAIR ETH` and outlines the part described here.
>
> **What the way back would have paid.** Left the first part, right the unseen part. If the right side is missing or red while the left is green, you see the usual story of a pair.

## Step 9: Before you trade one

1. What ties the two, in one sentence?
2. Did it hold in the unseen part? In another half-year too?
3. Is the half-way time short enough for your patience, and the distance large enough for four orders?
4. What do both positions cost per day in **funding**? You pay on one side and may receive on the other (page `FUND`).
5. Can you open both at the same moment? One leg alone is an ordinary bet, with twice the size.
6. At which distance do you admit that the link is gone?

## Step 10: Do it yourself

> [!example] Exercise: Does it survive the unseen part?
> Two helpers are given: `t_back(distance)` returns how strongly a series comes back to its middle (the t-value). Write `survives(a, b)`. `a` and `b` are arrays of prices. Take logarithms. Fit `ln a = c + weight × ln b` on the first 60 % only (`np.polyfit`). Calculate the distance for all candles with these numbers. Return `(t_first, t_rest)`: `t_back` of the first 60 % and of the rest.
>
> Start from:
> ```python
> import numpy as np
>
> def t_back(distance):
>     d = np.asarray(distance, dtype=float)
>     change, level = np.diff(d), d[:-1] - d[:-1].mean()
>     rho = (level @ (change - change.mean())) / (level @ level)
>     left = change - change.mean() - rho * level
>     return rho / np.sqrt(left @ left / (len(level) - 2) / (level @ level))
>
> def survives(a, b):
>     raise NotImplementedError("Replace this line with your code")
> ```
> In the app, *Run and check* runs your code in the browser and tests it. The solution:
> ```python
> import numpy as np
>
> def t_back(distance):
>     d = np.asarray(distance, dtype=float)
>     change, level = np.diff(d), d[:-1] - d[:-1].mean()
>     rho = (level @ (change - change.mean())) / (level @ level)
>     left = change - change.mean() - rho * level
>     return rho / np.sqrt(left @ left / (len(level) - 2) / (level @ level))
>
> def survives(a, b):
>     x, y = np.log(np.asarray(b, dtype=float)), np.log(np.asarray(a, dtype=float))
>     cut = int(len(y) * 0.6)
>     weight, middle = np.polyfit(x[:cut], y[:cut], 1)
>     distance = y - middle - weight * x
>     return t_back(distance[:cut]), t_back(distance[cut:])
> ```

## Step 11: What research says

- **Engle and Granger** (*Econometrica*, 1987) wrote down what "belonging together" means for two prices that wander. It earned them the Nobel Prize in 2003.
- **Gatev, Goetzmann and Rouwenhorst** (*Review of Financial Studies*, 2006): the closest pairs among American shares earned about 11 % a year above the interest rate from 1962 to 2002, with rules as simple as those of this page.
- **Do and Faff** (*Financial Analysts Journal*, 2010) repeated it with the twenty closest pairs. The profit had shrunk from 0.86 % a month (1962 to 1988) to 0.37 % (1989 to 2002) and 0.24 % (2003 to 2009). Up to 70 % of the decline, they write, comes from the greater risk of such trades: the distance grows, or the two never meet again.

## Step 12: Work it by hand

1. The weight is 0.80 and A is dear. You want to use 900 dollars in total. How much of each?
2. A distance shrinks by 3 % per day. What is the half-way time?
3. You test 66 pairs. How many look tied by luck? You find 4. What do you say?
4. A pair is right in 74 % of the cases, with +0.02 % per trade. Costs are 0.12 %. How much would the distance have to grow before the trade pays?

> [!info] Solutions
> 1. For each dollar of A 0.80 of B, together 1.80. 900 / 1.80 = 500. **Sell 500 of A, buy 400 of B.**
> 2. ln 0.5 / ln 0.97 = **23 days**. Too slow for most.
> 3. 66 × 0.05 = **3.3**. Four is what luck gives.
> 4. The average has to rise from 0.02 to over 0.12, so roughly **six times** as large. Such distances are rare in a pair with a real lead.

## Step 13: In short

- Moving alike is friendship, belonging together is a lead. Only the lead pays.
- Weights and tests come from the past they were fitted to. Of 82 coin pairs that passed, 3 were still pairs ten weeks later.
- A strong link leaves small distances, large distances mean a weak link.
- First the reason, then the test, then the trade. With a stop on distance and time.

## Check yourself

**1. Two coins move alike by 0.85. Does the distance between them come back?**

- A. Yes, that is what 0.85 means
- B. Not necessarily: they can rise on the same days and still drift apart for ever
- C. Only on daily candles

> [!success]- Answer
> **B. Not necessarily: they can rise on the same days and still drift apart for ever** Correlation is about the changes, belonging together about the distance.

**2. 82 of 792 coin pairs passed the test in the first part. How many still belonged together afterwards?**

- A. About 70
- B. About 40
- C. 3

> [!success]- Answer
> **C. 3** The weights were fitted to the first part. In most cases nothing tied the two.

**3. The distance has grown from 2 to 5 deviations. What is the honest reading?**

- A. The trade has never been better, buy more
- B. Perhaps the link is broken; the stop on the distance should have acted
- C. It must come back tomorrow

> [!success]- Answer
> **B. Perhaps the link is broken; the stop on the distance should have acted** A trade that keeps getting better while it loses money is how pair traders are ruined.

**4. A gold coin and gold are a real pair. Why does nobody get rich on it?**

- A. The distances are so small that the costs are larger
- B. Because gold does not move
- C. Because it is forbidden

> [!success]- Answer
> **A. The distances are so small that the costs are larger** A strong lead leaves no room.

**5. The weight is 1.5 and A is cheap. What do you do with 1,000 dollars of A?**

- A. Buy A for 1,000 and sell B for 1,000
- B. Buy A for 1,000 and sell B for 1,500
- C. Sell A for 1,000 and buy B for 1,500

> [!success]- Answer
> **B. Buy A for 1,000 and sell B for 1,500** For every dollar of A the pair holds 1.5 dollars of B on the other side.

**6. What is the best way to look for pairs?**

- A. Test all combinations and take the strongest
- B. First ask what ties two markets, then test only those
- C. Take the two that rose most

> [!success]- Answer
> **B. First ask what ties two markets, then test only those** With many tests luck always finds something.

---

Up: [[Academy Index]] · Previous: [[AC E1.6 It looks just like last March|It looks just like last March]] · Next: [[AC E1.8 One idea, from the first look to the last test|One idea, from the first look to the last test]]
