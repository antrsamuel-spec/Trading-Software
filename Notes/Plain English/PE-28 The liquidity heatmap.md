---
tags: [plain-english]
---

# The liquidity heatmap

Up: [[Plain English Index]] · Previous: [[PE-27 The app runs in your browser]] · Technical: [[D-096 Liquidity heatmap from the order book and Binance's depth archive|D-096]], [[Phase 13 - Liquidity Heatmap]]

> **In plain words:** a colour layer behind the candles that shows where people had orders waiting to buy or sell. Brighter means more waiting orders.

## The idea

On an exchange, many traders do not buy or sell straight away. They leave an order waiting at a price: "buy 2 Bitcoin if the price drops to 58,500". All these waiting orders together are the **order book**. The footprint chart shows trades that happened; the heatmap shows orders that were **waiting**.

## Two ways to see it

- **Order book (live):** every 10 seconds, while the chart is open, the app asks Binance what orders are waiting near the price and remembers it for 7 days. Detailed, but it starts empty: Binance does not hand out old order books for free.
- **Depth bands (history):** Binance publishes a daily summary: how much was waiting within 0.2 %, 1 %, 2 % ... 5 % of the price. The app shows up to two weeks of it. It is blurry (six wide bands above and below the price), and today's summary only appears tomorrow.

## Careful

Waiting orders can be pulled at any second, and some are only placed to be seen. A bright line is a place where orders *were* waiting, not a wall price must stop at. That is also why the heatmap is not used in backtests.
