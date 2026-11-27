---
id: F-062
found: 2026-11-27
area: legal
tags: [finding]
---

# F-062: The app's branding resembled Binance's

Index: [[Findings]] · Legal review: [[Legal Index]]

> **In plain words:** a colour theme was called "Binance Dark" and the logo was a yellow diamond like Binance's. The theme is now "Gold Dark" and the logo three rising candles.

**What:** the theme label "Binance Dark" used a trading company's name as a product feature name, and the logo (rotated square with a filled diamond in Binance's exact yellow #F0B90B, commented "Binance-style geometry") resembled Binance's diamond logo. Trademark law (EUTMR Art. 9) and Binance's dataset terms § 8.3 (no use of the name or trade dress to market consumer-facing software) make both risky on a public site ([[LG-26 Trademarks and look-alike branding]]).

**Fix / consequence:** label "Gold Dark" (stored id unchanged, saved settings keep working); new logo and browser-tab icon: three rising candlesticks in a rounded square. A frontend test forbids company names in theme labels. Factual mentions of Binance as a data source stay (descriptive use).

**Evidence:** [[2026-11-27 S16 Verification]].
