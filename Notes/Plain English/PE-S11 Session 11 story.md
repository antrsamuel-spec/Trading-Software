---
tags: [plain-english, session]
---

# Session 11 story: looking for an edge in free data

Up: [[Plain English Index]] · Technical: [[2026-11-11 S11 Phase 9 build]]

1. **You asked** what would help find an edge with free, little-used data, and to make it as good as possible.
2. **Built:** free crypto positioning data (funding, open interest, long/short ratios, DVOL) and a Research tab that tests whether any indicator predicts returns before you build a strategy ([[PE-22 Positioning data and the signal lab]]).
3. **Most important catch:** Binance stamps its daily positioning files 5 minutes early. Taken at face value, every backtest would have secretly seen 5 minutes of the future. Found by comparing the files with the live data, and corrected.
4. **Also fixed:** Bitcoin results wrongly warned about contract rolls; a statistic could show the wrong sign; today's data was missing until the next morning; and an old, rare crash when two requests saved the same file at once.
5. **First results:** four BTC ideas tested on a year of data: all noise. The tool works; the edge still has to be found.
