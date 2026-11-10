---
tags: [open-items]
---

# Needs Owner

Things only the owner can do or decide. Up: [[Index]]. Tick items off here as they are resolved.

> **In plain words:** your to-do list for this project: approvals, decisions and checks only you can do.

## Do soon

- [ ] **Review and merge the Phase 2 pull request**, then the Phase 3 one (branches `phase-2-backtester`, then `phase-3-footprint`). Merging is your approval. Phase 3 is built on top of Phase 2, so merge in that order.
- [ ] **Restart the app once** (Ctrl+C in its terminal, then `python run.py`). It rebuilds itself in a few minutes.
- [ ] **Load the "Yahoo contracts" source at least once before 2026-12-18**, so ESZ26 is saved before Yahoo deletes it ([[F-005 Yahoo deletes expired contracts]]).

## Decisions

- [x] **Start Phase 2?** Yes (owner, 2026-11-10).
- [x] **React + TypeScript?** Yes (owner, 2026-11-10). See [[D-028 React frontend built outside the vault|D-028]].
- [x] **Git repository?** github.com/antrsamuel-spec/Trading-Software, private (owner, 2026-11-10). See [[D-029 Git database kept outside OneDrive|D-029]].
- [x] **ES point value $50?** Confirmed (owner, 2026-11-10).
- [x] **Phase 3 data source?** Crypto (BTC, ETH) via Binance's free data (owner, 2026-11-10). See [[D-039 Crypto order flow from Binance's free data|D-039]].
- [ ] **Your broker's commission per contract per side** (ES etc.). Currently a $2.50 placeholder ([[D-031 Cost defaults - $2.50 commission, 1 tick slippage, $100,000 capital|D-031]]).
- [ ] **Your Binance fee tier**, if you have an account. Crypto uses 0.05% per side as a placeholder ([[D-042 Percentage commission for crypto|D-042]]).
- [ ] **Phase 4 (options gamma)?** Only if you ask; it needs an options data source.

## Checks against sources I could not reach

CME's website timed out from here every time.

- [ ] Roll rule on [CME's roll dates page](https://www.cmegroup.com/trading/equity-index/rolldates.html) ([[F-004 CME roll rule is the Monday before the third Friday|F-004]]).
- [ ] Holiday rows with a single source: 2026-01-01, 2026-04-03, 2026-06-19, 2026-07-03, 2027-06-18, 2027-11-25, 2027-11-26, 2027-12-24. Compare with [CME holiday hours](https://www.cmegroup.com/trading-hours.html).
- [ ] Labor Day 2026: did Globex trade Sunday evening to Monday noon? ([[F-011 Yahoo has no bars for the Labor Day 2026 session]])

## Optional, costs money

- [ ] **Databento API key**, for deep CME history and CME footprints. Then run `python scripts/databento_check.py` (free) and `--fetch` (cents).
