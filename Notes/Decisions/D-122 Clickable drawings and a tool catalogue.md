---
id: D-122
date: 2026-12-15
status: active
tags: [decision, chart]
---

# D-122: Clickable drawings and a tool catalogue

Index: [[DECISIONS]] · Plain English: [[PE-53 Drawings you can click and change]] · Phase: [[Phase 36 - Clickable Drawings]] · Previous: [[D-121 Chart names and one floating drawing bar|D-121]] · Builds on: [[D-108 Drawings alarms shortcuts setups|D-108]]

> **In plain words:** click a drawing to move it, recolour it, copy it, lock it or delete it. The last button of the drawing bar opens a list of 28 things to draw, including text.

**Owner request (2026-12-15):** "Add a part on the drawing tools where i can select more things to put on it like text and other things, exactly like tradingview. And also the drawings should be clickable with my cursor and then it gives me options to delete or change color or i can move them ... its like a customize icon on the rightest part of the pencil, segregated in the same bar, but from the main tools, and when you click it, there is a lot of different options which you can select."

**Decisions:**
- **Customise button:** the last button of the bar, behind a wider separator. It replaces the pencil and opens a catalogue in six groups with 31 entries (28 drawings plus cursor, alarm and eraser). Clicking a name uses the tool at once; its star keeps it on the bar.
- **One catalogue, one geometry:** `drawTools.ts` lists the tools; `drawShapes.ts` turns a drawing into pixel shapes, and the same shapes are used to paint it and to find it under the mouse. What you see is what you can click.
- **Clicking a drawing** selects it, shows its grips and opens its options: colour, thickness, line style, text and size, risk to reward, copy, lock, delete. Dragging the drawing moves it; dragging a grip moves that point. The chart stays still meanwhile.
- **The options never open on top of the drawing:** above, below, right or left of it, whichever fits; the top right corner when the drawing fills the chart. They follow when the chart changes size.
- **The inside of a filled shape** selects it on a click, but dragging there still moves the chart until the shape is selected. Otherwise a large box would block panning.
- **Undo** (button, Ctrl+Z; Ctrl+Y to redo) covers every change to drawings since the page was opened. Del removes the selected drawing.
- **Long and short position:** placed with one click at 1 : 2; the ratio can be typed. It is a ruler for a plan, not advice and not an order; the lesson says so.
- **The bar always fits the window:** tools that don't fit continue in a second column (or row).
- **Storage:** colour, style and typed text are saved in the existing `chart.drawings.v1`, in this browser only. Older drawings load unchanged. Storage page updated, privacy version 2.6.
- **Original icons**, drawn for this app.

**Not done:** TradingView's remaining tools (Gann, Elliott waves, patterns, emojis and more), per-tool saved templates, selecting several drawings at once.
