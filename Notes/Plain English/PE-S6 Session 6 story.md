---
tags: [plain-english, session]
---

# Session 6 story: commissions and order-flow strategies

Up: [[Plain English Index]] · Technical: [[2026-11-10 S6 Phase 5 build]]

1. **Commission:** you asked for a reasonable, higher estimate. CME futures now cost $3.50 per contract per buy or sell in backtests ([[D-055 Commission estimate raised to $3.50 per side|D-055]]).
2. **You picked Phase 5:** strategies that use order flow.
3. **Built:** each bar now carries buying and selling numbers; three example strategies use them; Backtest and Optimize switch to Bitcoin/Ethereum and whole past days automatically when you pick one ([[PE-18 Order-flow strategies]]).
4. **Safety check upgraded:** the test that catches "peeking into the future" now also covers order-flow data.
5. **Checked:** 321 automatic tests, 19 frontend tests, 54 browser checks, plus real runs on three days of Bitcoin trades.
