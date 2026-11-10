---
tags: [plain-english]
---

# Reading the results

Up: [[Plain English Index]] · Previous: [[PE-08 How pretend trades get filled]] · Next: [[PE-10 Why optimizing can fool you]]

After a backtest, the Backtest tab shows these numbers. All of them include costs.

| Number | What it means |
|---|---|
| **Net P&L** | Total profit or loss in dollars. |
| **Trades** | How many complete round trips (in and out) there were. |
| **Win rate** | Share of trades that made money. Break-even counts as not winning. |
| **Average win / average loss** | The typical size of a winning trade and of a losing one. |
| **Profit factor** | Money won divided by money lost. Above 1 means more won than lost. "n/a" if nothing was lost. |
| **Max drawdown** | The biggest drop from a high point of the account to a later low. It tells you how painful the worst stretch was. |
| **Sharpe ratio** | Return compared with how bumpy the ride was. Higher means smoother. It's unreliable over just a few weeks. |
| **Time in market** | Share of the time a position was open. |
| **Commission paid, slippage cost** | How much the costs took. |

## The two charts

- **Equity curve:** the pretend account's value over time.
- **Drawdown:** how far below its best level the account was at each moment.

## The trade list

Every pretend trade, with entry and exit times, prices and profit or loss. **Download trade list (CSV)** saves it for Excel.

## Proving results can be repeated

Each result has a **fingerprint**, a code built from all the inputs. **Re-run on the same data** runs again on exactly the same prices and shows **"Identical"** when everything matches.
