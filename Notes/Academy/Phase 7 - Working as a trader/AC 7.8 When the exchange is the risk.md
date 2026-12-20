---
tags: [academy, lesson]
lesson: custody
path: required
minutes: 16
source: frontend/src/academy/lessons/p7-08-custody.lesson
---

# 7.8 When the exchange is the risk

> **In plain words:** What you really own on an exchange, how exchanges have failed, what the European rules cover, and a routine that limits the damage.

Up: [[Academy Index]] · Previous: [[AC 7.7 Your practice plan - from watching to proof|Your practice plan: from watching to proof]] · Next: [[AC 7.9 Taxes - an overview, with Germany as the example|Taxes: an overview, with Germany as the example]]

| | |
|---|---|
| Path | Phase 7 · Working as a trader · required, in order |
| Kind | General trading knowledge |
| Time | about 16 minutes |
| In the app | Academy (cap icon above the settings gear) → lesson 7.8 |
| Demonstrations | 0 on the chart, 0 guided tour stop(s) |

*Generated from the lesson file above; edit the lesson file, then run `node scripts/academy_notes.ts`.*

**Learn these first:** [[AC 4.5 Leverage, margin and liquidation|Leverage, margin and liquidation]] and [[AC 4.4 Position sizing|Position sizing]]

> [!abstract]- Words used here
> - **Ask**: A waiting order to sell.
> - **Perpetual**: A futures contract that never ends.
> - **Stop-loss**: An order that closes a losing trade at a set price.

## What you will learn

1. What you own on an exchange
2. Four cases, four lessons
3. The ways money gets stuck
4. What the European rules cover
5. Put a number on it
6. The routine
7. Check yourself (5 questions)

## Step 1: What you own on an exchange

You buy 0.1 BTC and the screen shows 0.1 BTC. What you hold is a **claim**: the exchange owes you 0.1 BTC. The coins sit in its wallets, under its keys.

| | Coins on an exchange | Coins in your own wallet |
|---|---|---|
| Who can move them | The exchange | Only you |
| If the exchange fails | You wait in line | Nothing happens to them |
| If you lose the password | It can be reset | They are gone |
| Needed to trade futures | Yes | No |

Neither side is free of risk. You swap the risk of a company for the risk of your own mistakes.

This matters most for strategies with small, steady gains. A strategy that earns 6 % a year and sits on one exchange is **also** a bet that this exchange survives the year.

## Step 2: Four cases, four lessons

As of December 2026:

| Case | What happened | What it teaches |
|---|---|---|
| Mt. Gox, 2014 | Withdrawals stopped and about 650,000 bitcoins were missing. The deadline for the last repayments now stands at October 2027 | Getting money back can take more than ten years |
| FTX, November 2022 | The exchange had used customer money. Claims were valued in dollars at the prices of the day it filed | You can be "repaid in full" and still miss the whole recovery of the market |
| Bybit, February 2025 | About $1.5 billion in ether was stolen. The exchange replaced it within days | A hack does not have to mean a loss, if the company can pay |
| Binance, October 2026 | About $6.3 billion was stolen. The exchange says it repaid customers by mid-November | Even the largest one can be hit, and withdrawals can stop for a while |

Two of the four paid, two did not, at least not in time. Nobody could tell in advance from the trading screen.

> [!info] Why being paid "at the filing-day price" hurts
> FTX filed on 11 November 2022, near the bottom of the market. A claim for 1 BTC was fixed at roughly $16,900. When the large payments began in 2025, one bitcoin cost about five times as much. The dollars came back and the position did not.
>
> A hedged position makes this worse. If the spot leg sits on the failed exchange and the short leg on another one, the claim is frozen at an old price while the short keeps losing as the market recovers.

## Step 3: The ways money gets stuck

- **The company fails.** It owes more than it has.
- **A theft.** The question is then whether the company can pay.
- **Access.** Your account is frozen for a check, or the exchange stops serving your country.
- **An outage.** The site is down during the fastest hour of the year, and you cannot close.
- **A stablecoin loses its peg.** Your margin is in a token that should be worth one dollar and is not.
- **You.** A stolen password, a wrong network, a fake support chat.

The last one is the most common, and it is the only one you control.

## Step 4: What the European rules cover

Since July 2026 every company that offers crypto services to customers in the EU needs a licence under the **MiCA** rules. The transition period is over.

What a licence gives you:

