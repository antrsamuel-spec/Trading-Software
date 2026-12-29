---
tags: [legal, legal-text]
legal_text: hypothetical
source: frontend/src/legal/docs/05-hypothetical.legal
---

# Hypothetical performance

> **In plain words:** Backtests and simulations are not real trading.

Up: [[Legal Texts Index]] · Previous: [[LT 04 Risk and no advice|Risk and no advice]] · Next: [[LT 06 Privacy policy|Privacy policy]]

*The exact text visitors see in the app's Legal tab. Values in «» come from `config/legal.toml`. Edit the source file, then run `node scripts/legal_texts.ts`.*

All results produced by the Backtest, Optimize, Robustness, Portfolio and Research windows, and every example in the Academy, are **hypothetical**. They were calculated on past data. No real money was traded.

> HYPOTHETICAL OR SIMULATED PERFORMANCE RESULTS HAVE CERTAIN LIMITATIONS. UNLIKE AN ACTUAL PERFORMANCE RECORD, SIMULATED RESULTS DO NOT REPRESENT ACTUAL TRADING. ALSO, SINCE THE TRADES HAVE NOT BEEN EXECUTED, THE RESULTS MAY HAVE UNDER- OR OVER-COMPENSATED FOR THE IMPACT, IF ANY, OF CERTAIN MARKET FACTORS, SUCH AS LACK OF LIQUIDITY. SIMULATED TRADING PROGRAMS IN GENERAL ARE ALSO SUBJECT TO THE FACT THAT THEY ARE DESIGNED WITH THE BENEFIT OF HINDSIGHT. NO REPRESENTATION IS BEING MADE THAT ANY ACCOUNT WILL OR IS LIKELY TO ACHIEVE PROFIT OR LOSSES SIMILAR TO THOSE SHOWN.

## Specific limits of this site's simulations

- Fills, slippage and commissions are **assumptions** (one tick of slippage, standard fees). Real fills can be worse, especially in fast or thin markets.
- Strategies and settings are often chosen after looking at the same data (**overfitting**). The optimizer's out-of-sample columns and the robustness lab reduce but cannot remove this.
- Free data can contain errors, gaps and contract-roll artefacts that affect results.
- Short test periods produce very uncertain numbers.
- Funding payments on crypto perpetuals, taxes and platform fees are not included.

A simulated result is a starting point for research, never a promise or a forecast.
