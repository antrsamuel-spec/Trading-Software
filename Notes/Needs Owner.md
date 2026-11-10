---
tags: [open-items]
---

# Needs Owner

Things only the owner can do or decide. Up: [[Index]]. Tick items off here as they are resolved.

## Do soon

- [ ] **Review and merge the Phase 2 pull request** on GitHub (branch `phase-2-backtester`). Merging is your approval of Phase 2.

- [ ] **Restart the app once** (Ctrl+C in its terminal, then `python run.py`). The pins changed and the shared environment was partly removed during a blocked rebuild ([[2026-11-09 S2 Improvements]]). The restart rebuilds it in a few minutes.
- [ ] **Load the "Yahoo contracts" source at least once before 2026-12-18**, ideally around the 2026-12-14 roll. ESZ26 then disappears from Yahoo ([[F-005 Yahoo deletes expired contracts]]). The cache keeps it and the December roll becomes checkable on real data.

## Decisions

- [x] **Start Phase 2 (backtester)?** Yes (owner, 2026-11-10).
- [x] **Plain page or React + Vite + TypeScript?** React + TypeScript (owner, 2026-11-10). See [[D-028 React frontend built outside the vault|D-028]].
- [x] **Git repository?** Yes: github.com/antrsamuel-spec/Trading-Software, private (owner, 2026-11-10). See [[D-029 Git database kept outside OneDrive|D-029]].
- [x] **ES point value of $50?** Confirmed (owner, 2026-11-10). See [[F-003 ES $12.50 is the tick value, not the point value]].
- [ ] **Your broker's commission per contract per side.** Currently a $2.50 placeholder ([[D-031 Cost defaults - $2.50 commission, 1 tick slippage, $100,000 capital|D-031]]); every backtest warns about it.
- [ ] **Start Phase 3 (footprint)?** It needs trade-level data, which needs Databento or another paid source.

## Checks against sources I could not reach

CME's website timed out from here every time.

- [ ] Roll rule on [CME's roll dates page](https://www.cmegroup.com/trading/equity-index/rolldates.html) ([[F-004 CME roll rule is the Monday before the third Friday|F-004]]).
- [ ] Holiday rows with a single source: 2026-01-01, 2026-04-03, 2026-06-19, 2026-07-03, 2027-06-18, 2027-11-25, 2027-11-26, 2027-12-24. Compare with [CME holiday hours](https://www.cmegroup.com/trading-hours.html).
- [ ] Labor Day 2026: did Globex trade Sunday evening to Monday noon? ([[F-011 Yahoo has no bars for the Labor Day 2026 session]])

## Optional, needs an account

- [ ] **Databento API key**, only if you want deep, exchange-grade history and properly verified roll adjustment. Then run `python scripts/databento_check.py` (free) and `--fetch` (cents).
- [ ] Phase 3 footprints need **trade-level data** with aggressor side, which Yahoo doesn't offer (Databento `trades` is the likely source).
