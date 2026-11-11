---
id: D-055
date: 2026-11-10
status: active
tags: [decision]
---

# D-055: Commission estimate raised to $3.50 per side

Index: [[DECISIONS]] · Decided 2026-11-10 · Replaces the commission part of [[D-031 Cost defaults - $2.50 commission, 1 tick slippage, $100,000 capital|D-031]]

> **In plain words:** Backtests now assume you pay $3.50 per contract each time you buy or sell ($7 for a full trade). That is on the expensive side on purpose, so results are not too rosy.

**Decision:** `commission_per_contract_per_side = 3.50` in `config/execution.toml`, for all per-contract instruments (ES, NQ, YM, RTY). Crypto keeps 0.05% of value per side.

**Why:** Owner asked for "a reasonable, rather higher estimate" instead of confirming a broker rate. Typical retail all-in cost is about $2 to $3 per side; $3.50 sits above that so costs are overstated rather than understated. Still editable per run in the Fees step.
