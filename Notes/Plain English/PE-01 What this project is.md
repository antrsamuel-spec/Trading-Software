---
tags: [plain-english]
---

# What this project is

Up: [[Plain English Index]] · Next: [[PE-02 Futures, contracts and rolls]]

This is a **research tool for studying the futures market** on your own computer. It does three things:

1. **Shows prices on a chart.** Like a stock chart, but for futures such as the E-mini S&P 500 ("ES"), which follows the 500 largest US companies.
2. **Tests trading ideas on past prices.** You describe a rule ("buy when X happens, sell when Y happens") and it replays history to see what would have happened. This is called a **backtest**.
3. **Keeps a complete written record** of how it was built, in these notes.

## What it is not

- **Not a trading app.** It never places real orders or touches real money.
- **Not advice.** The two built-in strategies are deliberately simple test subjects. Nothing here says they make money.

## How you use it

Open a terminal in the project folder and type `python run.py`. A web page opens in your browser with three tabs: **Chart**, **Backtest** and **Optimize**.

## The project's ground rules

- Never show old prices as if they were current.
- Never let a tested strategy "see the future".
- Same inputs must always give the same results.
- Write down every decision and why it was made.
