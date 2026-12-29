# Customisation

> **In plain words:** the plan for letting the user change everything, in stages, each through small boxes that open further boxes.

Asked for on 28 December 2026: change every single thing, its look and how it works, beyond what DeepCharts offers; drag things around and add tabs; OBRIUM in white behind the charts. This widens the brief, which had said to leave the appearance options unchanged.

**Rule of the design:** every setting is declared once (`frontend/src/chart/look.ts`); the boxes and the chart read that list. Only changed values are stored.

| Stage | What can be changed | State |
|---|---|---|
| C1 | Price chart look: name in the background, candle body, border, wick, width, background, axis text, grid lines, crosshair, last-price line, price and time scales; use on all charts | built |
| C2 | Each indicator in its own box: colour, thickness, line style, levels, and how it is calculated (source price, average type, lengths) | built |
| C3 | Footprint, order book behind the price, live heatmap: what is shown, filters, imbalance rules, colour ramps, numbers and text (volume profile is an indicator, C2) | built |
| Frame | A thin frame around the content as the default, and an interface-size slider | built |
| C4 | Workspace: add, rename, reorder and drag tabs; place charts and tools freely; save and switch workspaces | built (chart tabs, movable rail) |
| C5 | Everything else: table columns, fonts, sizes and spacing, the top bar, keyboard shortcuts, named templates, export and import | built: templates, export and import, text and number fonts, keyboard shortcuts, what the top bar shows, row height of tables, hidden table columns |