- Customer coins held in custody must be kept **apart** from the company's own property.
- The company is liable for coins lost through an incident it is responsible for, up to their market value at that moment.
- A supervisor you can complain to.

What it does **not** give you:

- **No deposit insurance.** Crypto is not a bank deposit. The European guarantee of 100,000 euros per bank does not cover coins.
- **No protection from losses** in the market, or from a coin that goes to zero.
- **Futures are another matter.** A perpetual is a derivative, and other rules apply to it than to coins in custody. Money posted as margin is exposed to the trading venue.

Check the licence in the official register of the supervisor and not on the exchange's own page. If a company without a licence serves you, none of this protects you.

> [!warning] Careful
> Rules and licences change, and an exchange can lose access to a country within weeks. In autumn 2026 the largest one announced that it would close the accounts of customers in several EU countries. Look up the current state for **your** country before you send money.

## Step 5: Put a number on it

You cannot know the chance that an exchange fails. You can decide how much it would cost you:

**Expected cost per year ≈ share on the exchange × chance of failure × share you lose**

With 60 % of your money there, a guessed chance of 2 % and 70 % lost in that case, the cost is 0.6 × 0.02 × 0.7 = **0.84 %** a year. If the strategy earns 5 %, a sixth of it pays for this risk.

The average hides the real question, though: the one year it happens costs **42 %** of everything you have. So turn it around. Decide the most you could lose without it changing your life, and keep no more than that on any one exchange.

> [!question] Practice: What an exchange can cost you
> In the app this gives a new task with new numbers each time.

## Step 6: The routine

**Once, before the first deposit**

1. A separate e-mail address and a password used nowhere else.
2. Two-step login with an app or a hardware key. Not by text message.
3. A list of allowed withdrawal addresses, with a waiting time for new ones.
4. If you use a program: an API key that can trade and **cannot withdraw**, tied to your own internet address.
5. A test: send a small amount in, trade it, and send it back to your bank.

**Every month**

1. Withdraw what the strategy does not need as margin.
2. Make one small withdrawal, so you know the way out still works.
3. Download the full trade history. If the exchange closes, so does its download page. You need these files for your taxes anyway ([[AC 7.9 Taxes - an overview, with Germany as the example|Taxes: an overview, with Germany as the example]]).

**Written down in advance**

- What do I do when withdrawals stop? Usually: close positions, send no new money, save screenshots and files.
- Where would I hedge if this exchange is down?
- A stop order placed **on the exchange** still works when your computer is off. It does not work when the exchange is.

> [!tip] Tip
> Nobody from support will ever ask for your password, your login code or your wallet's recovery words. Whoever asks is a thief, however good the story is.

## Check yourself

**1. Your exchange account shows 0.5 BTC. What do you own?**

- A. 0.5 BTC on the blockchain that only you can move
- B. A claim: the exchange owes you 0.5 BTC
- C. A share in the exchange

> [!success]- Answer
> **B. A claim: the exchange owes you 0.5 BTC** The keys belong to the exchange. You own its promise.

**2. An exchange fails. Claims are fixed in dollars on that day, and bitcoin then rises fivefold. You are repaid in full. What did you lose?**

- A. Nothing, full is full
- B. The whole rise: you get the old dollar value
- C. Only the fees

> [!success]- Answer
> **B. The whole rise: you get the old dollar value** This is what happened to FTX customers who held bitcoin.

**3. What does a MiCA licence not give you?**

- A. The duty to keep customer coins apart
- B. A supervisor
- C. Insurance for your deposit like at a bank

> [!success]- Answer
> **C. Insurance for your deposit like at a bank** Coins are not bank deposits.

**4. 40 % of your money is on one exchange, you guess a 3 % chance of failure and half would be lost. What is the expected cost per year?**

- A. 0.6 %
- B. 6 %
- C. 1.2 %

> [!success]- Answer
> **A. 0.6 %** 0.4 × 0.03 × 0.5 = 0.006.

**5. Which permission should an API key for a trading program never have?**

- A. Reading balances
- B. Placing orders
- C. Withdrawing

> [!success]- Answer
> **C. Withdrawing** A stolen key can then do damage, and it cannot empty the account.

---

Up: [[Academy Index]] · Previous: [[AC 7.7 Your practice plan - from watching to proof|Your practice plan: from watching to proof]] · Next: [[AC 7.9 Taxes - an overview, with Germany as the example|Taxes: an overview, with Germany as the example]]
