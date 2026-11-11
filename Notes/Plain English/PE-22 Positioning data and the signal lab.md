---
tags: [plain-english]
---

# Positioning data and the signal lab

Up: [[Plain English Index]] · Previous: [[PE-21 Portfolios]]

## New data: how other traders are positioned (Bitcoin, Ethereum)

- **Funding rate:** on perpetual futures, when most traders are long, longs pay shorts a small fee every 8 hours. High funding = a crowded long side.
- **Open interest:** how many contracts are open. Rising open interest with rising price = new money coming in.
- **Long/short ratios:** how many accounts (all traders, and the biggest "top traders") are long versus short.
- **Taker ratio:** whether impatient buyers or impatient sellers dominated the last 5 minutes.
- **DVOL:** how much movement the options market expects over the next 30 days (a "fear index" for crypto).

All free, from Binance and Deribit, going back to 2020-2021. They are in the Builder under "Positioning (crypto)".

**Timing safety:** the app only lets a bar see values that were published before the bar ended. While building this we found that Binance labels its daily files 5 minutes early; the app corrects for that, otherwise every test would have peeked 5 minutes into the future.

## The Research tab (signal lab)

Before building a strategy, ask: **does this number predict anything at all?**

1. Pick a market and a long window (for example BTC, 1-hour bars, 365 days).
2. Pick one indicator.
3. Run. The lab splits the past into a part to learn from and an unseen part, sorts the bars into groups (buckets) by the indicator's value, and shows what happened next in each group.

You get a verdict:
- **Promising:** clear in the learning part, same direction in the unseen part, and bigger than trading costs.
- **Real but smaller than costs:** there is something, but fees would eat it. Maybe useful as a filter.
- **Unstable:** worked in the learning part, not in the unseen part.
- **Noise:** not distinguishable from chance.

Every signal you test raises the bar for the next one (the more you try, the more likely one looks good by luck). The lab counts this for you.

If a signal is promising, **Use in a strategy** creates a first draft in the Builder.

## First honest results

The first four BTC ideas tested (funding, implied-minus-realised volatility, open-interest change, top traders vs crowd; 1-hour bars, one year) all came out as **noise**. That is normal: most ideas fail, and the lab's job is to say so quickly and cheaply.

Technical: [[D-079 Free positioning and volatility data for BTC and ETH|D-079]], [[D-080 Positioning data is used only once it was public|D-080]], [[D-081 Signal lab method|D-081]], [[F-050 Binance metrics are stamped 5 minutes early|F-050]]
