---
tags: [reference, value]
written: 2026-11-15
---

# App Value

Up: [[Index]] · Plain English: [[PE-23 What is this app worth]]

> **In plain words:** what this app could be worth, depending on what you do with it. Building it is expensive; selling it is only worth a lot once it has paying users and licensed data.

All figures are rough estimates in US dollars (written 2026-11-15), not a professional valuation. They separate two different questions: **what it would cost to build** and **what someone would pay for it**.

## The app today (what exists)

Data and charting (ES, NQ, YM, RTY, BTC, ETH; 1m to 1D), backtesting with realistic fills and costs and a look-ahead guard, optimizer with in-sample/out-of-sample and walk-forward, robustness lab (Monte Carlo, deflated Sharpe), strategy builder (139 indicators), portfolio backtesting, signal research lab, order-flow footprints (24-hour live), options gamma estimates, free crypto positioning data, ~550 automated tests, full documentation. Single user, runs locally, free data sources only.

## Value by state

| State | Value / price | What it takes to get there | Main limitation |
|---|---|---|---|
| **1. Personal research tool (now)** | $0 market value; worth what it saves you vs paid tools (~$500-3,000/yr of subscriptions) | Nothing | Free data only; CME order flow and options not included |
| **2. Code sold as-is** (no users) | $2k - 30k | List on a code/startup marketplace | Buyers pay little for code without customers |
| **3. Replacement / build cost** | $100k - 300k | What a firm would charge to rebuild it (6-9 months, 2-3 developers) | A cost, not a sale price |
| **4. With licensed data**, still personal | Same as 1, plus full CME coverage | Databento or similar: ~$100-500/month (adapter already built) | Data costs every month |
| **5. Desktop product, one-time licence** | $100 - 1,500 per copy | Installer, licence keys, support, commercial data licences | Needs marketing and support |
| **6. Hosted subscription (SaaS)** | $20 - 150 per user/month (pro tier $200 - 500) | Accounts, hosting, multi-user data, payments, security, licensed data ($1k-10k+/month) | Biggest effort; competes with TradingView, QuantConnect, Bookmap |
| **7. Licence to a prop firm, broker or school** (white-label) | $10k - 100k per year per client | Branding options, customer-specific features, data agreements | Few buyers, long sales cycles |
| **8. Education product** (course using the app) | $50 - 500 per student | Course material; the app as the practice tool | Value lies in the teaching |
| **9. Business with paying users** | 3 - 8 x annual recurring revenue | States 5-7 plus growth; e.g. 500 users x $50/month = $300k/yr, so about $0.9M - 2.4M | Requires real traction |
| **10. Career showcase** | Indirect: quant-developer roles ~$80k - 200k/yr | Clean public demo or repository, write-up | Proves skill, not revenue |

## What moves the value up

1. **Licensed data** (CME trades and options) - unlocks order flow and gamma for futures, and is legally required to charge anyone.
2. **Users who pay** - the single biggest factor; software with revenue is valued on that revenue.
3. **A demonstrated edge** - a strategy that survives the robustness lab out-of-sample (none found yet; see [[2026-11-11 S11 Verification]]).
4. **Hosting and accounts** - turning a local tool into something others can use.

## Important caveats

- **Data licences:** Yahoo Finance data may not be used commercially; Binance and Deribit have their own terms. Any commercial use needs licensed data first.
- **No profit claims:** the platform is research software; its value does not depend on, and these notes make no claim about, trading profits.
- Estimates will age; revisit when the app's state changes.

Related: [[DECISIONS]] · [[Needs Owner]]
