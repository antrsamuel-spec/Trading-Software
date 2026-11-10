---
tags: [plain-english]
---

# The screen you see

Up: [[Plain English Index]] · Previous: [[PE-10 Why optimizing can fool you]] · Next: [[PE-12 How we check things work]]

## Two halves

- **The server** (Python) fetches and saves prices and runs backtests. It runs in the terminal window where you typed `python run.py`.
- **The web page** (React) is what you see in the browser. It asks the server for data and draws it.

## React and TypeScript

**React** is a widely used toolkit for building interactive web pages. **TypeScript** is JavaScript with labels on every piece of data, such as "this is a price" or "this is a date". The computer checks those labels before the page runs, catching many mistakes early.

The page is **built** (turned into a few compact files) automatically when you run `python run.py`. That needs **Node.js** installed, which it is on this computer. The building happens in a folder outside your notes.

## The three tabs

- **Chart:** prices with candles, volume, overnight shading, the freshness badge, a time-zone choice and a line counting missing data.
- **Backtest:** pick a strategy and its settings, the market and period, and the costs, then run it. Shows results, two charts and the trade list.
- **Optimize:** try several settings at once, always with the in-sample and out-of-sample split and the overfitting warning.

## Two bugs the switch to React caused (fixed)

- At first the page was **completely blank**: Windows labelled the page's program file as plain text, so the browser refused to run it ([[F-017 Windows can serve js files as plain text|F-017]]).
- Switching from ES to NQ briefly showed **ES's price under NQ's name** ([[F-018 Readout showed the previous symbol's prices|F-018]]).
