---
tags: [plain-english]
---

# The live order-book heatmap

Up: [[Plain English Index]] · Previous: [[PE-29 Several charts and resizable indicators]] · Technical: [[D-098 Live order-book heatmap|D-098]], [[Phase 15 - Live Order-Book Heatmap]]

> **In plain words:** a moving picture of where buyers and sellers have orders waiting, and where trades happen.

Pick **Live heatmap (order book)** in the Chart menu. The picture grows from the right, half a second at a time:

- **Left to right is time, bottom to top is price.**
- **Colour shows how many orders wait at that price:** dark is few, then blue, cyan, yellow, orange, and the brightest colours are the most.
- **The green and red lines** are the best price a buyer offers and the best price a seller asks.
- **Circles are trades:** big circles are big trades, green means buyers, red means sellers.
- **"Book now"** on the right shows the waiting orders at this moment.

You can zoom with the mouse wheel (hold Shift for the price), drag to look back, and double-click to jump back to now. "Contrast" makes small orders more or less visible.

## Good to know

- It starts empty: Binance has no free history of all orders, so the app records from the moment you open it. It forgets everything when you close the page.
- Orders can be cancelled at any time and some are only there to be seen. A bright line is not a promise that price will stop there.
