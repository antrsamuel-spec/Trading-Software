---
tags: [academy, lesson]
lesson: book-engine
path: optional
minutes: 12
source: frontend/src/academy/lessons/m1-02-book-engine.lesson
---

# E1.2 What happens inside the order book

> **In plain words:** How orders queue, trade and vanish, and how that data reaches your screen.

Up: [[Academy Index]] · Previous: [[AC E1.1 Where an edge can come from|Where an edge can come from]] · Next: [[AC E1.3 The order ladder (DOM) - every button and number|The order ladder (DOM): every button and number]]

| | |
|---|---|
| Path | Master the edge tools · optional · essential for this app |
| Kind | General trading knowledge |
| Time | about 12 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson E1.2 · about the Chart tab |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

## What you will learn

1. The two kinds of orders
2. What makes the price move
3. Waiting in line
4. Orders you cannot see
5. How the data reaches you
6. Check yourself (4 questions)

## Step 1: The two kinds of orders

- A **limit order** waits at a price: "Buy 1 BTC at 59,990." Waiting orders are called **resting** or **passive**.
- A **market order** trades right now with whatever is waiting. It is called **aggressive**.

Waiting buy orders are **bids**. Waiting sell orders are **asks**. The highest bid and the lowest ask are the **best** prices. The gap between them is the **spread**.

![[fig-orderbook.svg]]
*Figure: Resting bids below, resting asks above. A market buy takes the lowest ask first.*

## Step 2: What makes the price move

The price moves up one step when the lowest ask is **empty**. That can happen in two ways:

1. Buyers **trade** through everything waiting there.
2. Sellers **cancel** their orders there.

This is the most useful idea in order flow. A price can rise without much buying, simply because sellers stepped away. On the screen both look like "up", but the reasons are different.

| What you see | Trades? | What happened |
|---|---|---|
| Ask shrinks, Bought grows | Yes | Buyers used up the sellers |
| Ask shrinks, Bought stays | No | Sellers cancelled |
| Ask stays, Bought keeps growing | Yes | Sellers keep adding new orders (absorption) |
| Ask grows, nothing trades | No | Sellers are adding orders |

## Step 3: Waiting in line

Orders at the same price usually trade first come, first served. Your place in line matters:

- At the **front**, you are filled by small trades.
- At the **back**, you are often filled only when **everything** ahead of you is gone. That is exactly when the price is about to go through you.

This is called **adverse selection**: the fills you get easily are often the ones you do not want. A touch of your price on a chart does not mean you would have been filled. That is why the backtester only fills a limit order when the price trades **through** it ([[AC 4.1 Orders and how the backtester fills them|Orders and how the backtester fills them]]).

## Step 4: Orders you cannot see

- **Hidden parts.** A large order can show only a small piece and refill after each trade. This is called an **iceberg**. Many people use the word for any level that keeps refilling, but you cannot tell one refilling order from several traders.
- **Orders not yet sent.** Stops and many trading programs send their orders only when a price is reached. They are not in the book before that.
- **Other exchanges.** This app shows Binance futures only. The same coin trades in many places.

So the book shows **part** of what people are willing to do, and all of it can be cancelled.

## Step 5: How the data reaches you

1. The app loads a picture of the book: up to **1,000 prices on each side**.
2. Binance then sends only the **changes**, about ten times a second.
3. Every change has a number. The app checks that no number is missing.
4. If one is missing, the app throws its copy away and loads a new picture. The status line says so.

Trades arrive on a second connection. They are never perfectly in step with the book, so a trade can appear a moment before or after the order it used up.

> [!info] Why your picture is always late
> The trip from the exchange to your screen takes time, often tens to hundreds of milliseconds. Book changes are also sent in bundles about every 100 milliseconds. An order that appeared and vanished inside one bundle never reaches you.
>
> The heatmap saves the book every half second, so it misses even more short-lived orders. This is fine for seeing where large orders sit for seconds or minutes. It is useless for racing.

> [!info] Aggregated trades
> Binance joins fills that came from one aggressive order at the same price and moment into one entry. A market order that eats through five prices gives five entries. One entry is therefore not always one person's decision, and one decision can be several entries.

## Check yourself

**1. The lowest ask shrinks from 40 to 3, and nothing was bought there. What happened?**

- A. Buyers used up the sellers
- B. Sellers cancelled most of their orders
- C. The spread got smaller

> [!success]- Answer
> **B. Sellers cancelled most of their orders** Without trades, the only way for waiting orders to vanish is to be cancelled or changed.

**2. Why is an easily filled limit order sometimes bad news?**

- A. Fees are higher
- B. You are often filled just as the price is about to go through your level
- C. The exchange rejects it later

> [!success]- Answer
> **B. You are often filled just as the price is about to go through your level** At the back of the line, you get filled when everything in front of you is gone. That is adverse selection.

**3. The status line says the stream skipped updates. What does the app do?**

- A. It guesses the missing changes
- B. It throws its copy away and loads the book again
- C. It shows the old book until you reload

> [!success]- Answer
> **B. It throws its copy away and loads the book again** A copy with a missing change would be wrong, so the app starts again from a fresh picture.

**4. Which of these can you NOT see in the order book?**

- A. The lowest ask
- B. Stop orders that have not been triggered
- C. A large resting bid

> [!success]- Answer
> **B. Stop orders that have not been triggered** Stops are sent to the book only once their price is reached.

---

Up: [[Academy Index]] · Previous: [[AC E1.1 Where an edge can come from|Where an edge can come from]] · Next: [[AC E1.3 The order ladder (DOM) - every button and number|The order ladder (DOM): every button and number]]
